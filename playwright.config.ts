import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;

/** Tests run against the real static export in `out/`, so run `pnpm build` first. */
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: `http://127.0.0.1:${PORT}`, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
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
  webServer: {
    command: `node scripts/serve-out.mjs ${PORT}`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: !process.env.CI,
  },
});
