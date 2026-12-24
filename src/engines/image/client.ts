import type { ImageWorkerApi } from '@/workers/image.worker';
import { createEngineClient, progressReporter, type ReportStage } from '../shared/worker-client';
import type { ImageFacts, ImageJob, ImageOutcome, ImagePreview } from './types';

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
  return call(signal, (api) => api.process(file, job, progressReporter(signal, report)));
}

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
