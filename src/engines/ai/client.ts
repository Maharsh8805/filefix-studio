import type { AiWorkerApi } from '@/workers/ai.worker';
import { createEngineClient, progressReporter, type ReportStage } from '../shared/worker-client';
import type { BackgroundJob, EnlargeJob, IdPhotoJob } from './types';

const call = createEngineClient<AiWorkerApi>({
  spawn: () =>
    new Worker(new URL('../../workers/ai.worker.ts', import.meta.url), { type: 'module' }),
});

export const changeBackgroundOf = (
  file: File,
  job: BackgroundJob,
  signal: AbortSignal,
  report: ReportStage,
) => call(signal, (api) => api.background(file, job, progressReporter(signal, report)));

export const enlargeFile = (
  file: File,
  job: EnlargeJob,
  signal: AbortSignal,
  report: ReportStage,
) => call(signal, (api) => api.enlarge(file, job, progressReporter(signal, report)));

export const makeIdPhotoFrom = (
  file: File,
  job: IdPhotoJob,
  signal: AbortSignal,
  report: ReportStage,
) => call(signal, (api) => api.idPhoto(file, job, progressReporter(signal, report)));
