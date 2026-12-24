import { createEngineClient, progressReporter, type ReportStage } from '../shared/worker-client';
import type { PdfApi } from './api';
import type { CompressJob, PageLayout } from './types';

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
