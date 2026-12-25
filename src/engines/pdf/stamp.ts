import { StandardFonts, degrees, rgb, type PDFPage } from '@cantoo/pdf-lib';
import type { ReportStage } from '../shared/worker-client';
import { letPageRespond } from '../shared/yield';
import { openPdf, readPdfBytes, savePdf } from './document';
import type { NumberJob, PdfFile, WatermarkJob } from './types';

const MARGIN = 28;

/** The page as a reader sees it, and where a point on that view lies on the unturned page. */
export function viewOf(page: PDFPage) {
  const { x, y, width, height } = page.getCropBox();
  const turn = ((page.getRotation().angle % 360) + 360) % 360;
  const sideways = turn === 90 || turn === 270;
  return {
    width: sideways ? height : width,
    height: sideways ? width : height,
    turn,
    at(right: number, up: number) {
      if (turn === 90) return { x: x + width - up, y: y + right };
      if (turn === 180) return { x: x + width - right, y: y + height - up };
      if (turn === 270) return { x: x + up, y: y + height - right };
      return { x: x + right, y: y + up };
    },
  };
}

export function numberText(style: NumberJob['style'], number: number, last: number): string {
  if (style === 'page') return `Page ${number}`;
  if (style === 'of') return `${number} of ${last}`;
  if (style === 'page-of') return `Page ${number} of ${last}`;
  return String(number);
}

export async function numberPages(
  file: Blob,
  job: NumberJob,
  report: ReportStage,
): Promise<PdfFile> {
  report(0.05, 'Opening PDF');
  const document = await openPdf(await readPdfBytes(file));
  const font = await document.embedFont(StandardFonts.Helvetica);
  const pages = document.getPages();
  const numbered = job.skipFirst ? pages.slice(1) : pages;
  const last = job.first + numbered.length - 1;
  const [edge, side] = job.place.split('-');
  for (const [index, page] of numbered.entries()) {
    const view = viewOf(page);
    const text = numberText(job.style, job.first + index, last);
    const width = font.widthOfTextAtSize(text, job.size);
    const right =
      side === 'left'
        ? MARGIN
        : side === 'right'
          ? view.width - MARGIN - width
          : (view.width - width) / 2;
    const up = edge === 'top' ? view.height - MARGIN - job.size * 0.72 : MARGIN;
    page.drawText(text, {
      ...view.at(right, up),
      font,
      size: job.size,
      color: rgb(0, 0, 0),
      rotate: degrees(view.turn),
    });
  }
  report(0.8, 'Saving PDF');
  await letPageRespond();
  return { bytes: await savePdf(document), pages: pages.length };
}

/** Turns about the middle of a picture, while PDF turns about its lower left corner. */
function cornerFor(middle: [number, number], width: number, height: number, angle: number) {
  const radians = (angle * Math.PI) / 180;
  const [cos, sin] = [Math.cos(radians), Math.sin(radians)];
  return [
    middle[0] - (width / 2) * cos + (height / 2) * sin,
    middle[1] - (width / 2) * sin - (height / 2) * cos,
  ] as const;
}

const SHARE = { small: 0.35, medium: 0.6, large: 0.9 };

/** `picture` is the writing as a transparent PNG, so any script the device can show will work. */
export async function watermarkPages(
  file: Blob,
  picture: ArrayBuffer,
  job: WatermarkJob,
  report: ReportStage,
): Promise<PdfFile> {
  report(0.05, 'Opening PDF');
  const document = await openPdf(await readPdfBytes(file));
  const image = await document.embedPng(picture);
  const angle = job.slanted ? 35 : 0;
  for (const page of document.getPages()) {
    const view = viewOf(page);
    // Two columns: slanted words may be wider than half the page without touching.
    const share = job.repeat
      ? Math.min(SHARE[job.size] * 0.75, job.slanted ? 1 : 0.46)
      : SHARE[job.size];
    let width = view.width * share;
    let height = (width * image.height) / image.width;
    const tallest = view.height * share;
    if (height > tallest) [width, height] = [(width * tallest) / height, tallest];
    const rows = job.repeat ? 4 : 1;
    const columns = job.repeat ? 2 : 1;
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const middle: [number, number] = [
          (view.width * (column + 0.5)) / columns,
          (view.height * (row + 0.5)) / rows,
        ];
        const [right, up] = cornerFor(middle, width, height, angle);
        page.drawImage(image, {
          ...view.at(right, up),
          width,
          height,
          opacity: job.strength / 100,
          rotate: degrees(view.turn + angle),
        });
      }
    }
  }
  report(0.8, 'Saving PDF');
  await letPageRespond();
  return { bytes: await savePdf(document), pages: document.getPageCount() };
}
