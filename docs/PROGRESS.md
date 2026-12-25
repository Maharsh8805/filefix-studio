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

## Done: M6, phase 2 tools

- PDF Splitter, Rotator and Organiser.
- Video Converter, Resizer, Speed Changer and Video to GIF. Audio Compressor, Speed Changer and Noise Remover.
- Background Remover, Image Enhancer, Background Changer and Passport Photo Maker, with models that run on the
  visitor's device.
- Document Scanner.
- Universal File Optimizer for WhatsApp, Instagram, email, websites and Discord. University and government forms go
  to the FormReady presets.
- Hindi versions of the FormReady home page and five tools. Taken off the site later, see below.

## Done: M7, phase 3

- Voice Enhancer: noise removal, clearer speech and a standard volume.
- Video Enhancer: tested, failed and not built. See below.
- Pro plan: a [proposal](PRO-PLAN.md) only. Nothing is built.

### Video Enhancer feasibility test

Run on 24 December 2026 in Chrome with WebGPU, on an Intel Core Ultra 5 225H with its built-in graphics. The pass mark was
set before the test: at most 10 minutes of work for each minute of 30 fps video at 480p, or 333 ms a frame.

| Model                                | One 848 × 480 frame at 2× | One minute of video |
| ------------------------------------ | ------------------------- | ------------------- |
| Real-ESRGAN general-x4v3 (34 layers) | About 3,400 ms            | About 1 h 40 min    |
| The same, cut to 18 layers           | About 1,900 ms            | About 57 min        |
| The same, cut to 8 layers            | About 950 ms              | About 29 min        |
| The same, cut to 4 layers            | About 410 ms              | About 12 min        |

The cut-down models only show speed; their pictures are useless without new training. Decoding and encoding would add more
time, and browsers without WebGPU are far slower. Half-precision numbers were not tried, but wouldn't close a gap of ten times.
Test again when browsers can use the AI chips in newer computers.

## Done: a new design and more tools (after M7)

- New look on every page, after the hand-painted signboards of xerox and form-filling shops: a striped awning, solid
  paint colours, painted lettering, a shopkeeper at the upload box, and one colour and drawing for each kind of file.
- Search on the home page, and a page of all tools at `/tools`.
- A finished file can go straight into another tool.
- New FormReady tool: Name and Date on Photo.
- New PDF tools: Page Numbers, Watermark, Protector, Unlocker and PDF to Text.
- New image tool: Image Joiner, with a page for a photo and signature in one file. HEIC to JPG has its own page.
- Controls stay hidden until a photo has opened, so the Start button no longer moves under the pointer.
- The footer no longer links to the open-source credits. The About page does, because the licences ask for credit.
- English only, as decided on 25 December 2026. See "Languages" in [ARCHITECTURE.md](ARCHITECTURE.md).

A second pass over every page on 25 December 2026:

- The home page shows the tools as painted posters, and what is free as a shop's rate list.
- FormReady lists its tools like a printed form, in the order that applications ask for things.
- Results show the download button beside the picture on wide screens. Chosen files show a small picture.
- Guides, legal pages, the optimizer and the 404 page have drawings and side panels instead of empty space.
- The placeholder presets are no longer offered anywhere on the live site. Forms lead to the Document Checker, where
  people type the limits from their notice. See [PRESETS.md](PRESETS.md).

A production check of the whole site on 25 December 2026. All 43 tools were run from start to finish with a sample file:

- The header stays in reach while the page scrolls. Its menus open every tool directly, and a phone has one Menu button.
- The footer lists the main tools for each kind of file, with the year and the legal pages below.
- Pages that list tools show them as cards, with ready-made sizes, a guide, questions and links to the other kinds.
- Both home pages answer the questions people ask before they trust a file tool.
- New: a page for when something breaks, a message for browsers without JavaScript, app icons, a web app manifest, and
  share pictures in the site's own style for each kind of file.
- Pages are smaller than before, although they carry more. The 404 page is no longer copied into every page's data.
- Notes to ourselves no longer show on the live site. Legal drafts are marked only in preview builds, and stay out of
  search until reviewed. The contact page is left out of the menus until there is an address.

### Ideas for later

Not built, most useful first: Sign PDF (draw or place a signature on a page), words from a photo or scan (OCR, a large
download), a video split into equal parts for WhatsApp status, black-and-white PDF, and several pages on one sheet.

## Next: put the site online

This needs the Cloudflare Pages project below. The Pro plan waits for the answers in [PRO-PLAN.md](PRO-PLAN.md).

## Optimizer values to verify

None of these has been confirmed. Each page is unverified and noindex. Sizes are our choice unless noted.

