import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { READY, choose, download, start } from './helpers';

/** A made-up page, photographed at an angle with a shadow across it. */
const PAGE = {
  name: 'page.jpg',
  mimeType: 'image/jpeg',
  buffer: readFileSync('tests/fixtures/page.jpg'),
};

test('finds a page, straightens and cleans it', async ({ page }) => {
  await choose(page, '/formready/document-scanner', PAGE);
  await expect(page.getByText('Page found.')).toBeVisible({ timeout: 15_000 });
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
  await page.getByLabel('Save as').selectOption('JPG');
  await start(page, READY);
  const { bytes } = await download(page, 'Download page-scan.jpg');
  const result = await page.evaluate(
    async (data) => {
      const bitmap = await createImageBitmap(new Blob([Uint8Array.from(data)]));
      const canvas = document.createElement('canvas');
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const context = canvas.getContext('2d')!;
      context.drawImage(bitmap, 0, 0);
      const { data: pixels } = context.getImageData(0, 0, bitmap.width, bitmap.height);
      const edge = (x: number, y: number) =>
        pixels[(Math.floor(y * bitmap.height) * bitmap.width + Math.floor(x * bitmap.width)) * 4]!;
      let dark = 0;
      for (let i = 0; i < pixels.length; i += 4) if (pixels[i]! < 90) dark++;
      return {
        ratio: bitmap.height / bitmap.width,
        dark: dark / (pixels.length / 4),
        corners: [edge(0.03, 0.02), edge(0.97, 0.02), edge(0.97, 0.98), edge(0.03, 0.98)],
      };
    },
    [...bytes],
  );
  // The table is gone and the shadow is lifted, but the writing is still there.
  expect(Math.min(...result.corners)).toBeGreaterThan(245);
  expect(result.dark).toBeGreaterThan(0.005);
  expect(result.dark).toBeLessThan(0.15);
  expect(result.ratio).toBeGreaterThan(1.2);
  expect(result.ratio).toBeLessThan(1.6);
});

test('corners move with the mouse and the keyboard, and the PDF fits a limit', async ({ page }) => {
  await choose(page, '/formready/document-scanner', PAGE);
  await expect(page.getByText('Page found.')).toBeVisible({ timeout: 15_000 });
  const corner = page.getByRole('button', { name: /^Top left corner/ });
  const place = async () => (await corner.boundingBox())!;
  const first = await place();
  await corner.focus();
  await page.keyboard.press('Shift+ArrowRight');
  await expect.poll(async () => (await place()).x).toBeGreaterThan(first.x + 3);

  await corner.scrollIntoViewIfNeeded();
  const second = await place();
  await page.mouse.move(second.x + 16, second.y + 16);
  await page.mouse.down();
  await page.mouse.move(second.x + 46, second.y + 36, { steps: 4 });
  await page.mouse.up();
  await expect.poll(async () => (await place()).x).toBeGreaterThan(second.x + 25);

  await page.getByRole('button', { name: 'Find the page again' }).click();
  await expect.poll(async () => Math.abs((await place()).x - first.x)).toBeLessThan(2);

  await page.getByLabel('Page shape').selectOption('A4');
  await page.getByLabel('Maximum size').fill('150');
  await start(page, READY);
  await expect(page.getByText('Yes, under 150 KB')).toBeVisible();
  const file = await download(page, 'Download page-scan.pdf');
  expect(file.kind).toBe('pdf');
  expect(file.bytes.length).toBeLessThanOrEqual(150_000);
});
