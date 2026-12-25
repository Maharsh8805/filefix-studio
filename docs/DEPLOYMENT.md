# Deploying to Cloudflare Pages

The free plan is enough. It allows 500 builds a month and 20,000 files a site; we have about 900.

## Put the site online

1. Create an account at [dash.cloudflare.com](https://dash.cloudflare.com) and open **Workers & Pages**.
2. Select **Create application**. At the bottom of the page select **Get started** or **Continue to Pages**, then
   **Import an existing Git repository**. The first buttons create a Worker, which is something else.
3. Select **GitHub**, sign in, choose `filefix-studio` and select **Begin setup**.
4. Fill in the settings below and select **Save and Deploy**.

| Setting                | Value                      |
| ---------------------- | -------------------------- |
| Production branch      | `main`                     |
| Framework preset       | None                       |
| Build command          | `pnpm build`               |
| Build output directory | `out`                      |
| Environment variable   | `NODE_VERSION` = `24.14.1` |
| Environment variable   | `PNPM_VERSION` = `12.21.0` |

The site then opens at an address ending in `.pages.dev`. Search engines ignore that address on purpose, until the
site has its own domain. Every push to `main` updates it.

## Add the domain

1. Buy the domain. If it's bought elsewhere, add it to Cloudflare and point its nameservers there.
2. In the Pages project open **Custom domains**, select **Set up a custom domain**, enter it and select **Continue**.
3. If it isn't `filefix.studio`, change it in the code as described below.

## Settings

For preview deployments only, set `NEXT_PUBLIC_PREVIEW` to `1` to include hidden tools. Never set it
for production, because it makes every page noindex.

For ads and analytics, see [ADS-AND-ANALYTICS.md](ADS-AND-ANALYTICS.md).

To change the domain, edit `SITE_URL` and `ASSET_ORIGIN` in `src/config/site.ts`, and the asset domain
in `public/_headers`. A unit test fails if the asset domains differ.

Pages accepts files up to 25 MiB. The largest file we serve is about 18 MB, so R2 isn't needed. `ASSET_ORIGIN` is
kept for larger files later.
