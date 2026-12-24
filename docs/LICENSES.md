# Licences

Direct runtime dependencies. Update this file and `src/content/legal/open-source.mdx` together.

| Package                  | Version | Licence    |
| ------------------------ | ------- | ---------- |
| next, @next/mdx          | 16.5.3  | MIT        |
| react, react-dom         | 19.3.1  | MIT        |
| @mdx-js/loader           | 3.1.1   | MIT        |
| radix-ui                 | 1.9.1   | MIT        |
| clsx                     | 2.1.1   | MIT        |
| tailwind-merge           | 3.7.3   | MIT        |
| class-variance-authority | 0.7.1   | Apache-2.0 |
| lucide-react             | 1.93.0  | ISC        |
| @cantoo/pdf-lib          | 2.11.1  | MIT        |
| @jsquash/avif            | 2.1.1   | Apache-2.0 |
| @jsquash/jpeg            | 1.6.0   | Apache-2.0 |
| @jsquash/oxipng          | 2.3.0   | Apache-2.0 |
| @jsquash/png             | 3.1.1   | Apache-2.0 |
| @jsquash/resize          | 2.1.1   | Apache-2.0 |
| @jsquash/webp            | 1.5.0   | Apache-2.0 |
| comlink                  | 4.4.2   | Apache-2.0 |
| fflate                   | 0.8.4   | MIT        |
| libheif-js               | 1.23.7  | LGPL-3.0   |
| pdfjs-dist               | 6.5.438 | Apache-2.0 |
| react-dropzone           | 20.2.3  | MIT        |
| zod                      | 4.6.7   | MIT        |

Styles compiled into the site: tailwindcss 4.3.5 and tw-animate-css 1.5.0, both MIT. Components based
on shadcn/ui, MIT.

## Fonts and PDF.js data

PDF.js data is copied to `/vendor/pdfjs-<version>/` with its licence files: Adobe character maps
(BSD-3-Clause), a CMYK colour profile (CC0), Foxit fonts (BSD-3-Clause), and WASM decoders for JPEG 2000,
JBIG2 and colour (permissive; each licence is beside the file).

**Approved by the product owner on 24 December 2026:** Arimo (@expo-google-fonts/arimo 0.4.3) is under the SIL Open Font
License 1.1. It is free for commercial use, but section 15 of the specification doesn't list it. It
replaces PDF.js's Liberation Sans, which is GPL 2 with exceptions and is **not** copied. Without either,
Arial and Helvetica text can't be drawn when a PDF doesn't include its fonts.

## WASM builds

jSquash packages these upstream codecs. All are permissive: MozJPEG (IJG, BSD-3-Clause, zlib), libwebp
(BSD-3-Clause), libavif and libaom (BSD-2-Clause), OxiPNG and the resize crate (MIT).

libheif-js contains libheif and libde265, both LGPL-3.0. Its binary also mentions dav1d, OpenH264 and
OpenJPEG (all BSD-2-Clause), and none of the GPL encoders we searched for, such as x265. We meet the
LGPL terms this way:

- `scripts/copy-vendor.mjs` copies the unmodified file and its licence to `/vendor/libheif-<version>/`.
- The worker loads it at run time as a separate file. It is never bundled, so anyone can replace it.
- The open-source page credits it and links to the source.

HEIC uses HEVC, which is covered by patents in some countries. That is separate from the software
licence and worth raising with a lawyer before launch.

There are no AI models yet. Development tools are not shipped to visitors.
