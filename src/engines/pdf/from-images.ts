import { PDFDocument, type PDFImage } from '@cantoo/pdf-lib';
import { decodeImage } from '../image/decode';
import { encodeImage } from '../image/encode';
import { readJpegInfo } from '../image/jpeg-info';
import { flattenOnWhite, hasTransparency } from '../image/pixels';
import { ToolError } from '../shared/errors';
import { SNIFF_LENGTH, sniffFileKind } from '../shared/file-type';
import { isComplete } from '../shared/truncation';
import type { ReportStage } from '../shared/worker-client';
import { letPageRespond } from '../shared/yield';
import { savePdf } from './document';
import { forFile } from './merge';
import type { PageLayout, PdfFile } from './types';

const POINTS_PER_MM = 72 / 25.4;
const PAPER = { a4: [595.28, 841.89], letter: [612, 792] } as const;
/** The longest page side PDF readers have to support. */
const MAX_SIDE = 14_400;

type Placement = { page: [number, number]; x: number; y: number; width: number; height: number };

/** Works out the page and where the picture goes on it, in points. */
export function placeImage(
  image: { width: number; height: number },
  { size, orientation, marginMm }: PageLayout,
): Placement {
  const margin = marginMm * POINTS_PER_MM;
  if (size === 'fit') {
    // 96 pixels to the inch, the size a web browser shows the picture at.
    const longest = Math.max(image.width, image.height) * 0.75;
    const scale = 0.75 * Math.min(1, (MAX_SIDE - 2 * margin) / longest);
    const [width, height] = [image.width * scale, image.height * scale];
    return { page: [width + 2 * margin, height + 2 * margin], x: margin, y: margin, width, height };
  }
  const [short, long] = PAPER[size];
  const landscape =
    orientation === 'landscape' || (orientation === 'auto' && image.width > image.height);
  const page: [number, number] = landscape ? [long, short] : [short, long];
  const scale = Math.min(
    (page[0] - 2 * margin) / image.width,
    (page[1] - 2 * margin) / image.height,
  );
  const [width, height] = [image.width * scale, image.height * scale];
  return { page, x: (page[0] - width) / 2, y: (page[1] - height) / 2, width, height };
}

/** Upright JPG and PNG files go in as they are. Others are converted to high-quality JPG. */
async function embed(output: PDFDocument, file: File, maxMegapixels: number): Promise<PDFImage> {
  const bytes = await file.arrayBuffer();
  const kind = sniffFileKind(new Uint8Array(bytes, 0, Math.min(SNIFF_LENGTH, bytes.byteLength)));
  if (kind && !isComplete(kind, bytes)) throw new ToolError('corrupt-file');
  try {
    if (kind === 'png') return await output.embedPng(bytes);
    const jpeg = kind === 'jpg' ? readJpegInfo(new Uint8Array(bytes)) : null;
    // PDF readers ignore a photo's rotation setting, so a sideways one has to be turned first.
    if (jpeg?.orientation === 1 && jpeg.components !== 4) return await output.embedJpg(bytes);
  } catch {
    // An unusual file. The browser may still be able to open it.
  }
  const { image } = await decodeImage(file, maxMegapixels);
  const flat = hasTransparency(image) ? flattenOnWhite(image) : image;
  return output.embedJpg(await encodeImage(flat, 'jpg', 90));
}

export async function imagesToPdf(
  files: File[],
  layout: PageLayout,
  maxMegapixels: number,
  report: ReportStage,
): Promise<PdfFile> {
  const output = await PDFDocument.create();
  for (const [index, file] of files.entries()) {
    report((0.9 * index) / files.length, `Adding image ${index + 1} of ${files.length}`);
    await letPageRespond();
    const picture = await forFile(file, () => embed(output, file, maxMegapixels));
    const { page, ...position } = placeImage(picture, layout);
    output.addPage(page).drawImage(picture, position);
  }
  report(0.95, 'Saving PDF');
  return { bytes: await savePdf(output), pages: files.length };
}
