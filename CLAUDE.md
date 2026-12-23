# FileFix Studio + FormReady — Build Specification for Claude Code

> Put this file in the repo root as `CLAUDE.md` (and paste it as your first message).
> It is the single source of truth for the project. Follow it exactly. When something is unclear, ask before guessing.

---

## 0. How to work on this project (read first)

You are the lead engineer building a production-ready, ad-supported file-tools website. I am the product owner and will review every milestone.

Rules for how you work:

1. **Build in milestones (Section 16). Stop at the end of each one**, summarise what was built, list anything unfinished, and wait for my "go" before starting the next.
2. **One tool at a time.** Each tool must work end to end (upload → process → preview → download) with tests before you start the next.
3. **Never invent facts.** In particular, never invent exam/form photo or signature specifications. Preset data must come from me (Section 8). Use clearly marked placeholders until I supply verified values.
4. **No server-side file processing.** Every tool runs in the browser. No backend, no database, no file uploads to any server in this version.
5. **Keep dependencies lean.** Before adding a package, check its licence (Section 15) and bundle size. Prefer well-maintained libraries. Use the latest stable versions.
6. **Commit after every working step** with clear conventional-commit messages (`feat:`, `fix:`, `chore:`, `docs:`, `test:`).
7. **Run lint, type-check and tests before every commit.** Never leave the build broken.
8. When you finish a milestone, update `docs/PROGRESS.md` with what is done, what is next, and known issues.

---

## 1. Product summary

**One website, two modes, one shared processing engine.**

- **FileFix Studio** — free everyday tools for images, video, audio and PDF (compress, convert, resize, trim, extract, merge, etc.).
- **FormReady** — a specialised section that prepares photos, signatures and documents for exam, job, university and government application portals (exact KB sizes, exact dimensions, white backgrounds, PDF size limits).

Both modes live on **one domain**. FormReady is a section under `/formready/`, not a subdomain or a separate site. A toggle in the header switches between the modes.

**Core promises (shown on every tool page):**
- Free, no sign-up for any tool.
- Files are processed on your device and never uploaded.
- Exact size control (target KB/MB).
- Batch processing.

**Business model:** display ads (Google AdSense first). The architecture must keep hosting costs near zero, so all processing is client-side and the site is fully static.

**Domain placeholder:** use `filefix.studio` everywhere via a single config constant (`SITE_URL` in `src/config/site.ts`). I will change it later.

---

## 2. Tech stack (use exactly this unless you ask first)

| Area | Choice | Notes |
|---|---|---|
| Language | TypeScript (strict mode) | `strict: true`, `noUncheckedIndexedAccess: true` |
| Framework | Next.js (App Router), React | **Static export**: `output: 'export'`. No server runtime, no API routes, no server actions |
| Package manager | pnpm | Commit the lockfile |
| Styling | Tailwind CSS | Design tokens as CSS variables; dark mode via `class` strategy |
| UI primitives | shadcn/ui (Radix-based) | Copy components in; keep only what is used |
| Icons | lucide-react | Tree-shaken imports only |
| State | Zustand (light global state), React state for local UI | No Redux |
| Validation | Zod | For preset/destination config schemas and tool settings |
| Workers | Web Workers + Comlink | Every heavy job runs off the main thread |
| Video/audio | `@ffmpeg/ffmpeg` + `@ffmpeg/util` (ffmpeg.wasm) | Single-thread core by default; multi-thread core only where cross-origin isolation is confirmed safe (Section 11) |
| Video (fast path) | WebCodecs where supported | Feature-detect; fall back to ffmpeg.wasm |
| Image codecs | jSquash (`@jsquash/jpeg` MozJPEG, `@jsquash/webp`, `@jsquash/avif`, `@jsquash/png`, `@jsquash/oxipng`, `@jsquash/resize`) | Encoders loaded lazily |
| HEIC decode | `libheif-js` (or `heic2any`) | Lazy-load only on HEIC input; check licence |
| PDF | `pdf-lib` (create/edit), `pdfjs-dist` (render) | PDF compression = render pages → re-encode images → rebuild |
| AI inference | `onnxruntime-web` (WebGPU, WASM fallback) | Background removal, upscaling. Models must allow commercial use (Section 15) |
| Face detection | MediaPipe Tasks Vision (face detector) | Passport photo auto-crop |
| Document scan | OpenCV.js | Edge detection + perspective correction; lazy-loaded |
| Noise removal | RNNoise compiled to WASM | Lazy-loaded |
| Zip | JSZip (or `fflate`) | Batch downloads |
| Drag & drop | `react-dropzone` | |
| Testing | Vitest + Testing Library (unit), Playwright (E2E) | |
| Lint/format | ESLint (next + typescript-eslint), Prettier | |
| Git hooks | Husky + lint-staged | Lint + type-check on commit |
| Analytics | Google Analytics 4 via a thin wrapper, gated by consent | Also support Cloudflare Web Analytics via env flag |
| Hosting | Cloudflare Pages (static) | Large WASM/model files on Cloudflare R2 behind a custom subdomain or same-origin path |
| CI | GitHub Actions | Lint, type-check, unit tests, build, Playwright smoke tests, Lighthouse CI |

