import { readFile } from 'node:fs/promises';
import { basename, extname } from 'node:path';
import { expect, type Page } from '@playwright/test';
import { sniffFileKind } from '../../src/engines/shared/file-type';

export type Upload = string | { name: string; mimeType: string; buffer: Buffer };

const TYPES: Record<string, string> = {
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.heic': 'image/heic',
  '.jpg': 'image/jpeg',
};

/** Reads a file for uploading. Given only a path, the WebKit test build sometimes hangs. */
export async function fromDisk(path: string) {
  const mimeType = TYPES[extname(path)];
  if (!mimeType) throw new Error(`Add the type of ${path} to TYPES`);
  return { name: basename(path), mimeType, buffer: await readFile(path) };
}

export async function choose(page: Page, path: string, files: Upload | Upload[]) {
  await page.goto(path);
  await expect(page.locator('[data-ready=true]')).toBeVisible();
  const uploads = [files].flat().map((file) => (typeof file === 'string' ? fromDisk(file) : file));
  await page.getByLabel('Choose files').setInputFiles(await Promise.all(uploads));
  await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();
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
