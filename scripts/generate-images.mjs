// Draws the Open Graph images and the Apple touch icon. Rerun after changing a tagline or the logo.
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const root = join(import.meta.dirname, '..');
const logo = await readFile(join(root, 'src/app/icon.svg'), 'utf8');
const cards = [
  ['filefix', 'FileFix Studio', 'One Platform. Every File. Every Fix.', '#1d4ed8'],
  ['formready', 'FormReady', 'Application-ready photos, signatures and documents.', '#15713a'],
];

await mkdir(join(root, 'public/og'), { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const [id, name, tagline, colour] of cards) {
  await page.setContent(`<body style="margin:0;height:630px;box-sizing:border-box;padding:90px;
    background:${colour};color:#fff;font-family:system-ui,sans-serif;display:flex;
    flex-direction:column;justify-content:center">
    <div style="width:110px">${logo.replace('#1d4ed8', '#fff').replace('stroke="#fff"', `stroke="${colour}"`)}</div>
    <div style="font-size:92px;font-weight:700;margin-top:30px">${name}</div>
    <div style="font-size:42px;margin-top:14px">${tagline}</div></body>`);
  await page.screenshot({ path: join(root, `public/og/${id}.png`) });
}
await page.setViewportSize({ width: 180, height: 180 });
await page.setContent(
  `<body style="margin:0;background:#fff"><div style="padding:20px;width:140px">${logo}</div></body>`,
);
await page.screenshot({ path: join(root, 'src/app/apple-icon.png') });
await browser.close();
