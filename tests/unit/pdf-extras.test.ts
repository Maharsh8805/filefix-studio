// @vitest-environment node
import { PDFDocument, StandardFonts, degrees } from '@cantoo/pdf-lib';
import { describe, expect, it, vi } from 'vitest';
import { lockPdf, unlockPdf } from '@/engines/pdf/lock';
import { readPageTexts } from '@/engines/pdf/render';
import { numberPages, numberText, viewOf, watermarkPages } from '@/engines/pdf/stamp';
import type { NumberJob, WatermarkJob } from '@/engines/pdf/types';
import { toolRuntimes } from '@/tools/runtime';
import { makePng } from '../fixtures/images';

// PDF.js asks where the page is, to find its fonts.
vi.stubGlobal('location', { origin: 'http://localhost' });

const noReport = () => {};

async function makePdf(words: string[], turn = 0) {
  const document = await PDFDocument.create();
  document.setTitle('Sample title');
  const font = await document.embedFont(StandardFonts.Helvetica);
  for (const text of words) {
    const page = document.addPage([400, 600]);
    page.setRotation(degrees(turn));
    if (text) page.drawText(text, { font, size: 20, x: 40, y: 300 });
  }
  return new File([(await document.save()) as BlobPart], 'a.pdf');
}
const texts = (bytes: ArrayBuffer | Uint8Array) => readPageTexts(new Uint8Array(bytes), noReport);
const asFile = (bytes: ArrayBuffer) => new File([bytes], 'b.pdf');

describe('page numbers', () => {
  const job: NumberJob = {
    style: 'page-of',
    place: 'bottom-middle',
    first: 1,
    skipFirst: false,
    size: 11,
  };

  it('writes them in each style', () => {
    expect((['plain', 'page', 'of', 'page-of'] as const).map((s) => numberText(s, 3, 12))).toEqual([
      '3',
      'Page 3',
      '3 of 12',
      'Page 3 of 12',
    ]);
  });

  it('numbers every page and keeps the text that was there', async () => {
    const { bytes, pages } = await numberPages(await makePdf(['one', 'two']), job, noReport);
    expect(pages).toBe(2);
    const [first, second] = await texts(bytes);
    expect(first).toContain('one');
    expect(first).toContain('Page 1 of 2');
    expect(second).toContain('Page 2 of 2');
  });

  it('can skip a cover and start from another number', async () => {
    const file = await makePdf(['cover', 'one', 'two']);
    const { bytes } = await numberPages(file, { ...job, first: 5, skipFirst: true }, noReport);
    const [cover, ...rest] = await texts(bytes);
    expect(cover).toBe('cover');
    expect(rest[0]).toContain('Page 5 of 6');
    expect(rest[1]).toContain('Page 6 of 6');
  });

  it.each([
    [0, { x: 10, y: 20 }],
    [90, { x: 380, y: 10 }],
    [180, { x: 390, y: 580 }],
    [270, { x: 20, y: 590 }],
  ])('finds the visible corner of a page turned by %d degrees', async (turn, corner) => {
    const document = await PDFDocument.load(await (await makePdf(['x'], turn)).arrayBuffer());
    const view = viewOf(document.getPage(0));
    expect([view.width, view.height]).toEqual(turn % 180 ? [600, 400] : [400, 600]);
    expect(view.at(10, 20)).toEqual(corner);
  });
});

it('adds a watermark without touching the text', async () => {
  const job: WatermarkJob = { size: 'large', slanted: true, repeat: true, strength: 30 };
  const picture = makePng(300, 80);
  const { bytes, pages } = await watermarkPages(
    await makePdf(['kept'], 90),
    picture.buffer.slice(picture.byteOffset, picture.byteOffset + picture.length) as ArrayBuffer,
    job,
    noReport,
  );
  expect(pages).toBe(1);
  expect(await texts(bytes)).toEqual(['kept']);
});

describe('passwords', () => {
  it('locks a file so that only the password opens it, then unlocks it fully', async () => {
    const original = await makePdf(['secret words', 'page two']);
    const locked = asFile((await lockPdf(original, 'Pa55 word!', noReport)).bytes);
    await expect(texts(await locked.arrayBuffer())).rejects.toMatchObject({
      code: 'password-protected',
    });
    expect(Buffer.from(await locked.arrayBuffer()).includes('Sample title')).toBe(false);

    for (const wrong of ['pa55 word!', 'x']) {
      await expect(unlockPdf(locked, wrong, noReport)).rejects.toMatchObject({
        code: 'wrong-password',
      });
    }
    const { bytes, pages } = await unlockPdf(locked, 'Pa55 word!', noReport);
    expect(pages).toBe(2);
    expect(await texts(bytes)).toEqual(['secret words', 'page two']);
    expect(Buffer.from(bytes).includes('/Encrypt')).toBe(false);
    expect((await PDFDocument.load(bytes)).getPageCount()).toBe(2);
  });

  it('says so when there is nothing to unlock, or the file is already locked', async () => {
    const plain = await makePdf(['a']);
    await expect(unlockPdf(plain, 'x', noReport)).rejects.toMatchObject({ code: 'not-locked' });
    const locked = asFile((await lockPdf(plain, 'abc', noReport)).bytes);
    await expect(lockPdf(locked, 'def', noReport)).rejects.toMatchObject({
      code: 'password-protected',
    });
  });

  it('accepts only passwords that every reader handles the same way', async () => {
    const { schema } = await toolRuntimes['pdf-lock']!();
    const passes = (password: string) => schema.safeParse({ password }).success;
    expect(['a', 'long phrase with spaces', 'P@ss-1'].map(passes)).toEqual([true, true, true]);
    expect(['', ' a', 'a ', 'पासवर्ड', 'é', 'x'.repeat(61)].map(passes)).toEqual(
      Array(6).fill(false),
    );
  });
});

it('reads text page by page, and nothing from an empty page', async () => {
  const file = await makePdf(['Hello there', '', 'Bye']);
  expect(await texts(await file.arrayBuffer())).toEqual(['Hello there', '', 'Bye']);
});
