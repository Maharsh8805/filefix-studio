import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const PAGES = [
  '/',
  '/formready',
  '/tools',
  '/guides',
  '/guides/heic-to-jpg-on-windows',
  '/about',
  '/about/open-source',
  '/contact',
  '/privacy',
  '/terms',
  '/cookies',
  '/image',
  '/image/compress',
  '/image/compress-to-20kb',
  '/pdf',
  '/pdf/compress',
  '/pdf/merge',
  '/video',
  '/video/compress',
  '/audio/trim',
  '/optimize',
  '/hi/formready',
  '/hi/formready/photo-size-adjuster',
  '/optimize/instagram',
  '/image/remove-background',
  '/formready/passport-photo-maker',
  '/formready/document-scanner',
  '/pdf/organize',
  '/formready/photo-size-adjuster',
  '/formready/photo-with-name-and-date',
  '/formready/checker',
  '/formready/presets',
  '/formready/presets/example-job-form',
];

/** Collects console errors, including Content-Security-Policy violations. */
function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

for (const path of PAGES) {
  test(`${path} loads cleanly, is accessible and fits 320 px`, async ({ page }) => {
    const errors = watchErrors(page);
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('link[rel=canonical]')).toHaveCount(1);

    for (const theme of ['light', 'dark']) {
      await page.evaluate(
        (dark) => document.documentElement.classList.toggle('dark', dark),
        theme === 'dark',
      );
      // Colours fade on theme change; wait so contrast is measured on the final ones.
      await page.evaluate(() =>
        Promise.all(document.getAnimations().map((animation) => animation.finished)),
      );
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations, theme).toEqual([]);
    }

    await page.setViewportSize({ width: 320, height: 640 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}

test('the static HTML has the right mode before any JavaScript runs', async ({ request }) => {
  const mode = async (path: string) =>
    (await (await request.get(path)).text()).match(/data-mode="(\w+)"/)?.[1];
  expect(await mode('/')).toBe('filefix');
  expect(await mode('/privacy')).toBe('filefix');
  expect(await mode('/formready')).toBe('formready');
});

test('switching mode offers a way back without redirecting', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('link', { name: /Continue to FormReady/ })).toHaveCount(0);
  const toggle = page.getByRole('navigation', { name: 'Switch section' });
  await toggle.getByRole('link', { name: 'FormReady' }).click();
  await expect(page).toHaveURL(/\/formready$/);
  await page.goto('/');
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('link', { name: /Continue to FormReady/ })).toBeVisible();
});

test('the theme choice survives a reload', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /theme/ }).click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/dark/);
});

test('unknown addresses return the 404 page', async ({ page }) => {
  const response = await page.goto('/no/such/page');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found');
});

test('sitemap and robots list only finished pages', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap).toContain('<loc>https://filefix.studio/formready</loc>');
  expect(sitemap).toContain('<loc>https://filefix.studio/image/compress-to-50kb</loc>');
  expect(sitemap).toContain('<loc>https://filefix.studio/formready/checker</loc>');
  expect(sitemap).not.toContain('/formready/presets');
  expect(sitemap).not.toContain('/optimize');
  expect(sitemap).toContain('<loc>https://filefix.studio/video/compress-to-25mb</loc>');
  expect(sitemap).toContain('<loc>https://filefix.studio/guides/make-pdf-under-200kb</loc>');
  expect(sitemap).not.toContain('/privacy');
  expect(await (await request.get('/robots.txt')).text()).toContain('/sitemap.xml');
});
