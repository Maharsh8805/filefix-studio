# Presets

Presets are JSON files in `src/config/presets`. `schema.ts` checks them, and invalid data stops the build.

## Rules

- Values come only from the product owner, taken from an official notice. Never fill one in from
  memory or from another website.
- Each preset records its official `sourceUrl` and the `lastVerified` date.
- Until its values are checked, a preset has `verified: false`, shows a warning, is noindex and stays out
  of the sitemap.
- The live site offers no presets until one is verified: no menu entry, no list and no choice in the checker.
  `offeredPresets` in `src/config/presets/index.ts` decides this. Preview builds show them all.
- Placeholder presets use fictional names, never a real exam or document. A unit test enforces this.

## Adding one

1. Copy an example file and name it after the preset's `id`, which is also its web address.
2. Fill in the values below, exactly as the notice gives them. Leave out anything it doesn't mention.
3. Set `sourceUrl`, `lastVerified` and `verified: true`.
4. Add the file to `index.ts`, then run `pnpm test` and `pnpm build`.

When the first real preset is ready, delete the examples and update the tests that name them.

| Field                    | Meaning                                                                     |
| ------------------------ | --------------------------------------------------------------------------- |
| `type`                   | `photo`, `signature`, `thumb-impression` or `pdf-document`                  |
| `label`                  | The name the form uses                                                      |
| `format`                 | `jpg`, `jpeg` and `png` for images, or `pdf`. JPG is preferred when allowed |
| `maxKB`, `minKB`         | `maxKB` is required                                                         |
| `widthPx` and `heightPx` | Exact pixels. Give both or neither                                          |
| `widthCm` and `heightCm` | Centimetres. Without `dpi`, only the shape is checked                       |
| `dpi`                    | Only if the notice states one                                               |
| `background`             | `white`, `light` or `any`. A reminder only, until M6                        |
| `notes`                  | Anything else, such as "taken within three months"                          |

The schema has no way to record a range of dimensions. If a notice gives one, raise it before adding the
preset.

## Values needed

SSC CGL, SSC CHSL, UPSC CSE, IBPS PO, SBI PO, RRB NTPC, NEET UG, JEE Main, CUET UG, Indian Passport,
PAN Card, a general government job form and a general university admission form.
