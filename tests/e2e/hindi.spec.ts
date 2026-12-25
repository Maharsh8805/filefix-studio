import { expect, test } from '@playwright/test';
import { pngFile } from '../fixtures/images';

test('prepares a photo with everything in Hindi', async ({ page }) => {
  await page.goto('/formready/photo-size-adjuster');
  await page.getByRole('link', { name: 'हिन्दी में पढ़ें' }).click();
  await expect(page).toHaveURL(/\/hi\/formready\/photo-size-adjuster$/);
  await expect(page.locator('link[rel=alternate][hreflang=en]')).toHaveAttribute(
    'href',
    /\/formready\/photo-size-adjuster$/,
  );
  await expect(page.locator('[data-ready=true]')).toBeVisible();
  await page.getByLabel('फ़ाइल', { exact: false }).setInputFiles(pngFile('p.png', 500, 700));
  await expect(page.getByRole('heading', { name: 'सेटिंग' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'बाएँ घुमाएँ' })).toBeVisible();

  await page.locator('#setting-maxKB').fill('');
  await page.getByRole('button', { name: 'शुरू करें' }).click();
  await expect(page.getByText('साइज़ लिखें।')).toBeVisible();

  await page.locator('#setting-maxKB').fill('50');
  await page.getByRole('button', { name: 'शुरू करें' }).click();
  await expect(page.getByRole('heading', { name: 'आपकी फ़ाइल तैयार है' })).toBeVisible({
    timeout: 25_000,
  });
  await expect(page.getByRole('row').filter({ hasText: 'फ़ाइल साइज़' })).toContainText('सही');
  // Only file names, formats and the name of a tool that is in English remain.
  const words =
    (await page.locator('main section').first().innerText()).match(/[A-Za-z]{3,}/g) ?? [];
  expect(words.filter((word) => !/^(JPG|DPI|photo|jpg|Image|Resizer)$/.test(word))).toEqual([]);
});

test('English pages stay in English after a Hindi one', async ({ page }) => {
  await page.goto('/hi/formready/signature-resizer');
  await expect(page.locator('[data-ready=true]')).toBeVisible();
  await page.locator('input[type=file]').setInputFiles(pngFile('p.png', 300, 200));
  await expect(page.getByRole('heading', { name: 'सेटिंग' })).toBeVisible();
  await page.getByRole('link', { name: 'Read in English' }).click();
  await expect(page).toHaveURL(/\/formready\/signature-resizer$/);
  await expect(page.locator('[data-ready=true]')).toBeVisible();
  await page.locator('input[type=file]').setInputFiles(pngFile('p.png', 300, 200));
  await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();
});