Do **not** add: a backend, a database, authentication, paid AI APIs, or any SDK that uploads user files.

---

## 3. Repository structure

```
/
├─ CLAUDE.md                      # this file
├─ docs/
│  ├─ PROGRESS.md                 # milestone log (you maintain it)
│  ├─ ARCHITECTURE.md             # engines, workers, data flow
│  ├─ ADDING-A-TOOL.md            # step-by-step for new tools
│  └─ PRESETS.md                  # how presets are verified and updated
├─ public/
│  ├─ _headers                    # Cloudflare Pages headers (Section 11)
│  ├─ _redirects
│  ├─ robots.txt                  # generated at build if preferred
│  ├─ ads.txt                     # placeholder until AdSense approval
│  └─ og/                         # Open Graph images
├─ src/
│  ├─ app/
│  │  ├─ layout.tsx               # root layout, header with mode toggle, footer
│  │  ├─ page.tsx                 # FileFix home
│  │  ├─ [category]/[tool]/page.tsx        # FileFix tool pages (generateStaticParams)
│  │  ├─ optimize/[destination]/page.tsx   # Universal optimizer pages
│  │  ├─ formready/
│  │  │  ├─ page.tsx              # FormReady home
│  │  │  ├─ [tool]/page.tsx       # FormReady tool pages
│  │  │  ├─ presets/page.tsx      # preset directory
│  │  │  ├─ presets/[preset]/page.tsx
│  │  │  └─ checker/page.tsx      # Application Document Checker
│  │  ├─ guides/[slug]/page.tsx   # MDX guides
│  │  ├─ about/ contact/ privacy/ terms/ cookies/  # legal pages
│  │  ├─ sitemap.ts
│  │  └─ not-found.tsx
│  ├─ components/
│  │  ├─ layout/                  # Header, ModeToggle, Footer, Breadcrumbs
│  │  ├─ tool-shell/              # Dropzone, FileList, SettingsPanel, ProgressView, ResultView, BeforeAfter, DownloadButton
│  │  ├─ seo/                     # JsonLd, FaqSection, HowToSection, RelatedTools
│  │  ├─ ads/                     # AdSlot, AdProvider
│  │  ├─ consent/                 # CookieBanner, consent store
│  │  └─ ui/                      # shadcn components
│  ├─ engines/
│  │  ├─ image/                   # decode, encode, resize, crop, compressToTarget, whitenBackground
│  │  ├─ video/                   # ffmpeg loader, commands, webcodecs path
│  │  ├─ audio/                   # ffmpeg audio ops, rnnoise
│  │  ├─ pdf/                     # merge, split, rotate, reorder, compressToTarget, toImages, fromImages
│  │  ├─ ai/                      # onnx session manager, bg-removal, upscale, model cache
│  │  ├─ vision/                  # face detection, document scan
│  │  └─ shared/                  # binary-search sizing, file-type sniffing, memory guards
│  ├─ workers/                    # one worker entry per engine family, exposed via Comlink
│  ├─ tools/
│  │  ├─ registry.ts              # THE tool registry (Section 5)
│  │  └─ definitions/             # one file per tool: settings schema, defaults, run(), SEO copy keys
│  ├─ config/
│  │  ├─ site.ts                  # SITE_URL, brand names, colours per mode
│  │  ├─ presets/                 # FormReady preset JSON files + zod schema
│  │  ├─ destinations/            # Optimizer destination JSON files + zod schema
│  │  └─ limits.ts                # file size limits per tool and device class
│  ├─ content/
│  │  ├─ tools/                   # MDX copy per tool page (how-to, notes, FAQ)
│  │  └─ guides/                  # MDX guides
│  ├─ lib/                        # analytics wrapper, formatters, feature detection, storage helpers
│  └─ styles/
├─ tests/
│  ├─ unit/
│  ├─ e2e/
│  └─ fixtures/                   # small sample images, videos, audio, PDFs (license-free, generated if possible)
└─ .github/workflows/ci.yml
```

