# Adding a tool

1. Add `src/tools/definitions/<id>.ts` with `status: 'hidden'`, and list it in `definitions/index.ts`.
   Its position there is its position in menus.
2. Give it four related tools: three from the same mode and one from the other.
3. Check it with `pnpm dev`, which shows hidden tools.
4. Add its schema, defaults and `run()` in `src/tools/runtime`, reusing an existing engine if possible.
5. Add its MDX copy to `src/content/tools`, and list it in `index.ts`. Each variant needs its own copy.
6. Add unit tests for the engine and a browser test from upload to download.
7. Set `status: 'live'`. The page, menus, hub and sitemap update themselves.

The unit tests reject duplicate or overlong SEO text, broken related links, and any visible tool
without a runtime or copy.
