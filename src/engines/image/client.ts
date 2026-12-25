import * as Comlink from 'comlink';
import type { ImageWorkerApi } from '@/workers/image.worker';
import { createEngineClient, progressReporter, type ReportStage } from '../shared/worker-client';
import { drawStrip } from './label';
import type { Quad } from './page-corners';
import type { ImageFacts, ImageJob, ImageOutcome, ImagePreview, JoinJob } from './types';

const call = createEngineClient<ImageWorkerApi>({
  spawn: () =>
    new Worker(new URL('../../workers/image.worker.ts', import.meta.url), { type: 'module' }),
});

export function processImage(
  file: File,
  job: ImageJob,
  signal: AbortSignal,
  report: ReportStage,
): Promise<ImageOutcome> {
  return call(signal, (api) =>
    api.process(file, job, progressReporter(signal, report), Comlink.proxy(drawStrip)),
  );
}

export const joinImageFiles = (
  files: File[],
  job: JoinJob,
  signal: AbortSignal,
  report: ReportStage,
) => call(signal, (api) => api.join(files, job, progressReporter(signal, report)));

export function inspectImage(
  file: File,
  maxMegapixels: number,
  signal: AbortSignal,
): Promise<ImageFacts> {
  return call(signal, (api) => api.inspect(file, maxMegapixels));
}

export function previewImage(
  file: File,
  maxEdge: number,
  maxMegapixels: number,
  signal: AbortSignal,
): Promise<ImagePreview> {
  return call(signal, (api) => api.preview(file, maxEdge, maxMegapixels));
}

export function findPage(
  file: File,
  maxMegapixels: number,
  signal: AbortSignal,
): Promise<Quad | null> {
  return call(signal, (api) => api.findPage(file, maxMegapixels));
}
