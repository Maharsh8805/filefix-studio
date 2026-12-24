import { PDFDocument, degrees } from '@cantoo/pdf-lib';
import { ToolError } from '../shared/errors';
import type { ReportStage } from '../shared/worker-client';
import { letPageRespond } from '../shared/yield';
import { openPdf, readPdfBytes, savePdf, tidy } from './document';
import type { PagePlan, PdfFile, SplitRule } from './types';

const PAGES = /^\s*\d+(\s*-\s*\d+)?(\s*,\s*\d+(\s*-\s*\d+)?)*\s*,?\s*$/;

/** Reads "1-3, 5" as [[0, 1, 2], [4]]. Null if it isn't written that way or a page doesn't exist. */
export function parsePages(text: string, total: number): number[][] | null {
  if (!PAGES.test(text)) return null;
  const groups = text.split(',').filter((part) => part.trim() !== '');
  const parsed: number[][] = [];
  for (const group of groups) {
    const [first, last = first] = group.split('-').map(Number) as [number, number?];
    if (first < 1 || last < first || last > total) return null;
    parsed.push(Array.from({ length: last - first + 1 }, (_, i) => first - 1 + i));
  }
  return parsed;
}

export function partsFor(rule: SplitRule, total: number): number[][] {
  if (rule.by === 'every') {
    const count = Math.ceil(total / rule.size);
    return Array.from({ length: count }, (_, part) =>
      Array.from(
        { length: Math.min(rule.size, total - part * rule.size) },
        (_, i) => part * rule.size + i,
      ),
    );
  }
  const groups = parsePages(rule.pages, total);
  if (!groups) throw new ToolError('no-such-page');
  return rule.by === 'extract' ? [groups.flat()] : groups;
}

async function copyOf(source: PDFDocument, pages: number[]): Promise<PdfFile> {
  const output = await PDFDocument.create();
  const copies = await output.copyPages(source, pages);
  copies.forEach((page) => output.addPage(page));
  await output.flush();
  tidy(output);
  return { bytes: await savePdf(output), pages: pages.length };
}

export async function splitPdf(
  file: Blob,
  rule: SplitRule,
  report: ReportStage,
): Promise<(PdfFile & { from: number; to: number })[]> {
  report(0.02, 'Opening PDF');
  const source = await openPdf(await readPdfBytes(file));
  const parts = partsFor(rule, source.getPageCount());
  const files = [];
  for (const [index, pages] of parts.entries()) {
    report(index / parts.length, `Saving part ${index + 1} of ${parts.length}`);
    await letPageRespond();
    files.push({
      ...(await copyOf(source, pages)),
      from: pages[0]! + 1,
      to: pages.at(-1)! + 1,
    });
  }
  return files;
}

/** Turns, moves and removes pages. A plan of null leaves every page as it is. */
export async function arrangePdf(
  file: Blob,
  plan: PagePlan | null,
  report: ReportStage,
): Promise<PdfFile> {
  report(0.05, 'Opening PDF');
  const source = await openPdf(await readPdfBytes(file));
  const total = source.getPageCount();
  const pages = plan ?? source.getPageIndices().map((index) => ({ index, turn: 0 }));
  if (pages.some(({ index }) => index >= total)) throw new ToolError('no-such-page');
  for (const { index, turn } of pages) {
    const page = source.getPage(index);
    if (turn) page.setRotation(degrees((page.getRotation().angle + turn + 360) % 360));
  }
  report(0.5, 'Saving PDF');
  await letPageRespond();
  // Changing the original keeps its bookmarks and form fields, which a copy would lose.
  const sameOrder = pages.length === total && pages.every(({ index }, at) => index === at);
  if (sameOrder) return { bytes: await savePdf(source), pages: total };
  return copyOf(
    source,
    pages.map(({ index }) => index),
  );
}