---

## 4. Modes, branding and the switch

- `src/config/site.ts` defines two modes: `filefix` and `formready`, each with name, tagline, accent colour token and home URL.
  - FileFix Studio — tagline: "One Platform. Every File. Every Fix." — accent: blue.
  - FormReady — tagline: "Application-ready photos, signatures and documents." — accent: green.
- **The URL decides the mode.** Any route under `/formready/` renders in FormReady mode; everything else is FileFix mode. Do not use client state to decide the mode on first render (it must be correct in static HTML).
- **Header:** logo, a pill toggle "FileFix Studio | FormReady", a category menu (Images, Video, Audio, PDF, Optimizer for FileFix; Presets, Photo, Signature, PDF, Checker for FormReady), and a theme toggle.
- The toggle navigates to the other mode's home page and stores the last-used mode in `localStorage` (wrapped in try/catch). On the root home page only, if the stored mode is FormReady, show a small "Continue to FormReady →" link; never auto-redirect (bad for SEO).
- **Cross-mode cards:** after a successful task, the result screen shows one related card from the other mode (e.g. after "compress image to 50KB", suggest "Preparing an exam form? Try the photo presets").

---

## 5. Tool registry (the heart of the codebase)

All tools are defined in one typed registry. Pages, navigation, sitemap, related-tool links and search all read from it. Adding a tool must not require touching routing code.

```ts
type ToolDefinition = {
  id: string;                       // 'image-compress'
  mode: 'filefix' | 'formready';
  category: 'image' | 'video' | 'audio' | 'pdf' | 'optimize' | 'formready';
  slug: string;                     // URL segment, e.g. 'compress'
  engine: 'image' | 'video' | 'audio' | 'pdf' | 'ai' | 'vision';
  accepts: string[];                // MIME types / extensions
  multiple: boolean;                // batch support
  settingsSchema: ZodSchema;        // validated settings
  defaults: Record<string, unknown>;
  run: (files: File[], settings, onProgress) => Promise<ToolResult[]>; // calls a worker
  seo: { title: string; h1: string; description: string; keywords: string[] };
  variants?: { slug: string; presetSettings: Record<string, unknown>; seo: {...} }[]; // e.g. compress-to-50kb
  related: string[];                // tool ids
  status: 'live' | 'beta' | 'hidden';
};
```

- **Variants** generate extra static pages with pre-filled settings (e.g. `/image/compress-to-20kb`, `/image/compress-to-50kb`, `/video/compress-to-25mb`). Each variant has its own title, H1, intro paragraph and FAQ (no near-duplicate pages).
- **The same engine function can power several pages.** Example: "Signature Resizer" (FormReady) and "Image Resizer" (FileFix) call the same resize + compress engine with different defaults and UI. Do not duplicate engine code.

---

## 6. The shared tool shell (UI/UX for every tool page)

Every tool page uses the same shell with this flow:

