# Adding a tool

1. Add `src/tools/definitions/<id>.ts` with `status: 'hidden'`, and list it in `definitions/index.ts`.
   Its position there is its position in menus.
2. Give it four related tools: three from the same mode and one from the other.
3. Check it with `pnpm dev`, which shows hidden tools.
4. Add its schema, defaults, fields and `run()` in `src/tools/runtime`, and list it in `index.ts`. Reuse
   an existing engine if possible. The settings panel is built from `fields`; add an `Editor` only if the
   user has to work on the file itself, as in the cropper. Import `z` from `./zod`. Set
   `together` if all files make one result, as in the PDF merger.
5. Add its MDX copy to `src/content/tools`, and list it in `index.ts`. Each variant needs its own copy.
6. Give it an icon in `src/components/tool-shell/tool-icon.tsx`. Its colour comes from its category.
7. Add unit tests for the engine and a browser test from upload to download.
8. Set `status: 'live'`. The page, menus, hub, search and sitemap update themselves.

After changing a home page or category heading, the logo or a drawing, run `pnpm build` and then
`pnpm generate:images` to redraw the share pictures and icons.

To add a guide, put its MDX in `src/content/guides` and list it in `index.ts`. Its page, links and sitemap
entry follow.

The unit tests reject duplicate or overlong SEO text, broken related links, and any visible tool
without a runtime or copy.
