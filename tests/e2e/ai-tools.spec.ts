import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { READY, choose, download, start } from './helpers';

/** A drawing, never a real person. */
const FACE = {
  name: 'face.jpg',
  mimeType: 'image/jpeg',
  // The WebKit test build hangs when it is given a .jpg by its path.
  buffer: readFileSync('tests/fixtures/face.jpg'),
};
const SLOW = 60_000;

/** Reads pixels at points given as shares of the width and height. */
function pixelsOf(page: Page, bytes: Buffer, points: [number, number][]) {
  return page.evaluate(
    async ([data, places]) => {
      const bitmap = await createImageBitmap(new Blob([Uint8Array.from(data)]));
      const canvas = document.createElement('canvas');
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const context = canvas.getContext('2d')!;
      context.drawImage(bitmap, 0, 0);
      const read = ([x, y]: [number, number]) => [
        ...context.getImageData(Math.floor(x * bitmap.width), Math.floor(y * bitmap.height), 1, 1)
          .data,
      ];
      return { width: bitmap.width, height: bitmap.height, pixels: places.map(read) };
    },
    [[...bytes], points] as const,
  );
}

test.beforeEach(() => test.setTimeout(90_000));

test('removes a background and keeps the engine for next time', async ({ page, browserName }) => {
  const errors: string[] = [];
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  const requests: string[] = [];
  page.on('request', (request) => requests.push(`${request.method()} ${request.url()}`));
  await choose(page, '/image/remove-background', FACE);
  expect(requests.filter((request) => /onnx/.test(request))).toEqual([]);
  await start(page, READY, SLOW);
  const file = await download(page, 'Download face-cutout.png');
  const { width, height, pixels } = await pixelsOf(page, file.bytes, [
    [0.05, 0.05],
    [0.5, 0.5],
    [0.5, 0.95],
  ]);
  expect([width, height]).toEqual([900, 1100]);
  expect(pixels.map((pixel) => pixel[3])).toEqual([0, 255, 255]);
  const local = /^(GET|HEAD) (blob:)?http:\/\/127\.0\.0\.1:/;
  expect(requests.filter((request) => !local.test(request))).toEqual([]);

  requests.length = 0;
  await choose(page, '/image/remove-background', FACE);
  await page.getByLabel('New background').selectOption('White (JPG)');
  await start(page, READY, SLOW);
  const white = await download(page, 'Download face-background.jpg');
  expect((await pixelsOf(page, white.bytes, [[0.05, 0.05]])).pixels[0]).toEqual([
    255, 255, 255, 255,
  ]);
  // The WebKit test build forgets its cache when the page changes.
  if (browserName !== 'webkit') {
    expect(requests.filter((request) => /vendor.*\.(onnx|wasm)$/.test(request))).toEqual([]);
  }
  expect(errors).toEqual([]);
});

test('makes a passport photo and a print sheet at the exact size', async ({ page }) => {
  await choose(page, '/formready/passport-photo-maker', FACE);
  await page.getByLabel('Print sheet').selectOption('8 photos on a page');
  await page.getByLabel('Maximum size').fill('50');
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
  await start(page, 'Your 2 files are ready', SLOW);
  await expect(page.getByText('Yes, under 50 KB')).toBeVisible();

  const photo = await download(page, 'Download face-photo.jpg');
  expect(photo.bytes.length).toBeLessThanOrEqual(50_000);
  const { width, height, pixels } = await pixelsOf(page, photo.bytes, [
    [0.03, 0.03],
    [0.5, 0.55],
    [0.5, 0.09],
    [0.5, 0.16],
  ]);
  // 3.5 × 4.5 cm at 300 DPI.
  expect([width, height]).toEqual([413, 531]);
  expect(Math.min(...pixels[0]!)).toBeGreaterThan(250);
  expect(pixels[1]![0]).toBeGreaterThan(150);
  // The crown sits 12% of the way down: white above it, dark hair below.
  expect(Math.min(...pixels[2]!)).toBeGreaterThan(240);
  expect(pixels[3]![0]).toBeLessThan(80);

  const sheet = await download(page, 'Download face-sheet.jpg');
  const page4x6 = await pixelsOf(page, sheet.bytes, [[0.5, 0.5]]);
  expect([page4x6.width, page4x6.height]).toEqual([1800, 1200]);
});

test('says when there is no face or nothing to cut out', async ({ page }) => {
  const plain = await page.evaluate(async () => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 400;
    const context = canvas.getContext('2d')!;
    context.fillStyle = '#88aacc';
    context.fillRect(0, 0, 400, 400);
    const blob = await new Promise<Blob>((done) => canvas.toBlob((b) => done(b!), 'image/png'));
    return [...new Uint8Array(await blob.arrayBuffer())];
  });
  const file = { name: 'plain.png', mimeType: 'image/png', buffer: Buffer.from(plain) };
  await choose(page, '/formready/passport-photo-maker', file);
  await start(page, 'This file couldn’t be processed', SLOW);
  await expect(page.getByText('No face was found')).toBeVisible();
  await choose(page, '/formready/background-changer', file);
  await start(page, 'This file couldn’t be processed', SLOW);
  await expect(page.getByText('Nothing stood out from the background')).toBeVisible();
});

test('whitens a background within a KB range', async ({ page }) => {
  await choose(page, '/formready/background-changer', FACE);
  await page.getByLabel('Minimum size').fill('20');
  await page.getByLabel('Maximum size').fill('40');
  await start(page, READY, SLOW);
  await expect(page.getByText('Yes, between 20 and 40 KB')).toBeVisible();
  const { bytes } = await download(page, 'Download face-background.jpg');
  expect(bytes.length).toBeLessThanOrEqual(40_000);
  expect(bytes.length).toBeGreaterThanOrEqual(20_480);
});

test('enlarges a small picture and refuses one that is too large', async ({ page }) => {
  const draw = (side: number) =>
    page.evaluate(async (size) => {
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size / 2;
      const context = canvas.getContext('2d')!;
      context.fillStyle = '#fff';
      context.fillRect(0, 0, size, size);
      context.fillStyle = '#c00';
      context.fillRect(0, 0, size / 2, size);
      const blob = await new Promise<Blob>((done) => canvas.toBlob((b) => done(b!), 'image/png'));
      return [...new Uint8Array(await blob.arrayBuffer())];
    }, side);
  const file = async (side: number) => ({
    name: 'logo.png',
    mimeType: 'image/png',
    buffer: Buffer.from(await draw(side)),
  });
  await choose(page, '/image/enhance', await file(160));
  await page.getByLabel('Enlarge').selectOption('4× (four times as wide and tall)');
  await start(page, READY, SLOW);
  await expect(page.getByText('160 × 80 to 640 × 320')).toBeVisible();
  const { bytes } = await download(page, 'Download logo-4x.png');
  const { width, pixels } = await pixelsOf(page, bytes, [
    [0.48, 0.5],
    [0.52, 0.5],
  ]);
  expect(width).toBe(640);
  expect(pixels[0]![0]).toBeGreaterThan(170);
  expect(pixels[0]![1]).toBeLessThan(40);
  expect(Math.min(...pixels[1]!)).toBeGreaterThan(235);

  await choose(page, '/image/enhance', await file(8000));
  await start(page, 'This file couldn’t be processed', SLOW);
  await expect(page.getByText('already too large for your device to enlarge')).toBeVisible();
});
