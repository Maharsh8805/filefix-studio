import { readFile } from 'node:fs/promises';
import { expect, type Page } from '@playwright/test';
import { sniffFileKind } from '../../src/engines/shared/file-type';

export type Upload = string | { name: string; mimeType: string; buffer: Buffer };

export async function choose(page: Page, path: string, files: Upload | Upload[]) {
  await page.goto(path);
  await expect(page.locator('[data-ready=true]')).toBeVisible();
  await page.getByLabel('Choose files').setInputFiles(files as string);
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
}

export async function start(page: Page, result: string | RegExp, timeout = 25_000) {
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByRole('heading', { name: result })).toBeVisible({ timeout });
}

export async function download(page: Page, button: string | RegExp) {
  const waiting = page.waitForEvent('download');
  await page.getByRole('button', { name: button }).click();
  const file = await waiting;
  const bytes = await readFile(await file.path());
  return { name: file.suggestedFilename(), bytes, kind: sniffFileKind(bytes) };
}

export const READY = 'Your file is ready';
