// Draws the pictures for shared links and the icons, using the lettering and drawings of the built
// site. Run `pnpm build` first, then this after changing a heading, the logo or a drawing.
import { spawn } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const PORT = 4179;
const root = join(import.meta.dirname, '..');
const logo = await readFile(join(root, 'src/app/icon.svg'), 'utf8');

const CARDS = [
  { id: 'filefix', path: '/', art: '.counter svg[viewBox="0 0 260 176"]', width: 450 },
  { id: 'formready', path: '/formready', art: 'h1 ~ svg, div:has(> h1) + svg', width: 400 },
  ...['image', 'video', 'audio', 'pdf'].map((id) => ({
    id,
    path: `/${id}`,
    art: 'main header svg',
    width: 430,
  })),
];

const server = spawn(process.execPath, [join(root, 'scripts/serve-out.mjs'), String(PORT)]);
await new Promise((resolve) => server.stdout.once('data', resolve));
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await mkdir(join(root, 'public/og'), { recursive: true });
  for (const { id, path, art, width } of CARDS) {
    await page.goto(`http://127.0.0.1:${PORT}${path}`, { waitUntil: 'networkidle' });
    await page.evaluate(
      ({ id, art, width }) => {
        const drawing = document.querySelector(art).outerHTML;
        const heading = document.querySelector('h1').innerHTML;
        const brand = document.querySelector('header a').innerHTML;
        const awning = document.querySelector('header > svg').outerHTML;
        const mode = id === 'formready' ? 'formready' : 'filefix';
        const atCounter = id === 'filefix';
        document.body.innerHTML = `<div data-mode="${mode}"><div ${mode === id ? '' : `data-kind="${id}"`} class="panel"
          style="height:630px;position:relative;overflow:hidden">
          <div style="background:#fff;height:92px;display:flex;align-items:center;padding:0 64px;font-size:44px;gap:14px"
            class="font-sign text-primary" id="brand">${brand}</div>
          <div style="transform:scale(1.5);transform-origin:0 0;width:67%">${awning}</div>
          <div style="position:absolute;left:64px;top:150px;bottom:40px;width:${1200 - 64 - width - 90}px;display:flex;align-items:center">
            <div class="painted" id="words" style="font-size:${id.length > 5 ? 66 : 116}px">${heading}</div></div>
          <div id="art" style="position:absolute;right:56px;width:${width}px;${atCounter ? 'bottom:-4px' : 'top:58%;transform:translateY(-50%)'}">${drawing}</div>
        </div></div>`;
        document.querySelector('#brand svg').style.cssText = 'width:52px;height:52px';
        document.querySelector('#art svg').style.cssText =
          'width:100%;max-width:none;margin:0;display:block';
      },
      { id, art, width },
    );
    // The handwriting font is only fetched once something uses it.
    await page.waitForTimeout(300);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: join(root, `public/og/${id}.png`) });
  }

  /** The logo on a painted square. Phones cut the corners off a maskable one, so it has more room. */
  const icon = async (size, { background = 'transparent', room = 0 } = {}) => {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(
      `<body style="margin:0;background:${background}"><div style="padding:${size * room}px;line-height:0">${logo}</div></body>`,
    );
    return page.screenshot({ omitBackground: true });
  };
  const yellow = '#ffc629';
  await writeFile(
    join(root, 'src/app/apple-icon.png'),
    await icon(180, { background: yellow, room: 0.13 }),
  );
  await writeFile(join(root, 'public/icon-192.png'), await icon(192));
  await writeFile(join(root, 'public/icon-512.png'), await icon(512));
  await writeFile(
    join(root, 'public/icon-maskable-512.png'),
    await icon(512, { background: yellow, room: 0.21 }),
  );

  // An .ico file is a short table followed by ordinary PNG files.
  const small = [];
  for (const size of [16, 32, 48]) small.push({ size, png: await icon(size) });
  const table = Buffer.alloc(6 + 16 * small.length);
  table.writeUInt16LE(1, 2);
  table.writeUInt16LE(small.length, 4);
  let offset = table.length;
  small.forEach(({ size, png }, index) => {
    const at = 6 + 16 * index;
    table.writeUInt8(size, at);
    table.writeUInt8(size, at + 1);
    table.writeUInt16LE(1, at + 4);
    table.writeUInt16LE(32, at + 6);
    table.writeUInt32LE(png.length, at + 8);
    table.writeUInt32LE(offset, at + 12);
    offset += png.length;
  });
  await writeFile(
    join(root, 'src/app/favicon.ico'),
    Buffer.concat([table, ...small.map(({ png }) => png)]),
  );
} finally {
  await browser.close();
  server.kill();
}
