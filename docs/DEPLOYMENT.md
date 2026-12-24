# Deploying to Cloudflare Pages

In the Cloudflare dashboard, create a Pages project from the GitHub repository with:

| Setting              | Value                      |
| -------------------- | -------------------------- |
| Build command        | `pnpm build`               |
| Output directory     | `out`                      |
| Environment variable | `NODE_VERSION` = `24.14.1` |

For preview deployments only, set `NEXT_PUBLIC_PREVIEW` to `1` to include hidden tools. Never set it
for production, because it makes every page noindex.

For ads and analytics, see [ADS-AND-ANALYTICS.md](ADS-AND-ANALYTICS.md).

To change the domain, edit `SITE_URL` and `ASSET_ORIGIN` in `src/config/site.ts`, and the asset domain
in `public/_headers`. A unit test fails if the asset domains differ.

Pages accepts files up to 25 MiB. The largest file we serve is about 18 MB, so R2 isn't needed. `ASSET_ORIGIN` is
kept for larger files later.
