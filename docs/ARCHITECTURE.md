# Architecture

The site is a static export. There is no server, and files never leave the browser.

## Modes

Routes in `src/app/(filefix)` and `src/app/formready` each have a layout that passes a fixed mode to
`SiteShell`. The mode is therefore correct in the static HTML. `data-mode` selects the accent colours
in `globals.css`.

## Registry

`src/tools/definitions` holds one metadata file per tool. `src/tools/registry.ts` works out paths and
visibility. Three parts are kept apart so that menus never load tool code:

| Part                        | Location                | Loaded              |
| --------------------------- | ----------------------- | ------------------- |
| Metadata and SEO            | `src/tools/definitions` | At build time       |
| Settings schema and `run()` | `src/tools/runtime`     | When a tool is used |
| Page copy and FAQs          | `src/content/tools`     | At build time       |

Don't import the registry from a client component; pass in the values it needs.

## Processing

`ToolWorkspace` (upload area, in the first download) → `ToolApp` and the tool's runtime (loaded when a
file is chosen) → engine client → Comlink → worker.

- There is one worker per engine family. Cancelling ends it, and the next job starts a new one.
- Workers reply with `{ ok, value }` or `{ ok, code }`. Error codes map to messages in
  `src/engines/shared/errors.ts`.
- The interface sends one file at a time, so one bad file can't stop a batch.
- Files are identified by their contents and checked for completeness before decoding.

### Images

Decode → rotate, flip, crop → resize → encode. The steps after decoding are in `transform.ts`, which
runs in Node, so unit tests use the real codecs.

`fitToSize` finds the highest quality that fits a target. If the lowest acceptable quality is too big, it
reduces the dimensions by at least 10% and tries again. Maximums count 1 KB as 1,000 bytes and minimums
as 1,024, so a result passes whichever way a website counts.

Import AVIF and OxiPNG from their single-threaded files, as `encode.ts` does. The packages' main entry
points include multi-threaded builds that hang Turbopack.

### PDFs

pdf-lib edits files and PDF.js draws pages. Both run in the PDF worker. PDF.js would normally start its
own worker, so `render.ts` loads that code directly and supplies canvas classes that need no page.

Compression stops at the first step that reaches the target:

1. Remove unused data and compress plain streams. Nothing visible changes.
2. Re-encode pictures. Unusual kinds (CMYK, palettes, 1-bit scans) are left alone.
3. If allowed, redraw each page as a picture. The result tells the user what they lost.

The limits in `compress.ts` (75 DPI, quality 40) are where small print stops being readable.

If a browser has no OffscreenCanvas (Safari before 16.4), the PDF engine runs on the page instead of in a
worker. Long loops call `letPageRespond()` so that Cancel and progress still work there, although the page
responds slowly.

### Form requirements

`src/lib/requirements.ts` is the only place that decides whether a file meets a form's limits. The
presets, the FormReady tools and the checker all use it, so they can't disagree. A size that passes only
when 1 KB is counted one way is reported as risky.

- With exact dimensions, compression lowers the quality and never the dimensions.
- A file below a minimum gets a higher quality first, then an empty comment that doesn't alter the picture.
- The checker returns a tool and its settings with a failed report. "Fix it" reopens the same file there.

## Security headers

`public/_headers` is applied by Cloudflare Pages and by `pnpm start`, so the browser tests cover it.

- `'unsafe-inline'` scripts are required. Static export puts inline scripts in each page, and a
  static site can't generate a nonce per request.
- [AdSense doesn't support domain allowlists](https://support.google.com/adsense/answer/16283098).
  The script and frame rules must be relaxed before ads go on.
- Cross-origin isolation is off. The test of `COEP: credentialless` with ads is part of M4.