1. **Upload** — drag-and-drop area plus "Choose files" button and paste-from-clipboard support. Shows accepted formats and max size. Multiple files when the tool supports batch.
2. **Settings** — a compact panel generated from the tool's settings schema (sliders, number inputs with units, selects, toggles). Sensible defaults so a user can just click "Start".
3. **Processing** — progress bar with percentage and stage text ("Loading engine…", "Compressing 3 of 10…"). A cancel button that terminates the worker. **A reserved ad slot sits below the progress view** (Section 12).
4. **Result** — before/after preview (slider for images, players for video/audio, page thumbnails for PDF), original vs new size, dimensions, format, and a clear success/failure badge against the target (e.g. "48.7 KB ✓ under 50 KB"). Download button, "Download all (ZIP)" for batches, "Process another file", and related tools.
5. **Errors** — human-readable messages with a suggested fix ("This video is too large for your device's memory. Try trimming it first or use a desktop browser."). Never show raw stack traces.

Shell requirements:
- **Lazy-load engines only after a file is selected.** Tool pages must stay fast for SEO.
- First-time heavy downloads (ffmpeg core, AI models) show a one-time "Downloading engine (≈X MB)" progress, then cache via the Cache API so later visits are instant.
- Batch queue: process files sequentially (or with small concurrency for images) through the same worker; per-file status; failures do not stop the batch.
- **Smart file detection** on the home page: the user drops any file, we sniff the real type (magic bytes, not just the extension) and show the relevant tools for that file type.
- Keyboard accessible, visible focus states, ARIA live region for progress and results, WCAG 2.1 AA colour contrast, works at 320 px width.
- Every page shows the privacy line: "Your files are processed on your device and never uploaded."

---

## 7. Tool list and phases

Build order follows the milestones in Section 16. "Same engine" means reuse, not reimplement.

### FileFix Studio

| Category | Tool | Key behaviour | Phase |
|---|---|---|---|
| Image | Image Compressor | Target size in KB/MB (binary search on quality, then dimensions if needed) or quality slider; JPG/WEBP/AVIF/PNG output | MVP |
| Image | Image Resizer | Exact px, percentage, or cm/inch at a DPI; keep or unlock aspect ratio | MVP |
| Image | Image Cropper | Free crop, fixed ratios (1:1, 4:5, 16:9, passport ratios), rotate/flip | MVP |
| Image | Image Converter | JPG, PNG, WEBP, AVIF; HEIC → JPG/PNG | MVP |
| Image | Bulk Image Converter | Variant of converter with batch + ZIP | MVP |
| Image | Background Remover | ONNX model in browser, transparent PNG or solid colour background | Phase 2 |
| Image | Image Enhancer | 2x/4x upscale with an in-browser super-resolution model; tile large images to avoid memory spikes | Phase 2 |
| Video | Video to MP3 | Extract audio (MP3/M4A/WAV), bitrate choice | MVP |
| Video | Video Compressor | Target size in MB (compute bitrate from duration; two-pass not required), presets for common limits | MVP |
| Video | Video Trimmer | Start/end handles on a timeline with preview; stream copy when possible (fast), re-encode when needed | MVP |
| Video | Video to GIF | fps, width, start/end; palette generation for quality | Phase 2 |
| Video | Video Converter | MP4, WEBM, MOV → MP4/WEBM | Phase 2 |
| Video | Video Resizer | 1080p/720p/480p/custom, keep aspect | Phase 2 |
| Video | Video Speed Changer | 0.25x–4x, audio pitch preserved (atempo) | Phase 2 |
| Video | Video Enhancer | Only if a feasibility test on mid-range hardware passes; otherwise hide | Phase 3 |
| Audio | Audio Trimmer / Ringtone Maker | Waveform with handles, fade in/out | MVP |
| Audio | Audio Converter | MP3, WAV, AAC/M4A, OGG, FLAC | MVP |
| Audio | Audio Compressor | Target bitrate or target size | Phase 2 |
| Audio | Audio Speed Changer | Pitch preserved | Phase 2 |
| Audio | Noise Remover | RNNoise WASM | Phase 2 |
| Audio | Voice Enhancer | Noise removal + normalisation + light EQ chain | Phase 3 |
| PDF | PDF Compressor | Target size or quality levels; render → re-encode images → rebuild; show result vs target | MVP |
| PDF | PDF Merger | Drag to reorder files | MVP |
| PDF | PDF to JPG | Per page, DPI choice, ZIP | MVP |
| PDF | JPG to PDF / Multiple Images to PDF | Page size (A4/Letter/fit), margins, order, orientation | MVP |
| PDF | PDF Splitter | Page ranges, every N pages, extract selected | Phase 2 |
| PDF | PDF Rotator | Per page or all | Phase 2 |
| PDF | PDF Page Reorder / Delete | Thumbnail grid with drag-and-drop | Phase 2 |
| Optimizer | Universal File Optimizer | Upload → choose purpose → auto settings → download (Section 9) | Phase 2 |

