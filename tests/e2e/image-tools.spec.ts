import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { pngFile } from '../fixtures/images';
import { READY, choose, download, start } from './helpers';

test('compresses a photo to under 50 KB without sending it anywhere', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  const requests: string[] = [];
  page.on('request', (request) => requests.push(`${request.method()} ${request.url()}`));

  await choose(page, '/image/compress-to-50kb', pngFile('beach.png', 1200, 900));
  await expect(page.getByLabel('Maximum size')).toHaveValue('50');
  await start(page, READY);
  await expect(page.getByText('Yes, under 50 KB')).toBeVisible();

  const file = await download(page, /^Download beach/);
  expect(file.name).toBe('beach-compressed.jpg');
  expect(file.kind).toBe('jpg');
  expect(file.bytes.length).toBeLessThanOrEqual(50_000);
  expect(file.bytes.length).toBeGreaterThan(35_000);

  // Next.js checks its own links with HEAD requests. Neither method can carry a file.
  const local = /^(GET|HEAD) (blob:)?http:\/\/127\.0\.0\.1:/;
  expect(requests.filter((request) => !local.test(request))).toEqual([]);
  expect(errors).toEqual([]);
});

test('converts HEIC to JPG', async ({ page }) => {
  await choose(page, '/image/convert', 'tests/fixtures/gradient.heic');
  await start(page, READY);
  await expect(page.getByText('320 × 240')).toBeVisible();
  const file = await download(page, /^Download gradient/);
  expect(file).toMatchObject({ name: 'gradient.jpg', kind: 'jpg' });
});

for (const [format, kind] of [
  ['WEBP', 'webp'],
  ['AVIF (slower)', 'avif'],
  ['PNG', 'png'],
] as const) {
  test(`converts to ${kind}`, async ({ page }) => {
    await choose(page, '/image/convert', pngFile('a.png', 200, 150));
    await page.getByLabel('Convert to').selectOption(format);
    await start(page, READY);
    expect((await download(page, /^Download a\./)).kind).toBe(kind);
  });
}

test('finishes a batch that contains bad files, then zips the good ones', async ({ page }) => {
  const png = pngFile('same.png', 120, 90);
  await choose(page, '/image/bulk-convert', [
    png,
    { ...png, buffer: Buffer.from('not an image'), name: 'text.png' },
    { ...png, buffer: Buffer.alloc(0), name: 'empty.png' },
    { ...png, buffer: png.buffer.subarray(0, 60), name: 'broken.png' },
    png,
  ]);
  await start(page, '2 of 5 files are ready');
  await expect(page.getByText('can’t open that type of file')).toBeVisible();
  await expect(page.getByText('This file is empty')).toBeVisible();
  await expect(page.getByText('damaged or incomplete')).toBeVisible();

  const zip = await download(page, 'Download all (ZIP)');
  expect(zip.name).toBe('filefix-studio.zip');
  const text = zip.bytes.toString('latin1');
  expect(text.startsWith('PK')).toBe(true);
  expect(text).toContain('same.jpg');
  expect(text).toContain('same (2).jpg');
});

test('resizes to exact pixels and explains missing sizes', async ({ page }) => {
  await choose(page, '/image/resize', pngFile('a.png', 400, 300));
  await page.getByLabel('Width').fill('');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.locator('#setting-width-error')).toBeVisible();

  await page.getByLabel('Width').fill('200');
  await page.getByLabel('Height').fill('230');
  await page.getByLabel('Keep proportions').uncheck();
  await start(page, READY);
  await expect(page.getByText('200 × 230')).toBeVisible();
});

test('crops by dragging and by typing', async ({ page }) => {
  await choose(page, '/image/crop', pngFile('a.png', 400, 300));
  const width = page.getByLabel('Width (px)');
  await expect(width).toHaveValue('400');

  const corner = page.locator('[data-corner=se]');
  await corner.scrollIntoViewIfNeeded();
  const box = (await corner.boundingBox())!;
  await page.mouse.move(box.x + 12, box.y + 12);
  await page.mouse.down();
  await page.mouse.move(box.x - 60, box.y - 40, { steps: 4 });
  await page.mouse.up();
  expect(Number(await width.inputValue())).toBeLessThan(390);

  await page.getByRole('button', { name: 'Rotate right' }).click();
  await expect(width).toHaveValue('300');
  await page.getByLabel('Shape').selectOption('Square 1:1');
  await width.fill('120');
  await width.press('Enter');
  await expect(page.getByLabel('Height (px)')).toHaveValue('120');
  await start(page, READY);
  await expect(page.getByText('120 × 120')).toBeVisible();
});

test('can be cancelled and started again', async ({ page }) => {
  await choose(page, '/image/convert', pngFile('a.png', 2400, 1800));
  await page.getByLabel('Convert to').selectOption('AVIF (slower)');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();
  await page.getByLabel('Convert to').selectOption('JPG');
  await start(page, READY);
});

test('every step is accessible and fits 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const check = async () => {
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations).toEqual([]);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  };
  await page.goto('/image/crop');
  await check();
  await choose(page, '/image/crop', pngFile('a-very-long-file-name-from-a-phone.png', 400, 300));
  await expect(page.getByLabel('Width (px)')).toBeVisible();
  await check();
  await start(page, READY);
  await check();
});

test('joins a photo and a signature under a size limit, in the order chosen', async ({ page }) => {
  await choose(page, '/image/join-photo-and-signature', [
    pngFile('signature.png', 800, 200),
    pngFile('photo.png', 400, 500),
  ]);
  await expect(page.getByLabel('Arrange')).toHaveValue('column');
  await page.getByRole('button', { name: 'Move photo.png up' }).click();
  await page.getByLabel('Space between').selectOption('None');
  await page.getByLabel('Maximum size').fill('60');
  await start(page, READY);
  await expect(page.getByText('Yes, under 60 KB')).toBeVisible();
  const { name, bytes, kind } = await download(page, /^Download joined/);
  expect([name, kind]).toEqual(['joined.jpg', 'jpg']);
  expect(bytes.length).toBeLessThanOrEqual(60_000);
  const shape = await page.evaluate(
    async (values) => {
      const { width, height } = await createImageBitmap(new Blob([new Uint8Array(values)]));
      return width / height;
    },
    [...bytes],
  );
  expect(shape).toBeCloseTo(800 / 1200, 1);
});