| Place     | Values                                                              | What the official page says                                           |
| --------- | ------------------------------------------------------------------- | --------------------------------------------------------------------- |
| WhatsApp  | Images 1920 px, 1 MB; video 720p, 64 MB; audio 16 MB; PDF 10 MB     | Pages disagree: 16, 64 or 100 MB for video; 2 GB for documents        |
| Instagram | 1080 × 1350, 1080 × 1080 and 1080 × 1920, 1 MB; video 1080p, 100 MB | Photos 1080 px wide. Tallest shape is 4:5 on one copy, 3:4 on another |
| Email     | Images 1920 px, 1 MB; video 720p, 18 MB; audio 10 MB; PDF 5 MB      | Gmail allows 25 MB for all attachments together                       |
| Website   | WEBP, 1200 px and 150 KB, or 1920 px and 300 KB; video 10 MB        | No fixed limit; web.dev gives general advice                          |
| Discord   | Images 2560 px, 5 MB; video 720p, 10 MB; audio and PDF 10 MB        | Pages disagree: 10 or 20 MB without Nitro                             |

The files are in `src/config/destinations/`, each with a link to its official page.

## Waiting on the product owner

- Cloudflare Pages project, and a domain. See [DEPLOYMENT.md](DEPLOYMENT.md) for every step.
- Public contact email (`CONTACT_EMAIL` in `src/config/site.ts`). Until it is set, no menu
  links to the contact page. Set it before applying for AdSense.
- Review of the six drafts in `src/content/legal/`. Set `reviewed: true` in each to let search
  engines index it.
- Real preset values from official notices. See [PRESETS.md](PRESETS.md) for the format and the list.
- Review of the five drafts in `src/content/guides/`.
- Google Analytics id, if wanted, and an AdSense application once the site is live.
- Review of the questions and answers in `src/content/hubs.ts`.
- Review of the 57 drafts in `src/content/tools/` and five in `src/content/optimize/`. The tool pages are live
  with `reviewed: false`.
- The optimizer values above.
- The checks in [DEVICE-CHECKLIST.md](DEVICE-CHECKLIST.md).

## Agreed changes to the specification

| Section | Change                                                                                         |
| ------- | ---------------------------------------------------------------------------------------------- |
| 2       | `@cantoo/pdf-lib` replaces `pdf-lib`; `mediabunny` is added for video and audio                |
| 2, 15   | No ffmpeg core, because it is GPL. WebCodecs plus small LGPL and BSD encoders replace it       |
| 2       | YuNet replaces MediaPipe, which sends usage reports to Google                                  |
| 2       | Our own page finder replaces OpenCV.js, which needs `eval` and is 13 MB                        |
| 2, 3    | Models are served from the site itself, not R2, because every file fits Cloudflare's limit     |
| 2       | The graphics card is used only for enlarging; the other models run on the processor            |
| 6       | No size shown before an encoder downloads, because the largest is about 0.3 MB (M4)            |
| 5       | Settings schemas and `run()` load on demand from `src/tools/runtime`, not from the registry    |
| 10      | PDF compression keeps text where it can and turns pages into images only as a last resort (M2) |
| 11      | The CSP allowlist will be relaxed when ads go on, because AdSense doesn't support allowlists   |
| 12      | Google's certified consent message for the EEA, UK and Switzerland; our banner elsewhere       |
| 4, 13   | "Popular tools" is called "Good places to start", because there are no visitor numbers yet     |
| M5      | The home page's preset picker appears once a preset is verified; tool links until then         |
| 13      | No `HowTo` markup. `FAQPage` stays, but Google no longer shows FAQ rich results                |
| 13      | Category hub pages added; URLs have no trailing slash                                          |
| 8       | Placeholder presets use fictional names, and aren't offered until one preset is verified       |

Copy modules use `export const meta = { reviewed: false }` rather than YAML frontmatter, which
`@next/mdx` doesn't read without another plugin.

## Known issues

- Initial JavaScript is up to 149.9 KB, on the home page, of the 150 KB budget, and about 131 KB of that is
  Next.js and React. Anything new must load on demand.
- Copying or cutting a 300 MB video in Firefox on Windows used up to 2.9 GB for a moment. Files near the 1 GB limit
  may still be too much for a PC with little free memory.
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
- The WebKit test build doesn't have Safari's media codecs, so video compression has never run in real Safari.
- The placeholder preset pages still open for anyone who types their address, marked unverified and noindex.
- Removing noise takes about 5 seconds for each minute of single-channel sound on the development PC, and twice that in
  stereo. Phones will be slower.
- The Voice Enhancer sets one volume for the whole recording, so it doesn't even out two speakers.
- Enlarging without WebGPU takes over a minute per megapixel, so only small pictures are accepted there.
- The WebKit test build loses cached files between pages, so "downloaded once" is untested in Safari.
- The optimizer doesn't change a video's shape for Instagram.
- One unit test failed once during M6 while other tests ran, and wasn't identified. Every later run has passed.
- The signature tool keeps ruled lines, because they are as dark as ink.
- Next.js names prefetch files wrongly on Windows. `scripts/fix-windows-export.mjs` corrects them.
- TypeScript, ESLint and jsdom are held below their latest major versions for compatibility.
- The WebKit test build has no OffscreenCanvas, so it tests the fallback decoder, not Safari's usual path.
