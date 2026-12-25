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

## Header menus

The menus are native popovers, so they open without our JavaScript. `MenuPanel` only closes one after a link is followed,
because the header stays in place when the page changes. `getMenus` in `src/lib/navigation.ts` builds them from the registry.

Every page carries its header, footer and menus twice: as HTML, and as the data React needs. Keep both light.
`global-not-found.tsx` is used instead of `not-found.tsx` because Next.js copies the latter into every page's data. It is an
experimental Next.js option (`globalNotFound`), so check the 404 page after updating Next.js. A browser test covers it.

## Processing

`ToolWorkspace` (upload area, in the first download) → `ToolApp` and the tool's runtime (loaded when a
file is chosen) → engine client → Comlink → worker.

- There is one worker per engine family. Cancelling ends it, and the next job starts a new one.
- Workers reply with `{ ok, value }` or `{ ok, code }`. Error codes map to messages in
  `src/engines/shared/errors.ts`.
- The interface sends one file at a time, so one bad file can't stop a batch.
- Files are identified by their contents and checked for completeness before decoding.

The home page's `FileFinder` identifies a file by its contents, offers matching tools, and passes the file on
through `src/lib/handoff.ts`, in memory. If the tool's page has to reload, the user chooses the file again.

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

Numbers and watermarks (`stamp.ts`) are placed on the page as a reader sees it, so turned pages work too. The
words of a watermark are drawn on the page to a picture first, because only the browser can shape Hindi and other
scripts. `lock.ts` uses AES-256 and never works around a password: unlocking needs the right one.

The limits in `compress.ts` (75 DPI, quality 40) are where small print stops being readable.

If a browser has no OffscreenCanvas (Safari before 16.4), the PDF engine runs on the page instead of in a
worker. Long loops call `letPageRespond()` so that Cancel and progress still work there, although the page
responds slowly.

### Video and audio

Mediabunny reads and writes the files, and the browser's own codecs (WebCodecs) do the encoding. Both run
in the media worker. There is no ffmpeg core: the standard one is GPL, and nothing here needs it.

- **Encoders.** `encoders.ts` always downloads ours for MP3 and FLAC, because the only built-in ones we have
  seen are faulty, and for AAC when the browser can't create it. They come from
  `/vendor/encoders-<version>/` (85 to 295 KB compressed), and the versioned path is cached for good. For AAC
  it checks the exact settings, because Chrome's encoder on Windows accepts only a few bitrates.
- **Memory in Firefox.** Mediabunny asks for buffers that can grow to 4 GB, one for each file and two for an
  MP4. Firefox on Windows sets all of that aside at once, which could crash the tab. `buffers.ts` refuses such
  requests in Firefox, and Mediabunny then uses ordinary buffers. Measured with a 6-second video, the peak fell
  from 4.2 to 8.3 GB to about 0.4 GB. Keep this until Mediabunny or Firefox changes.
- **Compressing.** `plan.ts` works out the bitrate, dimensions and frame rate from the target size and
  length. If the result is too big, it tries again with a smaller budget, up to three times in all. A target
  that would be unwatchable is refused.
- **Fast cuts** copy the data, which has to begin at a keyframe. MP4 clips tell players to skip to the
  chosen start, but the earlier part is still in the file. WEBM and MKV clips start early. The result tells
  the user in both cases, because the earlier part may be private. Exact cuts re-encode.
- **Older Safari.** Before version 26 it can't decode audio in a worker, so `client.ts` decodes it on
  the page and passes the worker a WAV file.
- A conversion fails rather than leaving out the sound or picture without saying so.

- **Speed changes** keep the pitch with our own time-stretching code in `stretch.ts`.
- **Voice enhancement** (`enhance.ts`) measures loudness by the BS.1770 standard, then runs noise removal, tone and volume
  on the whole recording. Recordings over two minutes are measured from samples, because noise removal is slow. A limiter
  that looks 5 ms ahead keeps peaks from distorting.
- **GIFs** use one palette for the whole clip, and leave unchanged pixels out of each frame.

