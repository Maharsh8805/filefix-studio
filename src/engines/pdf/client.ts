import * as Comlink from 'comlink';
import { ToolError } from '../shared/errors';
import { createEngineClient, progressReporter, type ReportStage } from '../shared/worker-client';
import type { PdfApi } from './api';
import type {
  CompressJob,
  NumberJob,
  PageLayout,
  PagePlan,
  SplitRule,
  WatermarkJob,
} from './types';

const call = createEngineClient<PdfApi>({
  spawn: () =>
    new Worker(new URL('../../workers/pdf.worker.ts', import.meta.url), { type: 'module' }),
  loadLocally: () => import('./api').then((module) => module.pdfApi),
});

export const countPdfPages = (file: File, signal: AbortSignal) =>
  call(signal, (api) => api.countPages(file));

export const compressPdfFile = (
  file: File,
  job: CompressJob,
  signal: AbortSignal,
  report: ReportStage,
) => call(signal, (api) => api.compress(file, job, progressReporter(signal, report)));

export const mergePdfFiles = (files: File[], signal: AbortSignal, report: ReportStage) =>
  call(signal, (api) => api.merge(files, progressReporter(signal, report)));

export const imagesToPdfFile = (
  files: File[],
  layout: PageLayout,
  maxMegapixels: number,
  signal: AbortSignal,
  report: ReportStage,
) =>
  call(signal, (api) =>
    api.fromImages(files, layout, maxMegapixels, progressReporter(signal, report)),
  );

export const pdfToImages = (
  file: File,
  dpi: number,
  quality: number,
  signal: AbortSignal,
  report: ReportStage,
) => call(signal, (api) => api.toImages(file, dpi, quality, progressReporter(signal, report)));

export const pdfThumbnails = (file: Blob, count: number, width: number, signal: AbortSignal) =>
  call(signal, (api) => api.thumbnails(file, count, width));

export const splitPdfFile = (
  file: File,
  rule: SplitRule,
  signal: AbortSignal,
  report: ReportStage,
) => call(signal, (api) => api.split(file, rule, progressReporter(signal, report)));

export const arrangePdfFile = (
  file: File,
  plan: PagePlan | null,
  signal: AbortSignal,
  report: ReportStage,
) => call(signal, (api) => api.arrange(file, plan, progressReporter(signal, report)));

export const numberPdfPages = (
  file: File,
  job: NumberJob,
  signal: AbortSignal,
  report: ReportStage,
) => call(signal, (api) => api.number(file, job, progressReporter(signal, report)));

export const watermarkPdf = (
  file: File,
  picture: ArrayBuffer,
  job: WatermarkJob,
  signal: AbortSignal,
  report: ReportStage,
) => call(signal, (api) => api.watermark(file, picture, job, progressReporter(signal, report)));

export const lockPdfFile = (
  file: File,
  password: string,
  signal: AbortSignal,
  report: ReportStage,
) => call(signal, (api) => api.lock(file, password, progressReporter(signal, report)));

export const unlockPdfFile = (
  file: File,
  password: string,
  signal: AbortSignal,
  report: ReportStage,
) => call(signal, (api) => api.unlock(file, password, progressReporter(signal, report)));

export const readPdfText = (file: File, signal: AbortSignal, report: ReportStage) =>
  call(signal, (api) => api.readText(file, progressReporter(signal, report)));

/** Sends a small picture of each page as it is drawn. Resolves to the number of pages. */
export const streamPdfPages = (
  file: Blob,
  width: number,
  signal: AbortSignal,
  onPage: (index: number, total: number, bitmap: ImageBitmap) => void,
) =>
  call(signal, (api) =>
    api.streamPages(
      file,
      width,
      Comlink.proxy((index: number, total: number, bitmap: ImageBitmap) => {
        if (signal.aborted) throw new ToolError('cancelled');
        onPage(index, total, bitmap);
      }),
    ),
  );
