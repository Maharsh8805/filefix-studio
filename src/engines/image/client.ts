import * as Comlink from 'comlink';
import type { ImageWorkerApi } from '@/workers/image.worker';
import { ToolError } from '../shared/errors';
import type { ImageJob, ImageOutcome, ImagePreview, ReportStage, WorkerReply } from './types';

type Handle = { worker: Worker; api: Comlink.Remote<ImageWorkerApi> };

let handle: Handle | undefined;

function getWorker(): Handle {
  if (!handle) {
    const worker = new Worker(new URL('../../workers/image.worker.ts', import.meta.url), {
      type: 'module',
    });
    handle = { worker, api: Comlink.wrap<ImageWorkerApi>(worker) };
  }
  return handle;
}

/** Runs one call. Cancelling or crashing ends the worker, and the next call starts a new one. */
function call<T>(
  signal: AbortSignal,
  task: (api: Handle['api']) => Promise<WorkerReply<T>>,
): Promise<T> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(new ToolError('cancelled'));
    const current = getWorker();
    const stop = (error: ToolError) => {
      current.worker.terminate();
      if (handle === current) handle = undefined;
      settle(() => reject(error));
    };
    const onAbort = () => stop(new ToolError('cancelled'));
    const onError = () => stop(new ToolError('engine-failed'));
    const settle = (finish: () => void) => {
      signal.removeEventListener('abort', onAbort);
      current.worker.removeEventListener('error', onError);
      finish();
    };
    signal.addEventListener('abort', onAbort);
    current.worker.addEventListener('error', onError);
    task(current.api).then(
      (result) =>
        settle(() => (result.ok ? resolve(result.value) : reject(new ToolError(result.code)))),
      onError,
    );
  });
}

export function processImage(
  file: File,
  job: ImageJob,
  signal: AbortSignal,
  report: ReportStage,
): Promise<ImageOutcome> {
  return call(signal, (api) => api.process(file, job, Comlink.proxy(report)));
}

export function previewImage(
  file: File,
  maxEdge: number,
  maxMegapixels: number,
  signal: AbortSignal,
): Promise<ImagePreview> {
  return call(signal, (api) => api.preview(file, maxEdge, maxMegapixels));
}