### FormReady

| Tool | Key behaviour | Phase |
|---|---|---|
| Application Presets | Pick a named preset → photo/signature/PDF settings filled in automatically (Section 8) | MVP |
| Photo Size Adjuster | Exact px or cm at DPI + KB range (min and max) + format; face-safe crop guides | MVP |
| Signature Resizer & Cropper | Auto-trim whitespace, boost contrast, white background, exact px + KB | MVP |
| Exact KB Compressor | Same engine as Image Compressor with KB min/max range UI | MVP |
| PDF Size Reducer | Same engine as PDF Compressor with KB targets (100 KB, 200 KB, 500 KB, 1 MB) | MVP |
| Images to PDF | Same engine as JPG to PDF, defaults for certificates | MVP |
| Application Document Checker | Upload a file + pick a preset (or enter limits) → pass/fail report on size, dimensions, format, DPI, aspect ratio, with a one-click "Fix it" | MVP |
| Background Whitener / Changer | Background removal + white or chosen colour; for ID photos | Phase 2 |
| Passport Photo Maker | Face detection → centred crop to preset ratio → white background → single photo or print sheet (4/6/8 per page) | Phase 2 |
| Document Scanner / Cleaner | OpenCV: detect edges, straighten, crop, whiten background, increase contrast | Phase 2 |

**Duplicates are intentional pages, not duplicate code.** Exact KB Compressor = Image Compressor engine. PDF Size Reducer = PDF Compressor engine. Signature tool = resize + crop + compress engines.

---

## 8. Application presets (FormReady)

Presets are JSON files in `src/config/presets/`, validated by a Zod schema at build time (build fails on invalid data).

```ts
const PresetSchema = z.object({
  id: z.string(),                    // 'ssc-cgl'
  name: z.string(),                  // 'SSC CGL'
  category: z.enum(['exam', 'job', 'university', 'passport-id', 'general']),
  country: z.string().default('IN'),
  documents: z.array(z.object({
    type: z.enum(['photo', 'signature', 'thumb-impression', 'pdf-document']),
    label: z.string(),
    format: z.array(z.enum(['jpg', 'jpeg', 'png', 'pdf'])),
    minKB: z.number().optional(),
    maxKB: z.number(),
    widthPx: z.number().optional(),
    heightPx: z.number().optional(),
    widthCm: z.number().optional(),
    heightCm: z.number().optional(),
    dpi: z.number().optional(),
    background: z.enum(['white', 'light', 'any']).optional(),
    notes: z.string().optional(),
  })),
  sourceUrl: z.string().url(),       // official notification
  lastVerified: z.string(),          // ISO date
  verified: z.boolean(),             // false = placeholder, shown with a warning and noindex
});
```

Rules:
- **You must not invent specification values.** Create the schema, the UI and 2–3 example files with `verified: false` and obviously fake placeholder values. I will supply real values from official notices.
- Unverified presets render a clear "Not yet verified — check the official notice" banner and get `noindex`.
- Every preset page shows: the official source link, the last-verified date, a warning "Always confirm with the latest official notification", and a "Report a problem" link (mailto or a form link from config).
- Always offer **manual settings** next to presets, because requirements differ between institutions.
- Starter preset list for me to fill: SSC CGL, SSC CHSL, UPSC CSE, IBPS PO, SBI PO, RRB NTPC, NEET UG, JEE Main, CUET UG, Indian Passport, PAN Card, generic "Government job form", generic "University admission".
- The preset page flow: choose preset → choose document type → upload → auto process (resize → compress into KB range → convert format → verify) → pass/fail report → download.

