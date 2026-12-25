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

/** On a narrow screen, everything in the header is behind one button. */
async function openPhoneMenu(page: Page) {
  const button = page.getByRole('button', { name: 'Menu', exact: true });
  if (await button.isVisible()) await button.click();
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
  await openPhoneMenu(page);
  const toggle = page.getByRole('navigation', { name: 'Switch section' });
  await toggle.getByRole('link', { name: 'FormReady' }).click();
  await expect(page).toHaveURL(/\/formready$/);
  await page.goto('/');
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('link', { name: /Continue to FormReady/ })).toBeVisible();
});

test('the theme choice survives a reload', async ({ page }) => {
  await page.goto('/');
  await openPhoneMenu(page);
  await page.getByRole('button', { name: /theme/ }).click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/dark/);
});

test('the header leads straight to any tool, and stays in reach', async ({ page }) => {
  await page.goto('/guides');
  await page.evaluate(() => scrollTo(0, 600));
  const narrow = await page.getByRole('button', { name: 'Menu', exact: true }).isVisible();
  await openPhoneMenu(page);
  const menu = page.getByRole('navigation', { name: 'Tools' });
  await expect(menu.getByRole('link', { name: 'PDF Splitter' })).toBeHidden();
  if (narrow) await menu.getByText('PDF', { exact: true }).click();
  else await menu.getByRole('button', { name: 'PDF' }).click();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
  await menu.getByRole('link', { name: 'PDF Splitter' }).click();
  await expect(page).toHaveURL(/\/pdf\/split$/);
  await expect(page.locator(':popover-open')).toHaveCount(0);

  await openPhoneMenu(page);
  await page.keyboard.press('Escape');
  await expect(page.locator(':popover-open')).toHaveCount(0);
});

test('a page that breaks says so inside the normal header and footer', async ({ page }) => {
  await page.goto('/tools');
  const search = page.getByRole('searchbox');
  await search.fill('pdf');
  await expect(page.getByRole('search').getByRole('link').first()).toBeVisible();
  await page.evaluate(() => {
    String.prototype.trim = () => {
      throw new Error('Broken on purpose');
    };
  });
  await search.press('x');
  await expect(page.getByRole('heading', { name: 'Sorry, something broke' })).toBeVisible();
  await expect(page.getByText(/© 20\d\d FileFix Studio/)).toBeVisible();
  await page.getByRole('button', { name: 'Reload the page' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('file tools');
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('explains why the tools can’t start, and still shows the way around', async ({ page }) => {
    await page.goto('/image/compress');
    await expect(page.getByText(/they need JavaScript/)).toBeVisible();
    await expect(page.getByRole('link', { name: 'All image tools' }).last()).toBeVisible();
  });
});

test('has everything a browser or a shared link asks for', async ({ page, request }) => {
  await page.goto('/pdf/merge');
  const manifest = await page.locator('link[rel=manifest]').getAttribute('href');
  const { icons } = (await (await request.get(manifest!)).json()) as { icons: { src: string }[] };
  const share = await page.locator('meta[property="og:image"]').getAttribute('content');
  expect(share).toMatch(/\/og\/pdf\.png$/);
  for (const path of ['/favicon.ico', new URL(share!).pathname, ...icons.map(({ src }) => src)]) {
    expect((await request.get(path)).status(), path).toBe(200);
  }
  await expect(page.locator('meta[name=theme-color]')).toHaveCount(2);
});

test('shows no note to ourselves on the live site', async ({ request }) => {
  for (const path of ['/', '/about', '/privacy', '/cookies', '/terms', '/optimize/whatsapp']) {
    const html = await (await request.get(path)).text();
    expect(html, path).not.toMatch(/Draft:|coming soon|awaiting review|Not yet checked/i);
    expect(html, path).not.toContain('href="/contact"');
  }
});

test('unknown addresses return the 404 page', async ({ page }) => {
  const response = await page.goto('/no/such/page');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('don’t have that page');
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
