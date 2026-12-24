import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { READY, choose, download, start } from './helpers';

const CLIP = 'tests/fixtures/clip.mp4';
type Call = [command: string, ...rest: unknown[]];

/** Nothing reaches a real service: every outside request is recorded and answered here. */
async function open(page: Page, path: string, country = 'IN', adScript = '') {
  const outside: string[] = [];
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route(
    (url) => url.hostname !== '127.0.0.1',
    (route) => {
      const { hostname, pathname } = new URL(route.request().url());
      outside.push(hostname + pathname);
      return route.fulfill({
        contentType: 'text/javascript',
        headers: { 'Access-Control-Allow-Origin': '*' },
        body: pathname.endsWith('adsbygoogle.js') ? adScript : '',
      });
    },
  );
  await page.route('**/cdn-cgi/trace', (route) =>
    route.fulfill({ body: `ip=192.0.2.1\nloc=${country}\n` }),
  );
  await page.goto(path);
  return { outside, errors };
}

const googleCalls = (page: Page) =>
  page.evaluate(() =>
    ((window as unknown as { dataLayer?: IArguments[] }).dataLayer ?? []).map((call) => [...call]),
  ) as Promise<Call[]>;
const events = async (page: Page) =>
  (await googleCalls(page)).filter(([command]) => command === 'event').map(([, name]) => name);

const banner = (page: Page) => page.getByRole('region', { name: 'Cookie choices' });
const press = (page: Page, name: string) => banner(page).getByRole('button', { name }).click();

const ADS = 'pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';
const ANALYTICS = 'www.googletagmanager.com/gtag/js';
const CLOUDFLARE = 'static.cloudflareinsights.com/beacon.min.js';

test('loads nothing before an answer, and nothing after a no', async ({ page }) => {
  const { outside, errors } = await open(page, '/image/compress');
  await expect(banner(page)).toBeVisible();
  for (const width of [1280, 320]) {
    await page.setViewportSize({ width, height: 700 });
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  }
  expect((await googleCalls(page))[0]).toEqual([
    'consent',
    'default',
    expect.objectContaining({
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'denied',
    }),
  ]);
  await expect(page.locator('[data-ad=content]')).toBeVisible();
  await press(page, 'Reject');
  await expect(banner(page)).toHaveCount(0);
  await expect(page.locator('[data-ad=content]')).toBeHidden();

  await page.reload();
  await expect(page.locator('[data-ready=true]')).toBeVisible();
  await expect(page.locator('[data-ad=content]')).toBeHidden();
  await expect(banner(page)).toHaveCount(0);
  expect(outside).toEqual([]);
  expect(errors).toEqual([]);
});

test('after a yes, sends events without file names', async ({ page }) => {
  const { outside, errors } = await open(page, '/video/trim');
  await press(page, 'Accept');
  await expect.poll(() => outside).toEqual(expect.arrayContaining([ADS, ANALYTICS, CLOUDFLARE]));

  await choose(page, '/video/trim', CLIP);
  await start(page, READY);
  await page.locator('[data-ad=result]').scrollIntoViewIfNeeded();
  await expect(page.locator('[data-ad=result] ins')).toBeAttached();
  await download(page, 'Download clip-trimmed.mp4');
  expect(await events(page)).toEqual([
    'tool_view',
    'file_selected',
    'process_start',
    'process_success',
    'download',
  ]);
  const sent = JSON.stringify(await googleCalls(page));
  expect(sent).not.toContain('clip');
  expect(sent).toContain('"type":"video/mp4","size":"100 KB to 1 MB","count":1');
  expect(errors).toEqual([]);
});

test('allows analytics without ads, and can be changed later', async ({ page, context }) => {
  const { outside } = await open(page, '/image/compress');
  await press(page, 'Customise');
  await banner(page).getByLabel('Analytics').check();
  await press(page, 'Save my choice');
  await expect.poll(() => outside).toContain(ANALYTICS);
  expect(outside).not.toContain(ADS);

  await context.addCookies([{ name: '_ga', value: 'x', domain: '127.0.0.1', path: '/' }]);
  await page.getByRole('button', { name: 'Privacy choices' }).click();
  await press(page, 'Reject');
  expect(await context.cookies()).toEqual([]);
  await page.getByRole('link', { name: 'FormReady', exact: true }).first().click();
  await expect(page).toHaveURL(/formready$/);
  expect(await events(page)).not.toContain('mode_switch');
});

test('ad spaces don’t move the page', async ({ page }) => {
  await open(page, '/image/compress');
  await press(page, 'Accept');
  await page.reload();
  await page.locator('[data-ad=content]').scrollIntoViewIfNeeded();
  await expect(page.locator('[data-ad=content] ins')).toBeAttached();
  const shift = await page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        let total = 0;
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries())
            total += (entry as unknown as { value: number }).value;
        }).observe({ type: 'layout-shift', buffered: true });
        setTimeout(() => resolve(total), 500);
      }),
  );
  expect(shift).toBeLessThan(0.05);
  await expect(page.locator('[data-ad=sidebar] ins')).toBeAttached();
  expect(await page.locator('[data-ad]').count()).toBeLessThanOrEqual(3);
});

/** Stands in for Google's message: answers when the test calls window.answer(). */
const GOOGLE_MESSAGE = `
  const waiting = googlefc.callbackQueue;
  googlefc.ConsentModePurposeStatusEnum = { UNKNOWN: 0, GRANTED: 1, DENIED: 2, NOT_APPLICABLE: 3, NOT_CONFIGURED: 4 };
  googlefc.showRevocationMessage = () => { window.revoked = true; };
  googlefc.callbackQueue = { push: (task) => task.CONSENT_API_READY?.() };
  window.answer = (status) => {
    googlefc.getGoogleConsentModeValues = () => ({ analyticsStoragePurposeConsentStatus: status });
    waiting.forEach((task) => task.CONSENT_MODE_DATA_READY?.());
  };`;

for (const [answer, status] of [
  ['yes', 1],
  ['no', 2],
] as const) {
  test(`in Europe, Google’s message asks instead: ${answer}`, async ({ page }) => {
    const { outside, errors } = await open(page, '/image/compress', 'DE', GOOGLE_MESSAGE);
    await page.waitForFunction(() => 'answer' in window);
    await expect(banner(page)).toHaveCount(0);
    expect(outside).toEqual([ADS]);
    await page.evaluate(
      (value) => (window as unknown as { answer: (n: number) => void }).answer(value),
      status,
    );
    if (answer === 'yes') await expect.poll(() => outside).toContain(ANALYTICS);
    else expect(outside).toEqual([ADS]);
    await page.getByRole('button', { name: 'Privacy choices' }).click();
    await page.waitForFunction(() => 'revoked' in window);
    expect(errors).toEqual([]);
  });
}

test('the legal pages describe the services that are on', async ({ page }) => {
  await open(page, '/privacy');
  await expect(page.getByText('Ads come from Google AdSense')).toBeVisible();
  await expect(page.getByText('doesn’t currently use analytics')).toHaveCount(0);
  await expect(page.getByText("doesn't currently use analytics")).toHaveCount(0);
});
