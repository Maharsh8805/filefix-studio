import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { pngFile } from '../fixtures/images';
import { READY, choose, download, start } from './helpers';

const row = (page: Page, label: string) =>
  page
    .getByRole('row')
    .filter({ has: page.getByRole('rowheader', { name: new RegExp(`^${label}`) }) });
const PASSES = 'This file meets the requirements';
const FAILS = 'This file needs changes';

test('makes a photo with exact dimensions inside a KB range', async ({ page }) => {
  await choose(page, '/formready/photo-size-adjuster', pngFile('me.png', 900, 900));
  await page.getByLabel('Measure in').selectOption('Pixels');
  await page.locator('#setting-width').fill('240');
  await page.locator('#setting-height').fill('320');
  await page.getByLabel('Minimum size').fill('30');
  await page.getByLabel('Maximum size').fill('40');
  await start(page, READY);
  await expect(page.getByText('240 × 320', { exact: false }).first()).toBeVisible();
  for (const label of ['Format', 'File size', 'Dimensions', 'Shape', 'DPI']) {
    await expect(row(page, label)).toContainText('Pass');
  }
  const file = await download(page, /^Download me/);
  expect(file).toMatchObject({ name: 'me-photo.jpg', kind: 'jpg' });
  expect(file.bytes.length).toBeGreaterThanOrEqual(30 * 1024);
  expect(file.bytes.length).toBeLessThanOrEqual(40_000);
  await expect(page.getByRole('complementary', { name: 'Suggested tool' })).toBeVisible();
});

test('cleans and fits a signature', async ({ page }) => {
  // The page draws it, so no real signature is needed.
  await page.goto('/');
  const data = await page.evaluate(() => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 800, height: 500 });
    const context = canvas.getContext('2d')!;
    const paper = context.createLinearGradient(0, 0, 800, 0);
    paper.addColorStop(0, '#efe8d8');
    paper.addColorStop(1, '#8d887c');
    context.fillStyle = paper;
    context.fillRect(0, 0, 800, 500);
    context.strokeStyle = '#1c2a6b';
    context.lineWidth = 7;
    context.beginPath();
    for (let x = 250; x < 550; x++) context.lineTo(x, 250 + 40 * Math.sin(x / 15));
    context.stroke();
    return canvas.toDataURL('image/png').split(',')[1]!;
  });
  await choose(page, '/formready/signature-resizer', {
    name: 'sign.png',
    mimeType: 'image/png',
    buffer: Buffer.from(data, 'base64'),
  });
  await page.locator('#setting-width').fill('300');
  await page.locator('#setting-height').fill('100');
  await page.getByLabel('Maximum size').fill('20');
  await start(page, READY);
  await expect(row(page, 'Dimensions')).toContainText('Pass');
  await expect(row(page, 'File size')).toContainText('Pass');

  const { bytes } = await download(page, /^Download sign/);
  const corners = await page.evaluate(
    async (values) => {
      const bitmap = await createImageBitmap(new Blob([new Uint8Array(values)]));
      const canvas = Object.assign(document.createElement('canvas'), { width: 300, height: 100 });
      const context = canvas.getContext('2d')!;
      context.drawImage(bitmap, 0, 0);
      const at = (x: number, y: number) => context.getImageData(x, y, 1, 1).data[0]!;
      return [at(2, 2), at(297, 2), at(2, 97), at(297, 97)];
    },
    [...bytes],
  );
  expect(Math.min(...corners)).toBeGreaterThan(245);
  expect(bytes.length).toBeLessThanOrEqual(20_000);
});

test('a preset fills in the limits for each document', async ({ page }) => {
  await page.goto('/formready/presets');
  await page.getByRole('link', { name: /Example Exam/ }).click();
  await expect(page.getByRole('note')).toHaveText('Not yet verified — check the official notice');
  // The previous page's tag can remain for a moment.
  await expect(page.locator('meta[name=robots]')).toHaveCount(1);
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/);
  await expect(
    page.getByText('Always confirm with the latest official notification'),
  ).toBeVisible();
  await expect(page.getByRole('link', { name: 'Report a problem' })).toBeVisible();

  await page.getByLabel('Signature').check();
  await expect(page.locator('[data-ready=true]')).toBeVisible();
  await page.getByLabel('Choose files').setInputFiles(pngFile('s.png', 500, 300));
  await expect(page.locator('#setting-width')).toHaveValue('444');
  await expect(page.getByLabel('Maximum size')).toHaveValue('33');

  await page.getByLabel('Photo', { exact: true }).check();
  await page.getByLabel('Choose files').setInputFiles(pngFile('p.png', 500, 700));
  await expect(page.locator('#setting-width')).toHaveValue('333');
  await start(page, READY);
  await expect(row(page, 'Dimensions')).toContainText('333 × 444 px');
  await expect(row(page, 'Dimensions')).toContainText('Pass');
  await expect(row(page, 'File size')).toContainText('Pass');
  await expect(row(page, 'Background')).toContainText('You check');
});

