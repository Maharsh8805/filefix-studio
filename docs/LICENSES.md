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

Styles compiled into the site: tailwindcss 4.3.5 and tw-animate-css 1.5.0, both MIT. Components based
on shadcn/ui, MIT.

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
