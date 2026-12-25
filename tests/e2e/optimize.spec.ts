import { expect, test, type Page } from '@playwright/test';
import { pngFile } from '../fixtures/images';
import { READY, choose, download, start, type Upload } from './helpers';

const CLIP = 'tests/fixtures/clip.mp4';

async function give(page: Page, files: Upload) {
  await page.goto('/optimize');
  await expect(page.locator('[data-ready=true]')).toBeVisible();
  await page.getByLabel('Choose files').setInputFiles(files as string);
  await expect(page.getByRole('heading', { name: 'Where is it going?' })).toBeVisible();
}

test('takes a picture from the hub to an Instagram story and says what it did', async ({
  page,
}) => {
  await give(page, pngFile('beach.png', 1600, 1200));
  await page.getByRole('button', { name: 'Instagram' }).click();
  await expect(page).toHaveURL(/\/optimize\/instagram$/);
  await page.getByLabel('What is it for?').selectOption({ label: 'Story' });
  await start(page, READY);
  await expect(
    page.getByText(
      /^Trimmed the edges to fit the shape, resized to 1080 × 1920, converted to JPG, compressed to [\d.]+ KB\.$/,
    ),
  ).toBeVisible();
  const file = await download(page, /^Download/);
  expect(file.name).toBe('beach-optimized.jpg');
  expect(file.kind).toBe('jpg');
  expect(file.bytes.length).toBeLessThanOrEqual(1_000_000);
});

test('handles a mixed batch, and refuses a kind the place doesn’t take', async ({ page }) => {
  const pictures = [pngFile('one.png', 300, 200), pngFile('two.png', 2400, 300)];
  const pdf = { name: 'notes.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4') };
  await choose(page, '/optimize/website', [...pictures, pdf]);
  await start(page, '2 of 3 files are ready');
  await expect(page.getByText('This tool can’t open that type of file')).toBeVisible();
  // The small picture keeps its size, and the large one is fitted.
  await expect(page.getByText(/300 × 200/).first()).toBeVisible();
  await expect(page.getByText(/Resized to 1200 × 150, converted to WEBP/)).toBeVisible();
});

test('leaves a video alone when it already fits', async ({ page }) => {
  await choose(page, '/optimize/whatsapp', CLIP);
  await start(page, READY);
  await expect(page.getByText('Nothing needed changing.')).toBeVisible();
});

test('converts a small video that is in the wrong format', async ({ page }) => {
  await choose(page, '/optimize/email', 'tests/fixtures/silent.webm');
  await start(page, READY);
  // Chrome without licensed codecs can only make WEBM, and must then say so.
  const file = await download(page, /^Download/);
  if (file.name.endsWith('.mp4')) {
    expect(file.bytes.subarray(4, 8).toString()).toBe('ftyp');
    await expect(page.getByText(/converted to MP4/)).toBeVisible();
  } else {
    await expect(page.getByText(/can’t make MP4 videos/)).toBeVisible();
  }
});

test('hands a file for a form to the preset picker, and keeps it between documents', async ({
  page,
}) => {
  await give(page, pngFile('me.png', 600, 800));
  await page.getByRole('button', { name: 'Government form' }).click();
  await expect(page).toHaveURL(/\/formready\/presets$/);
  await page.getByRole('link', { name: /Example Job Form/ }).click();
  await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();
  await page.getByText('Thumb impression', { exact: true }).last().click();
  await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();
  await expect(page.getByText('me.png')).toBeVisible();
});
