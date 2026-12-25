import { expect, test, type Page } from '@playwright/test';
import { pngFile } from '../fixtures/images';
import { READY, choose, start } from './helpers';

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
  await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();
  await start(page, READY);
});

test('goes by contents, and offers FormReady tools too', async ({ page }) => {
  await give(page, [{ ...PNG, name: 'wrong.pdf', mimeType: 'application/pdf' }]);
  await expect(page.getByRole('heading', { name: 'This is an image' })).toBeVisible();
  await page.getByRole('button', { name: 'Signature Resizer' }).click();
  await expect(page).toHaveURL(/\/formready\/signature-resizer$/);
  await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();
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

test('finds a tool by what it does', async ({ page }) => {
  await page.goto('/');
  const search = page.getByRole('searchbox', { name: 'What do you need to do?' });
  await search.fill('photo 50kb');
  await expect(page.getByRole('search').getByRole('link').first()).toHaveAttribute(
    'href',
    '/image/compress-to-50kb',
  );
  await search.fill('xyzzy');
  await expect(page.getByText('Nothing matches that')).toBeVisible();
  await search.fill('whatsapp');
  await expect(
    page
      .getByRole('search')
      .getByRole('link', { name: /WhatsApp/ })
      .first(),
  ).toBeVisible();
  await search.fill('join pdfs');
  await search.press('Enter');
  await expect(page).toHaveURL(/\/pdf\/merge$/);
});

test('carries a finished file on to the next tool', async ({ page }) => {
  await choose(page, '/image/compress', pngFile('big.png', 400, 300));
  await start(page, READY);
  await page.getByRole('button', { name: 'Image Resizer' }).click();
  await expect(page).toHaveURL(/\/image\/resize$/);
  await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();
  await start(page, READY);
});

test('keeps working without internet, as the home page says', async ({ page, context }) => {
  await choose(page, '/image/compress', pngFile('one.png', 400, 300));
  await start(page, READY);
  await context.setOffline(true);
  await page.getByRole('button', { name: /Process (other|another)/ }).click();
  await page.getByLabel('Choose files').setInputFiles(pngFile('two.png', 500, 300));
  await start(page, READY);
  await context.setOffline(false);
});
