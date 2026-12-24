// @vitest-environment node
import { PDFDocument, degrees } from '@cantoo/pdf-lib';
import { describe, expect, it } from 'vitest';
import { arrangePdf, parsePages, partsFor, splitPdf } from '@/engines/pdf/arrange';

const noReport = () => {};

/** Each page has its own width, 101 for the first, so its place can be checked afterwards. */
async function makePdf(pages: number) {
  const document = await PDFDocument.create();
  for (let i = 1; i <= pages; i++) document.addPage([100 + i, 300]);
  document.getPage(1).setRotation(degrees(90));
  return new File([(await document.save()) as BlobPart], 'a.pdf');
}
async function look(bytes: ArrayBuffer) {
  const document = await PDFDocument.load(bytes);
  return document.getPages().map((page) => [page.getWidth() - 100, page.getRotation().angle]);
}

describe('page numbers', () => {
  it('reads pages and ranges as people write them', () => {
    expect(parsePages('1-3, 5', 5)).toEqual([[0, 1, 2], [4]]);
    expect(parsePages(' 2 , 1 - 2,', 2)).toEqual([[1], [0, 1]]);
  });

  it('refuses pages that don’t exist or make no sense', () => {
    for (const bad of ['', '0', '3-1', '6', '1-6', 'a', '1;2', '1--2', '1-2-3', '-1']) {
      expect(parsePages(bad, 5), bad).toBeNull();
    }
  });

  it('splits into equal parts, with a shorter last one', () => {
    expect(partsFor({ by: 'every', size: 2 }, 5)).toEqual([[0, 1], [2, 3], [4]]);
    expect(partsFor({ by: 'every', size: 9 }, 2)).toEqual([[0, 1]]);
  });
});

it('extracts pages in the order given, and splits by range', async () => {
  const file = await makePdf(5);
  const [only, ...rest] = await splitPdf(file, { by: 'extract', pages: '5, 1-2' }, noReport);
  expect(rest).toEqual([]);
  expect(await look(only!.bytes)).toEqual([
    [5, 0],
    [1, 0],
    [2, 90],
  ]);
  const parts = await splitPdf(file, { by: 'ranges', pages: '1-2, 4' }, noReport);
  expect(parts.map(({ from, to, pages }) => [from, to, pages])).toEqual([
    [1, 2, 2],
    [4, 4, 1],
  ]);
  await expect(splitPdf(file, { by: 'extract', pages: '9' }, noReport)).rejects.toMatchObject({
    code: 'no-such-page',
  });
});

it('turns pages on top of the rotation they already have', async () => {
  const plan = [0, 1, 2].map((index) => ({ index, turn: index === 1 ? 270 : 90 }));
  const { bytes } = await arrangePdf(await makePdf(3), plan, noReport);
  expect(await look(bytes)).toEqual([
    [1, 90],
    [2, 0],
    [3, 90],
  ]);
});

it('moves and removes pages, and leaves them alone without a plan', async () => {
  const file = await makePdf(4);
  const plan = [
    { index: 3, turn: 0 },
    { index: 0, turn: 180 },
  ];
  expect(await look((await arrangePdf(file, plan, noReport)).bytes)).toEqual([
    [4, 0],
    [1, 180],
  ]);
  expect((await arrangePdf(file, null, noReport)).pages).toBe(4);
});
