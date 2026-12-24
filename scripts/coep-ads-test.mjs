// Shows whether ads still load when a page is cross-origin isolated. Findings: docs/ARCHITECTURE.md.
//   node scripts/coep-ads-test.mjs           tests Chromium, Firefox and WebKit, then stops
//   node scripts/coep-ads-test.mjs --serve   keeps the pages open for other browsers, such as Safari
// The ad is Google's public sample unit. To test AdSense itself, on a domain that Google has approved,
// add --client=ca-pub-... --slot=...
import { mkdir } from 'node:fs/promises';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { chromium, firefox, webkit } from '@playwright/test';

const PAGE = 4310;
const OTHER = 4311;
const POLICIES = ['none', 'credentialless', 'require-corp'];
const args = process.argv.slice(2);
const option = (name) =>
  args
    .find((arg) => arg.startsWith(`--${name}=`))
    ?.slice(name.length + 3)
    .replace(/[^\w-]/g, '');
const client = option('client');
const slot = option('slot');

const googleSample = `
<div id="ad" style="width:300px;height:250px"></div>
<script async src="https://securepubads.g.doubleclick.net/tag/js/gpt.js"></script>
<script>
  window.googletag = window.googletag || { cmd: [] };
  googletag.cmd.push(() => {
    report.adScript = 'loaded';
    googletag.defineSlot('/6355419/Travel/Europe/France/Paris', [300, 250], 'ad')
      .addService(googletag.pubads());
    googletag.pubads().addEventListener('slotRenderEnded', (e) => {
      report.ad = e.isEmpty ? 'no ad returned' : 'ad returned';
    });
    googletag.pubads().addEventListener('slotOnload', () => { report.adFrame = 'load event'; });
    googletag.enableServices();
    googletag.display('ad');
  });
</script>`;

const adsense = `
<ins class="adsbygoogle" id="ad" style="display:block;width:300px;height:250px"
  data-ad-client="${client}" data-ad-slot="${slot}" data-adtest="on"></ins>
<script async crossorigin="anonymous" onload="report.adScript='loaded'"
  src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}"></script>
<script>(window.adsbygoogle = window.adsbygoogle || []).push({});</script>`;

const page = (policy) => `<!doctype html><meta charset="utf-8"><title>${policy}</title>
<h1>Policy: ${policy}</h1><pre id="out"></pre>
<script>
  const report = { isolated: self.crossOriginIsolated, script: 'blocked', plainFrame: 'blocked',
    credentiallessFrame: 'blocked', adScript: 'blocked', ad: 'none', adFrame: 'none' };
  addEventListener('message', (e) => { if (e.data in report) report[e.data] = 'loaded'; });
  setInterval(() => { out.textContent = JSON.stringify(report, null, 2); }, 300);
</script>
<script src="http://localhost:${OTHER}/script.js"></script>
<iframe src="http://localhost:${OTHER}/plainFrame" height="40"></iframe>
<iframe credentialless src="http://localhost:${OTHER}/credentiallessFrame" height="40"></iframe>
${client && slot ? adsense : googleSample}`;

// Like most ad servers, this one sends none of the headers that isolation asks for.
const other = createServer((req, res) => {
  const name = req.url.slice(1).replace(/\W.*/, '');
  if (name === 'script') {
    res.setHeader('Content-Type', 'text/javascript').end("report.script = 'loaded';");
  } else {
    res.setHeader('Content-Type', 'text/html');
    res.end(`Frame shown<script>parent.postMessage('${name}', '*')</script>`);
  }
}).listen(OTHER);

const main = createServer((req, res) => {
  const policy = POLICIES.find((name) => req.url === `/${name}`);
  if (!policy) return res.writeHead(404).end();
  if (policy !== 'none') {
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    res.setHeader('Cross-Origin-Embedder-Policy', policy);
  }
  res.setHeader('Content-Type', 'text/html').end(page(policy));
}).listen(PAGE);

if (args.includes('--serve')) {
  for (const policy of POLICIES) console.log(`http://localhost:${PAGE}/${policy}`);
} else {
  const shots = join(import.meta.dirname, '..', 'test-results', 'coep');
  await mkdir(shots, { recursive: true });
  const run = async (type, policy) => {
    const browser = await type.launch();
    try {
      const tab = await browser.newPage();
      const problems = new Set();
      tab.on('requestfailed', (r) => {
        const { hostname } = new URL(r.url());
        problems.add(`${r.resourceType()} ${hostname}: ${r.failure()?.errorText}`);
      });
      await tab.goto(`http://localhost:${PAGE}/${policy}`, { waitUntil: 'commit' });
      await tab.waitForTimeout(12_000);
      const report = await tab.evaluate('report');
      await tab.screenshot({ path: join(shots, `${type.name()}-${policy}.png`) });
      return { browser: type.name(), policy, ...report, problems: [...problems].slice(0, 6) };
    } finally {
      await browser.close();
    }
  };
  const results = await Promise.all(
    [chromium, firefox, webkit].map(async (type) => {
      const rows = [];
      for (const policy of POLICIES) rows.push(await run(type, policy));
      return rows;
    }),
  );
  const rows = results.flat();
  console.table(
    rows,
    Object.keys(rows[0]).filter((key) => key !== 'problems'),
  );
  console.log(`Ad events fire even for blank ads, so look at the pictures in ${shots}`);
  for (const { browser, policy, problems } of rows)
    if (problems.length) console.log(browser, policy, problems);
  main.close();
  other.close();
}
