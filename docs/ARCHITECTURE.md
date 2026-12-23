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

## Processing (from M1)

Page → tool runtime → Comlink → one worker per engine family → result. Cancelling ends the worker.

## Security headers

`public/_headers` is applied by Cloudflare Pages and by `pnpm start`, so the browser tests cover it.

- `'unsafe-inline'` scripts are required. Static export puts inline scripts in each page, and a
  static site can't generate a nonce per request.
- [AdSense doesn't support domain allowlists](https://support.google.com/adsense/answer/16283098).
  The script and frame rules must be relaxed before ads go on.
- Cross-origin isolation is off. The test of `COEP: credentialless` with ads is part of M4.
