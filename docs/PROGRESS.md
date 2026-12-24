# Progress

## Done: M0, Foundation

- Static Next.js site with strict TypeScript, Tailwind, linting, commit hooks and tests.
- Both home pages, the mode toggle, theme toggle, legal drafts and 404 page.
- Typed registry holding all 20 MVP tools, all hidden until built. Tool, variant and hub routes,
  menus, sitemap and related links read from it.
- Metadata and JSON-LD helpers, social images, Cloudflare headers and a CI workflow.

## Done: M1, tool shell and image engine

- Shared interface: upload, paste, settings, progress, cancel, before/after, batches, ZIP and errors.
- Image engine in a worker: opens JPG, PNG, WEBP, AVIF and HEIC; resizes, crops, rotates, sets DPI and
  compresses to an exact size.
- Live: Image Compressor (with 20, 50, 100 and 200 KB pages), Resizer, Cropper, Converter and Bulk
  Converter.

## Done: M2, PDF engine

- PDF engine in a worker: merges, draws pages, builds PDFs from images and compresses to a size.
- Live: PDF Compressor (with 100, 200 and 500 KB and 1 MB pages), Merger, PDF to JPG and JPG to PDF.
- The shared interface now handles many files into one result, one file into many, reordering and page
  previews.

## Done: M3, FormReady MVP

- Live: Photo Size Adjuster, Signature Resizer, Exact KB Compressor, PDF Size Reducer, Images to PDF and
  Document Checker, which hands failing files to the right tool.
- Preset schema, directory and pages, with three fictional placeholders.
- Every FormReady result except the KB compressor's shows a pass or fail report on the finished file.
- Results suggest a tool from the other mode.

## Done: M4, video and audio basics

- Live: Video to MP3, Video Compressor (with 10, 25, 50 and 100 MB pages), Video Trimmer, Audio Trimmer and
  Ringtone Maker, and Audio Converter.
- One media engine in a worker, with progress and cancel. Encoders download only when needed and are cached.
- Ads and cross-origin isolation tested. Isolation stays off. See [ARCHITECTURE.md](ARCHITECTURE.md).

## Done: M5, launch readiness (not deployed yet)

- Home page: drop any file to see the tools for it, file types, FormReady, reasons and guides.
- Five guides at `/guides`, linked to and from the tools.
- Ads, consent and analytics, all off until their variables are set. See
  [ADS-AND-ANALYTICS.md](ADS-AND-ANALYTICS.md).
- Privacy and cookie pages describe only the services that are on.
- Accessibility checked with axe on every kind of page, in light and dark. Lighthouse run on each template.
- **Still open:** the preview deployment and the first CI run, which need the accounts below.

## Next: M6, phase 2 tools

## Waiting on the product owner

- GitHub repository. The CI workflow has not run yet; the same checks pass locally.
- Cloudflare Pages project. See [DEPLOYMENT.md](DEPLOYMENT.md).
- Public contact email (`CONTACT_EMAIL` in `src/config/site.ts`). The contact page says "coming soon".
- Review of the six drafts in `src/content/legal/`. Set `reviewed: true` in each to remove its draft
  banner and let search engines index it.
- Real preset values from official notices. See [PRESETS.md](PRESETS.md) for the format and the list.
- Review of the five drafts in `src/content/guides/`.
- Google Analytics id, if wanted, and an AdSense application once the site is live.
- Review of the 32 drafts in `src/content/tools/`. These pages are live with `reviewed: false`.
- The checks in [DEVICE-CHECKLIST.md](DEVICE-CHECKLIST.md).
- Asset domain. `https://assets.filefix.studio` is a placeholder. Nothing needs it until the AI models in M6.

## Agreed changes to the specification

| Section | Change                                                                                         |
| ------- | ---------------------------------------------------------------------------------------------- |
| 2       | `@cantoo/pdf-lib` replaces `pdf-lib`; `mediabunny` is added for video and audio                |
| 2, 15   | No ffmpeg core, because it is GPL. WebCodecs plus small LGPL and BSD encoders replace it       |
| 6       | No size shown before an encoder downloads, because the largest is about 0.3 MB (M4)            |
| 5       | Settings schemas and `run()` load on demand from `src/tools/runtime`, not from the registry    |
| 10      | PDF compression keeps text where it can and turns pages into images only as a last resort (M2) |
| 11      | The CSP allowlist will be relaxed when ads go on, because AdSense doesn't support allowlists   |
| 12      | Google's certified consent message for the EEA, UK and Switzerland; our banner elsewhere       |
| 4, 13   | "Popular tools" is called "Good places to start", because there are no visitor numbers yet     |
| M5      | The home page's preset picker appears once a preset is verified; tool links until then         |
| 13      | No `HowTo` markup. `FAQPage` stays, but Google no longer shows FAQ rich results                |
| 13      | Category hub pages added; URLs have no trailing slash                                          |
| 8       | Placeholder presets use fictional names                                                        |

Copy modules use `export const meta = { reviewed: false }` rather than YAML frontmatter, which
`@next/mdx` doesn't read without another plugin.

## Known issues

- Initial JavaScript on tool pages is up to 149.7 KB of the 150 KB budget, and about 131 KB of that is
  Next.js and React. Anything new must load on demand.
- Merged PDFs lose bookmarks, and fillable fields may stop working.
- PDFs locked with a password are refused, with instructions.
- A 10-page scan took about 30 seconds to compress to 500 KB on the development PC.
- Animated images keep only their first frame. HEIC is opened but not created.
- Colours outside sRGB are converted to sRGB, except in Safari before 16.4, where they may shift.
- Video compression needs WebCodecs: Safari 16.4 or later, and current Chrome, Edge and Firefox.
- iPhone HEVC videos can be trimmed with a fast cut anywhere. Compressing or cutting them exactly needs a
  browser that can decode HEVC.
- A fast MP4 cut keeps the part between the last keyframe and the chosen start hidden in the file. The
  result says so.
- The WebKit test build has no media codecs, so video compression has never run in real Safari.
- The placeholder presets are reachable in production, marked unverified and noindex. The preset directory
  is noindex too, until one preset is verified.
- FormReady can't change a photo's background until M6, so the report asks the user to check it.
- The signature tool keeps ruled lines, because they are as dark as ink.
- Next.js names prefetch files wrongly on Windows. `scripts/fix-windows-export.mjs` corrects them.
- TypeScript, ESLint and jsdom are held below their latest major versions for compatibility.
- The WebKit test build has no OffscreenCanvas, so it tests the fallback decoder, not Safari's usual path.
