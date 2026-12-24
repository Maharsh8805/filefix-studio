import { PDFDocument } from '@cantoo/pdf-lib';
import { encodeImage } from '../image/encode';
import { fitToSize, rangeFromKB } from '../shared/fit-size';
import type { ReportStage } from '../shared/worker-client';
import { letPageRespond } from '../shared/yield';
import { isSigned, openPdf, savePdf, tidy } from './document';
import { createRecompressor, findImages } from './images';
import type { PageRenderer } from './render';
import type { CompressJob, CompressLevel, CompressOutcome } from './types';

/** Longest side of each picture, in pixels, and JPG quality. */
const LEVELS: Record<CompressLevel, { edge: number; quality: number }> = {
  light: { edge: 2600, quality: 82 },
  balanced: { edge: 1900, quality: 70 },
  strong: { edge: 1300, quality: 52 },
};

const PICTURES = { edge: 2400, minScale: 0.35, minQuality: 45, maxQuality: 85 };
/** 150 DPI is comfortable to read. Below 75 DPI small print stops being legible. */
const PAGES = { dpi: 150, minScale: 0.5, minQuality: 40, maxQuality: 80 };

/** Every attempt handles the whole document, so accept a close result sooner than for one image. */
const SEARCH = { maxSteps: 3, closeEnough: 0.88 };

/** The renderer is passed in because it needs a browser, and the rest can be tested without one. */
export async function compressPdf(
  original: Uint8Array<ArrayBuffer>,
  job: CompressJob,
  openRenderer: (bytes: Uint8Array) => Promise<PageRenderer>,
  report: ReportStage = () => {},
): Promise<CompressOutcome> {
  const document = await openPdf(original);
  const pages = document.getPageCount();
  const signed = isSigned(document);
  const range = job.target && rangeFromKB(job.target.maxKB);

  let best: CompressOutcome = { bytes: original.buffer, pages, method: 'unchanged', signed };
  const keep = (bytes: ArrayBuffer, method: CompressOutcome['method']) => {
    if (bytes.byteLength < best.bytes.byteLength) best = { bytes, pages, method, signed };
  };
  const fits = () => !!range && best.bytes.byteLength <= range.maxBytes;
  if (fits()) return { ...best, fit: 'met' };

  report(0.1, 'Removing unused data');
  tidy(document);
  keep(await savePdf(document), 'lossless');
  if (fits()) return { ...best, fit: 'met' };

  const images = findImages(document);
  const recompress = createRecompressor(document, images);

  if (!range) {
    if (images.length > 0) {
      const { edge, quality } = LEVELS[job.level];
      await recompress(edge, quality, (done) => report(0.2 + 0.7 * done, 'Compressing pictures'));
      keep(await savePdf(document), 'images');
    }
    return best;
  }

  const imageBytes = images.reduce((sum, image) => sum + image.stream.getContents().length, 0);
  // Skip the pictures if the rest of the file is already over the limit.
  if (images.length > 0 && best.bytes.byteLength - imageBytes < range.maxBytes) {
    let attempt = 0;
    const result = await fitToSize({
      ...PICTURES,
      ...SEARCH,
      range,
      onAttempt: (count) => (attempt = count),
      encode: async (scale, quality) => {
        const from = 0.5 * (1 - 0.75 ** (attempt - 1));
        const span = 0.5 * (1 - 0.75 ** attempt) - from;
        await recompress(PICTURES.edge * scale, quality, (done) =>
          report(0.15 + from + span * done, 'Compressing pictures'),
        );
        return savePdf(document);
      },
    });
    keep(result.bytes, 'images');
    if (fits()) return { ...best, fit: 'met' };
  }

  if (job.allowRaster) {
    const renderer = await openRenderer(original);
    try {
      let attempt = 0;
      const result = await fitToSize({
        ...PAGES,
        ...SEARCH,
        range,
        onAttempt: (count) => (attempt = count),
        encode: async (scale, quality) => {
          const from = 0.35 * (1 - 0.75 ** (attempt - 1));
          const span = 0.35 * (1 - 0.75 ** attempt) - from;
          return rasterise(renderer, PAGES.dpi * scale, quality, (done) =>
            report(0.62 + from + span * done, 'Turning pages into pictures'),
          );
        },
      });
      keep(result.bytes, 'raster');
    } finally {
      await renderer.close();
    }
  }
  return { ...best, fit: fits() ? 'met' : 'too-big' };
}

async function rasterise(
  renderer: PageRenderer,
  dpi: number,
  quality: number,
  onPage: (done: number) => void,
): Promise<ArrayBuffer> {
  const output = await PDFDocument.create();
  for (let number = 1; number <= renderer.pages; number++) {
    onPage((number - 1) / renderer.pages);
    await letPageRespond();
    const { image, width, height } = await renderer.render(number, dpi);
    const picture = await output.embedJpg(await encodeImage(image, 'jpg', quality));
    output.addPage([width, height]).drawImage(picture, { x: 0, y: 0, width, height });
  }
  return savePdf(output);
}