---

## 9. Universal File Optimizer

Destinations are JSON configs in `src/config/destinations/` with the same verified/sourceUrl/lastVerified pattern.

Flow: upload any file → detect type → choose purpose → settings applied automatically → process → result with explanation of what was done ("Resized to 1080×1350, converted to JPG, compressed to 312 KB").

Purposes: WhatsApp, Instagram (post/story/reel), Email attachment, Website (WEBP, under a size budget), Discord, **University application** and **Government form** — the last two hand off to the FormReady preset picker instead of guessing.

Do not hardcode platform limits from memory. Put sensible placeholder values in config with `verified: false` and list them in `docs/PROGRESS.md` for me to verify.

---

## 10. Engine and performance requirements

- **Exact-size algorithm (images):** binary search on encoder quality (max ~8 iterations) to land in `[minKB, maxKB]`; if quality hits the floor and the file is still too big, step dimensions down by ~10% and repeat. Return the best result and whether the target was met. Unit-test with fixtures for 20 KB, 50 KB, 100 KB, 200 KB targets.
- **Exact-size (video):** bitrate = (target size × 8 / duration) − audio bitrate, with a safety margin; warn when the target is unrealistic for the duration.
- **Exact-size (PDF):** try lossless optimisation first, then re-render pages at decreasing DPI/quality until under target; report if impossible without unreadable quality.
- **Memory guards:** read `navigator.deviceMemory` when available; set per-tool size limits by device class in `src/config/limits.ts`; refuse early with a friendly message instead of crashing.
- **Workers:** one worker per engine family; terminate on cancel; transfer `ArrayBuffer`s (no copies); clean up object URLs.
- **Model and WASM caching:** Cache API with versioned keys; show size before first download.
- **Performance budgets (tool pages, mobile, Lighthouse):** Performance ≥ 90, SEO = 100, Accessibility ≥ 95, Best Practices ≥ 95. LCP < 2.5 s, CLS < 0.05, INP < 200 ms. Initial JS for a tool page < 150 KB gzipped (engines excluded, they load on demand).
- **Browser support:** latest Chrome, Edge, Firefox, Safari (desktop and iOS), Samsung Internet. Feature-detect WebGPU, WebCodecs, SharedArrayBuffer and fall back gracefully; hide a tool with a clear note if it cannot run.

---

## 11. Security headers and the ads vs ffmpeg conflict

Multithreaded ffmpeg.wasm needs `SharedArrayBuffer`, which requires cross-origin isolation (`Cross-Origin-Opener-Policy: same-origin` + `Cross-Origin-Embedder-Policy: require-corp` or `credentialless`). These headers can break third-party ad scripts and iframes.

Required approach:
1. Default: **single-thread ffmpeg core everywhere** (works without isolation, compatible with ads).
2. Create a test page that enables `COEP: credentialless` and loads a test AdSense unit; document in `docs/ARCHITECTURE.md` whether ads still render in Chrome, Firefox and Safari.
3. Only if safe, enable the multi-thread core on video pages via `public/_headers`.

Other headers in `public/_headers`: a Content-Security-Policy that allows our origin, R2 asset origin, Google ads/analytics domains and `wasm-unsafe-eval`; `X-Content-Type-Options: nosniff`; `Referrer-Policy: strict-origin-when-cross-origin`; `Permissions-Policy` disabling camera/mic/geolocation unless a tool needs them; long cache headers for hashed assets and WASM/models.

---

## 12. Ads and consent

