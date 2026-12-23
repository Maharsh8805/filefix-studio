# FileFix Studio + FormReady

Free file tools that run entirely in the browser. The full specification is in [CLAUDE.md](CLAUDE.md).

## Run it

Needs Node 24.14.1 or later and pnpm.

```
pnpm install
pnpm dev            # http://localhost:3000, including unfinished tools
```

## Check it

```
pnpm lint
pnpm typecheck
pnpm test
pnpm build          # production build in out/
pnpm check:bundle   # initial JavaScript budget
pnpm test:e2e       # needs a production build and: pnpm exec playwright install chromium
pnpm lighthouse     # needs a production build and Chrome
pnpm start          # serve out/ with the real Cloudflare headers
```

`pnpm build:preview` builds hidden tools too, with every page set to noindex.

More in [docs/](docs): [progress](docs/PROGRESS.md), [architecture](docs/ARCHITECTURE.md),
[adding a tool](docs/ADDING-A-TOOL.md), [presets](docs/PRESETS.md),
[deployment](docs/DEPLOYMENT.md) and [licences](docs/LICENSES.md).
