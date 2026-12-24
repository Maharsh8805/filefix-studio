import { expect, test, type Page } from '@playwright/test';
import { READY, start } from './helpers';

const CLIP = 'tests/fixtures/clip.mp4';
const PNG = {
  name: 'dot.png',
  mimeType: 'image/png',
  buffer: Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    'base64',
  ),
};

async function give(page: Page, files: string | (typeof PNG)[]) {
  await page.goto('/');
  await expect(page.locator('[data-ready=true]')).toBeVisible();
  await page.getByLabel('Choose files').setInputFiles(files);
}

test('offers tools for a dropped file and carries it to the chosen one', async ({ page }) => {
  await give(page, CLIP);
  await expect(page.getByRole('heading', { name: 'This is a video' })).toBeFocused();
  await expect(page.getByRole('button', { name: 'Image Compressor' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Video Trimmer' }).click();
  await expect(page).toHaveURL(/\/video\/trim$/);
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
  await start(page, READY);
});

test('goes by contents, and offers FormReady tools too', async ({ page }) => {
  await give(page, [{ ...PNG, name: 'wrong.pdf', mimeType: 'application/pdf' }]);
  await expect(page.getByRole('heading', { name: 'This is an image' })).toBeVisible();
  await page.getByRole('button', { name: 'Signature Resizer' }).click();
  await expect(page).toHaveURL(/\/formready\/signature-resizer$/);
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
});

test('offers only batch tools for several files', async ({ page }) => {
  await give(page, [PNG, { ...PNG, name: 'two.png' }]);
  await expect(page.getByRole('heading', { name: 'You chose 2 images' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Image Cropper' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Image Converter', exact: true }).click();
  await expect(page.getByText('two.png')).toBeVisible();
});

test('explains files it can’t use', async ({ page }) => {
  await give(page, [{ ...PNG, buffer: Buffer.from('plain text') }]);
  await expect(page.getByText('We can’t open this kind of file')).toBeVisible();
  await page
    .getByLabel('Choose files')
    .setInputFiles([PNG, { ...PNG, name: 'b.pdf', buffer: Buffer.from('%PDF-1.7') }]);
  await expect(page.getByText('These are different kinds of file')).toBeVisible();
});