- `AdSlot` component with props `slot`, `format`, and `reservedHeight`. It **reserves space** to prevent layout shift and lazy-loads when near the viewport.
- Controlled by env vars: `NEXT_PUBLIC_ADS_ENABLED`, `NEXT_PUBLIC_ADSENSE_CLIENT`. When disabled (default in development and before approval), render a neutral placeholder box in dev and nothing in production.
- **Placement rules (max 3–4 per page):** below the processing progress view; beside or above the result card (never mimicking the download button); within the content below the tool; sticky sidebar on desktop only. **Never** pop-ups, interstitials, ads over the upload area, or fake download buttons.
- **Consent:** cookie banner with Accept / Reject / Customise; integrate Google Consent Mode v2; ads and analytics load only according to consent; EU/UK users must see the banner. Store consent in `localStorage` with a version number.
- `public/ads.txt` placeholder with a comment; I will fill it after approval.

---

## 13. SEO requirements (this is how the site gets traffic)

- **Every tool, variant, preset, destination and guide is a static page** with a unique title (≤ 60 chars), meta description (≤ 155 chars), H1 containing the target keyword, canonical URL, Open Graph and Twitter tags.
- **Tool page content template** (MDX in `src/content/tools/`): tool UI above the fold → "How to use" (3 steps) → 150–300 words of useful notes (when to use, limits, tips) → FAQ (4–6 Q&As) → related tools (3 same-mode + 1 other-mode) → privacy line.
- **Structured data (JSON-LD):** `WebApplication`/`SoftwareApplication` on tool pages, `FAQPage` on pages with FAQs, `HowTo` where it fits, `BreadcrumbList` everywhere, `Organization` + `WebSite` on the home page.
- **Sitemap** generated from the registry, presets (verified only), destinations and guides. `robots.txt` allows all and points to the sitemap.
- **URL map:**
  - `/` FileFix home
  - `/{category}/{tool}` e.g. `/image/compress`, `/video/to-mp3`, `/pdf/merge`
  - `/{category}/{tool}-to-{size}` variants e.g. `/image/compress-to-50kb`
  - `/optimize/{destination}` e.g. `/optimize/whatsapp`
  - `/formready/` FormReady home
  - `/formready/{tool}` e.g. `/formready/signature-resizer`
  - `/formready/presets/{preset}` e.g. `/formready/presets/ssc-cgl`
  - `/formready/checker`
  - `/guides/{slug}`
- **Internal linking:** breadcrumbs, category hub pages listing all tools, related tools, guides linking to tools.
- **i18n-ready:** structure content so Hindi (`/hi/...`) can be added in Phase 2 for FormReady pages without refactoring (copy in content files, not hardcoded in components; `hreflang` support in metadata helper).
- Write initial copy for every MVP page. Keep it genuinely useful and specific; no keyword stuffing, no duplicated paragraphs across variants. Mark all copy with a `reviewed: false` frontmatter flag so I can review it.

---

## 14. Analytics events

Thin wrapper `track(event, params)` that no-ops without consent. Events: `tool_view`, `file_selected` (type, size bucket), `process_start`, `process_success` (duration bucket, target met), `process_error` (error code), `download`, `batch_download`, `preset_selected`, `mode_switch`, `cross_mode_click`. **Never send file names or file contents.**

---

## 15. Licences and legal

- Keep `docs/LICENSES.md` listing every runtime dependency, model and WASM build with its licence.
- **Allowed:** MIT, Apache-2.0, BSD, ISC, MPL-2.0, LGPL (only if dynamically loaded and the licence terms are met — document how).
- **Not allowed without my approval:** GPL/AGPL libraries or ffmpeg builds that include GPL codecs, and AI models with non-commercial licences (some popular background-removal models are non-commercial — check before using any model).
- Credit open-source projects on an `/about/open-source` page.
- Legal pages: About, Contact, Privacy Policy (states that files never leave the device, explains cookies, ads, analytics and consent), Terms of Use, Cookie Policy. Write drafts and mark them `reviewed: false`; I will review them.
- No YouTube/Instagram/TikTok downloaders, ever.
- Never use real ID documents or real people's photos in fixtures, examples or screenshots. Generate synthetic test images.

---

## 16. Milestones (stop and report after each)