### AI tools

ONNX Runtime Web runs the models in the AI worker. The runtime and models are ordinary files under
`/vendor/`, kept in the Cache API after the first download. Every file is below Cloudflare Pages' 25 MiB limit.

- `ENGINE_FILES` in `src/config/vendor.ts` holds the exact sizes, which give the download progress.
- Enlarging uses the graphics card where the browser allows it, and the processor otherwise. The processor is far
  slower, so `enlarge.ts` accepts only small pictures there.
- MediaPipe isn't used, because it reports usage to Google. YuNet finds faces instead.
- The document scanner has its own page finder (`page-corners.ts`). OpenCV.js needs `eval`, which the CSP blocks.

### Universal optimizer

`src/config/destinations/*.json` holds the rules for each place, checked by a schema at build time.
`src/tools/runtime/optimize.ts` finds out what a file is and applies the matching rule with the existing engines.
A place stays out of search and the sitemap until `verified` is true, which also needs `lastVerified`.

To verify one: open its `sourceUrl`, correct the values, then set `verified` and `lastVerified`.

### Form requirements

`src/lib/requirements.ts` is the only place that decides whether a file meets a form's limits. The
presets, the FormReady tools and the checker all use it, so they can't disagree. A size that passes only
when 1 KB is counted one way is reported as risky.

- With exact dimensions, compression lowers the quality and never the dimensions.
- A file below a minimum gets a higher quality first, then an empty comment that doesn't alter the picture.
- The checker returns a tool and its settings with a failed report. "Fix it" reopens the same file there.

## Languages

The site is only in English, as the product owner decided on 25 December 2026. Text inside the tools still goes through
`t()` in `src/lib/translate.ts`, and `buildMetadata` accepts `hreflang` addresses, so another language can be added
without changing the tools. The local git branch `languages` holds a finished version in seven more languages, written by
AI and not yet read by a person who speaks them.

## Ads, consent and analytics

See [ADS-AND-ANALYTICS.md](ADS-AND-ANALYTICS.md).

## Security headers

`public/_headers` is applied by Cloudflare Pages and by `pnpm start`, so the browser tests cover it.

- `'unsafe-inline'` scripts are required. Static export puts inline scripts in each page, and a
  static site can't generate a nonce per request.
- [AdSense doesn't support domain allowlists](https://support.google.com/adsense/answer/16283098).
  The build swaps in a looser policy when ads are on.
- Cross-origin isolation is off, and should stay off on pages with ads.

### Isolation and ads: test results

Run on 24 December 2026 with `node scripts/coep-ads-test.mjs`, using Playwright's browsers. The ad was
Google's public Ad Manager sample, because there is no AdSense account yet.

| Browser  | Policy         | Isolated | Google's sample ad | Ordinary cross-origin frame |
| -------- | -------------- | -------- | ------------------ | --------------------------- |
| Chromium | credentialless | Yes      | Shown              | **Blocked**                 |
| Chromium | require-corp   | Yes      | Shown              | **Blocked**                 |
| Firefox  | credentialless | Yes      | Shown              | **Blocked**                 |
| Firefox  | require-corp   | Yes      | Shown              | **Blocked**                 |
| WebKit   | credentialless | No       | Shown              | Shown                       |
| WebKit   | require-corp   | Yes      | Shown              | **Blocked**                 |

- The sample ad is drawn inside the page, so it survives. In Chromium and Firefox, Google's own
  cross-origin frames (SafeFrame and ad quality) were blocked on the same page.
- Any ad delivered in a cross-origin frame without the right headers would therefore be blank. Google's
  events still report such pages as loaded, so check with your eyes.
- Only Chromium shows frames that have the `credentialless` attribute, and ad scripts create their own
  frames.
- WebKit ignores `credentialless`, so Safari would gain nothing from it.

**Decision:** leave isolation off. No engine uses `SharedArrayBuffer`, so nothing is lost.

**Not tested:** a real AdSense unit, or real Safari. After approval, repeat with `--client` and `--slot`,
or use `--serve` to open the pages in another browser.
