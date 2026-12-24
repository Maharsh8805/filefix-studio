import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;
const SERVICES_PORT = 4175;

/** Tests run against the real static export in `out/`, so run `pnpm build` first. The
 * `services` project uses a second build with ads and analytics on: `pnpm build:services-test`. */
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: `http://127.0.0.1:${PORT}`, trace: 'retain-on-failure' },
  projects: [
    {
      name: 'desktop',
      testIgnore: 'services.spec.ts',
      use: { ...devices['Desktop Chrome'] },
    },
    { name: 'mobile', testIgnore: 'services.spec.ts', use: { ...devices['Pixel 7'] } },
    {
      name: 'services',
      testMatch: 'services.spec.ts',
      use: { ...devices['Desktop Chrome'], baseURL: `http://127.0.0.1:${SERVICES_PORT}` },
    },
    // The page tests don't vary by browser, but the engines do.
    {
      name: 'firefox',
      testMatch: '*-tools.spec.ts',
      use: {
        ...devices['Desktop Firefox'],
        // By default Firefox opens WEBP and AVIF downloads in a tab, from any website.
        launchOptions: {
          firefoxUserPrefs: { 'browser.download.viewableInternally.enabledTypes': '' },
        },
      },
    },
    { name: 'webkit', testMatch: '*-tools.spec.ts', use: { ...devices['Desktop Safari'] } },
  ],
  webServer: [
    { port: PORT, folder: 'out' },
    { port: SERVICES_PORT, folder: 'out-services' },
  ].map(({ port, folder }) => ({
    command: `node scripts/serve-out.mjs ${port} ${folder}`,
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: !process.env.CI,
  })),
});