**M0 — Foundation**
- Next.js static export, TypeScript strict, Tailwind, shadcn/ui, ESLint, Prettier, Husky, Vitest, Playwright, GitHub Actions CI.
- `site.ts` config, root layout, header with mode toggle, footer, theme toggle, legal page shells, 404 page.
- Tool registry with types, dynamic routes with `generateStaticParams`, sitemap, robots, JSON-LD helpers, metadata helper.
- Cloudflare Pages deploy config, `_headers`, `_redirects`.
- Acceptance: `pnpm build` produces a static site; CI green; Lighthouse ≥ targets on the home page.

**M1 — Tool shell + image engine**
- Shared tool shell (upload, settings, progress, result, before/after, batch, ZIP, errors, cancel).
- Image worker + engine: decode (incl. HEIC), resize, crop, encode, exact-KB compression.
- Tools: Image Compressor (+ size variants), Image Resizer, Image Cropper, Image Converter, Bulk Converter.
- Acceptance: unit tests for exact-KB targets; E2E test that compresses a fixture to under 50 KB and downloads it.

**M2 — PDF engine**
- PDF worker: merge, PDF→JPG, images→PDF, compress-to-target.
- Tools: PDF Compressor (+ size variants), PDF Merger, PDF to JPG, JPG to PDF / Multiple Images to PDF.

**M3 — FormReady MVP**
- FormReady home, preset schema + loader + placeholder presets, preset pages, Photo Size Adjuster, Signature Resizer & Cropper, Exact KB Compressor page, PDF Size Reducer page, Images to PDF page, Application Document Checker.
- Cross-mode cards.

**M4 — Video + audio basics**
- ffmpeg.wasm loader (single-thread), caching, progress parsing, cancel.
- Tools: Video to MP3, Video Compressor (+ MB variants), Video Trimmer, Audio Trimmer/Ringtone, Audio Converter.
- COEP + ads compatibility test page and findings.

**M5 — Launch readiness**
- Ads component + consent banner + Consent Mode v2 (ads disabled by env until approval).
- Analytics wrapper and events.
- Home page: hero with smart file detection dropzone, category grid (Images, Video, Audio, PDF, FormReady, Optimizer), popular tools, FormReady section with preset picker, "Why FileFix Studio" (easy, exact size control, batch, private).
- Copy for every page (MDX), 5 starter guides (e.g. "How to reduce photo size to 20KB for exam forms", "How to compress a video for WhatsApp", "How to make a PDF under 200KB", "How to resize a signature for online forms", "HEIC to JPG on Windows").
- Full accessibility pass, Lighthouse pass on every template, real-device test checklist in `docs/`.
- Acceptance: all MVP pages live in a preview deploy, CI green, `docs/PROGRESS.md` complete.

**M6 — Phase 2 tools**
- AI engine (ONNX, WebGPU + WASM fallback, model cache): Background Remover, Image Enhancer, Background Whitener, Passport Photo Maker (MediaPipe).
- Document Scanner (OpenCV.js), Noise Remover (RNNoise).
- Video to GIF, Video Converter, Video Resizer, Video Speed Changer, Audio Compressor, Audio Speed Changer.
- PDF Splitter, Rotator, Page Reorder/Delete.
- Universal File Optimizer with destination configs.
- Hindi versions of top FormReady pages.

**M7 — Phase 3 (later, on my instruction)**
- Video Enhancer (only after feasibility test), Voice Enhancer.
- Pro plan groundwork (no ads, bigger batches) — this is the first time a backend may be introduced; propose an architecture first, do not build without approval.

---

## 17. Definition of done (every tool)

- Works on latest Chrome, Firefox, Safari desktop and on a mid-range Android phone (I will test; you provide the checklist).
- Handles: wrong file type, empty file, huge file, corrupted file, cancel mid-way, batch with one bad file.
- Unit tests for the engine function; at least one Playwright E2E path.
- Page has complete SEO metadata, JSON-LD, MDX copy, FAQ and related tools.
- No layout shift from ads or late-loading UI; Lighthouse targets met.
- No console errors; no file data leaves the browser (verify in the Network tab and note it in the PR description).

---

## 18. What to do right now

1. Read this whole file.
2. Reply with: (a) any questions or conflicts you see, (b) your proposed package list with versions and licences, (c) a short plan for M0.
3. Wait for my "go", then build M0.