async function enterLimits(page: Page) {
  await page.locator('#setting-width').fill('300');
  await page.locator('#setting-height').fill('400');
  await page.getByLabel('Minimum size').fill('10');
  await page.getByLabel('Maximum size').fill('40');
}

test('the checker finds problems and fixes them in one click', async ({ page }) => {
  await choose(page, '/formready/checker', pngFile('photo.png', 640, 480));
  await enterLimits(page);
  await start(page, FAILS);
  for (const label of ['Format', 'File size', 'Dimensions', 'Shape']) {
    await expect(row(page, label)).toContainText('Fail');
  }
  await expect(page.getByRole('button', { name: /Download/ })).toHaveCount(0);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);

  await page.getByRole('button', { name: 'Fix it' }).click();
  await expect(page.getByRole('heading', { name: READY })).toBeVisible({ timeout: 25_000 });
  await expect(row(page, 'Dimensions')).toContainText('Pass');
  const fixed = await download(page, /^Download photo/);
  expect(fixed.kind).toBe('jpg');

  // The fixed file passes the same check.
  await choose(page, '/formready/checker', {
    name: fixed.name,
    mimeType: 'image/jpeg',
    buffer: fixed.bytes,
  });
  await enterLimits(page);
  await start(page, PASSES);
});

test('the checker turns an image into a PDF when the form wants one', async ({ page }) => {
  await choose(page, '/formready/checker', pngFile('degree.png', 700, 900));
  await page.getByLabel('This file is a').selectOption('PDF document');
  await page.getByLabel('Maximum size').fill('200');
  await start(page, FAILS);
  await page.getByRole('button', { name: 'Fix it' }).click();
  await expect(page.getByRole('heading', { name: READY })).toBeVisible({ timeout: 25_000 });
  const file = await download(page, 'Download degree.pdf');
  expect(file.kind).toBe('pdf');
  expect(file.bytes.length).toBeLessThanOrEqual(200_000);

  await choose(page, '/formready/checker', {
    name: 'degree.pdf',
    mimeType: 'application/pdf',
    buffer: file.bytes,
  });
  await page.getByLabel('This file is a').selectOption('PDF document');
  await page.getByLabel('Maximum size').fill('200');
  await start(page, PASSES);

  await choose(page, '/formready/pdf-size-reducer', {
    name: 'degree.pdf',
    mimeType: 'application/pdf',
    buffer: file.bytes,
  });
  await page.getByLabel('The form accepts up to').selectOption('100 KB');
  await start(page, READY);
  await expect(row(page, 'File size')).toContainText('Pass');
});

test('puts a batch between a minimum and a maximum', async ({ page }) => {
  await choose(page, '/formready/exact-kb-compressor', [
    pngFile('big.png', 900, 700),
    pngFile('tiny.png', 30, 30),
  ]);
  await start(page, 'All 2 files are ready');
  await expect(page.getByText('Yes, between 20 and 50 KB')).toHaveCount(2);
  await expect(page.getByText('blank data was added')).toBeVisible();
});

test('explains impossible settings beside the field', async ({ page }) => {
  await choose(page, '/formready/exact-kb-compressor', pngFile('a.png', 90, 90));
  await page.getByLabel('Minimum size').fill('60');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByText('The minimum must be below the maximum.')).toBeVisible();
  await expect(page.getByLabel('Minimum size')).toBeFocused();
});

test('puts a name and date below a photo without changing the asked size', async ({ page }) => {
  await choose(page, '/formready/photo-with-name-and-date', pngFile('me.png', 900, 900));
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByText('Enter a name.')).toBeVisible();
  await page.getByLabel('Name', { exact: true }).fill('Example Person');
  await page.getByLabel('Date (optional)').fill('01-01-2026');
  await page.getByLabel('Measure in').selectOption('Pixels');
  await page.locator('#setting-width').fill('300');
  await page.locator('#setting-height').fill('400');
  await page.getByLabel('Maximum size').fill('50');
  await start(page, READY);
  for (const label of ['File size', 'Dimensions']) {
    await expect(row(page, label)).toContainText('Pass');
  }
  const { name, bytes } = await download(page, /^Download me/);
  expect(name).toBe('me-named.jpg');

  // The bottom 17% is a white strip with black writing in both of its lines.
  const lines = await page.evaluate(
    async (values) => {
      const bitmap = await createImageBitmap(new Blob([new Uint8Array(values)]));
      const canvas = Object.assign(document.createElement('canvas'), { width: 300, height: 400 });
      const context = canvas.getContext('2d')!;
      context.drawImage(bitmap, 0, 0);
      return [334, 368].map((top) => {
        const { data } = context.getImageData(0, top, 300, 30);
        const reds = [...data].filter((_, i) => i % 4 === 0);
        return {
          dark: reds.filter((red) => red < 80).length / reds.length,
          light: reds.filter((red) => red > 200).length / reds.length,
        };
      });
    },
    [...bytes],
  );
  for (const { dark, light } of lines) {
    expect(dark).toBeGreaterThan(0.03);
    expect(light).toBeGreaterThan(0.5);
  }
});
