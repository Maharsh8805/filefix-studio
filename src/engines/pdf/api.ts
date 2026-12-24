import * as Comlink from 'comlink';
import { withDpi } from '../image/dpi';
import { encodeImage } from '../image/encode';
import { toReply, type ReportStage } from '../shared/worker-client';
import { letPageRespond } from '../shared/yield';
import { arrangePdf, splitPdf } from './arrange';
import { compressPdf } from './compress';
import { openPdf, readPdfBytes } from './document';
import { imagesToPdf } from './from-images';
import { mergePdfs } from './merge';
import { openRenderer } from './render';
import type { CompressJob, PageImage, PageLayout, PagePlan, SplitRule } from './types';

const A4_WIDTH_INCHES = 8.27;

export const pdfApi = {
  countPages(file: Blob) {
    return toReply(async () => (await openPdf(await readPdfBytes(file))).getPageCount());
  },

  async compress(file: File, job: CompressJob, report: ReportStage) {
    const result = await toReply(async () => {
      report(0.05, 'Opening PDF');
      return compressPdf(await readPdfBytes(file), job, openRenderer, report);
    });
    return result.ok ? Comlink.transfer(result, [result.value.bytes]) : result;
  },

  async merge(files: File[], report: ReportStage) {
    const result = await toReply(() => mergePdfs(files, report));
    return result.ok ? Comlink.transfer(result, [result.value.bytes]) : result;
  },

  async fromImages(files: File[], layout: PageLayout, maxMegapixels: number, report: ReportStage) {
    const result = await toReply(() => imagesToPdf(files, layout, maxMegapixels, report));
    return result.ok ? Comlink.transfer(result, [result.value.bytes]) : result;
  },

  async toImages(file: File, dpi: number, quality: number, report: ReportStage) {
    const result = await toReply(async () => {
      report(0.02, 'Opening PDF');
      const renderer = await openRenderer(await readPdfBytes(file));
      try {
        const images: PageImage[] = [];
        for (let page = 1; page <= renderer.pages; page++) {
          report((page - 1) / renderer.pages, `Converting page ${page} of ${renderer.pages}`);
          await letPageRespond();
          const { image } = await renderer.render(page, dpi);
          const bytes = withDpi(await encodeImage(image, 'jpg', quality), 'jpg', dpi);
          images.push({ bytes, width: image.width, height: image.height });
        }
        return images;
      } finally {
        await renderer.close();
      }
    });
    return result.ok
      ? Comlink.transfer(
          result,
          result.value.map((image) => image.bytes),
        )
      : result;
  },

  async split(file: File, rule: SplitRule, report: ReportStage) {
    const result = await toReply(() => splitPdf(file, rule, report));
    return result.ok
      ? Comlink.transfer(
          result,
          result.value.map((part) => part.bytes),
        )
      : result;
  },

  async arrange(file: File, plan: PagePlan | null, report: ReportStage) {
    const result = await toReply(() => arrangePdf(file, plan, report));
    return result.ok ? Comlink.transfer(result, [result.value.bytes]) : result;
  },

  /** Draws pages one by one, so a long document appears gradually and can be stopped. */
  streamPages(
    file: Blob,
    width: number,
    onPage: (index: number, total: number, bitmap: ImageBitmap) => void,
  ) {
    return toReply(async () => {
      const renderer = await openRenderer(await readPdfBytes(file));
      try {
        for (let page = 1; page <= renderer.pages; page++) {
          const { image } = await renderer.render(page, width / A4_WIDTH_INCHES);
          const bitmap = await createImageBitmap(image);
          await onPage(page - 1, renderer.pages, Comlink.transfer(bitmap, [bitmap]));
          await letPageRespond();
        }
        return renderer.pages;
      } finally {
        await renderer.close();
      }
    });
  },

  /** Small pictures of the first pages, to show on the result screen. */
  async thumbnails(file: Blob, count: number, width: number) {
    const result = await toReply(async () => {
      const renderer = await openRenderer(await readPdfBytes(file));
      try {
        const bitmaps: ImageBitmap[] = [];
        for (let page = 1; page <= Math.min(count, renderer.pages); page++) {
          const { image } = await renderer.render(page, width / A4_WIDTH_INCHES);
          bitmaps.push(await createImageBitmap(image));
        }
        return bitmaps;
      } finally {
        await renderer.close();
      }
    });
    return result.ok ? Comlink.transfer(result, result.value) : result;
  },
};

export type PdfApi = typeof pdfApi;
