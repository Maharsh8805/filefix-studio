import type { MediaWorkerApi } from '@/workers/media.worker';
import { ToolError } from '../shared/errors';
import { createEngineClient, progressReporter, type ReportStage } from '../shared/worker-client';
import type {
  AudioJob,
  CompressAudioJob,
  CompressVideoJob,
  EditVideoJob,
  GifJob,
  TrimVideoJob,
} from './types';
import { encodeWav } from './wav';

const call = createEngineClient<MediaWorkerApi>({
  spawn: () =>
    new Worker(new URL('../../workers/media.worker.ts', import.meta.url), { type: 'module' }),
});

/** Decoding this way holds all the sound in memory. */
const MAX_PAGE_DECODE = 200 * 1024 * 1024;
const decoded = new WeakMap<File, Promise<File>>();

/**
 * Safari before version 26 can't decode audio in a worker, but every browser can on the page. The
 * result goes back to the worker as a WAV file.
 */
function decodeOnPage(file: File): Promise<File> {
  let wav = decoded.get(file);
  if (!wav) {
    wav = (async () => {
      const context = new OfflineAudioContext(2, 1, 48_000);
      const sound = await context.decodeAudioData(await file.arrayBuffer());
      const channels = Array.from({ length: Math.min(2, sound.numberOfChannels) }, (_, i) =>
        sound.getChannelData(i),
      );
      return new File([encodeWav(channels, sound.sampleRate)], file.name, { type: 'audio/wav' });
    })();
    decoded.set(file, wav);
  }
  return wav;
}

async function withAudioFallback<T>(
  file: File,
  signal: AbortSignal,
  task: (file: File) => Promise<T>,
): Promise<T> {
  try {
    return await task(file);
  } catch (error) {
    const unreadable = error instanceof ToolError && error.code === 'unsupported-codec';
    const possible = typeof OfflineAudioContext !== 'undefined' && file.size <= MAX_PAGE_DECODE;
    if (!unreadable || !possible) throw error;
    const wav = await decodeOnPage(file).catch(() => {
      throw error;
    });
    if (signal.aborted) throw new ToolError('cancelled');
    return task(wav);
  }
}

export const convertAudio = (file: File, job: AudioJob, signal: AbortSignal, report: ReportStage) =>
  withAudioFallback(file, signal, (source) =>
    call(signal, (api) => api.audio(source, job, progressReporter(signal, report))),
  );

export const audioPeaks = (file: File, count: number, signal: AbortSignal) =>
  withAudioFallback(file, signal, (source) => call(signal, (api) => api.peaks(source, count)));

export const compressAudioFile = (
  file: File,
  job: CompressAudioJob,
  signal: AbortSignal,
  report: ReportStage,
) =>
  withAudioFallback(file, signal, (source) =>
    call(signal, (api) => api.compressAudio(source, job, progressReporter(signal, report))),
  );

export const editVideoFile = (
  file: File,
  job: EditVideoJob,
  signal: AbortSignal,
  report: ReportStage,
) => call(signal, (api) => api.edit(file, job, progressReporter(signal, report)));

export const videoToGifFile = (file: File, job: GifJob, signal: AbortSignal, report: ReportStage) =>
  call(signal, (api) => api.gif(file, job, progressReporter(signal, report)));

export const compressVideoFile = (
  file: File,
  job: CompressVideoJob,
  signal: AbortSignal,
  report: ReportStage,
) => call(signal, (api) => api.compress(file, job, progressReporter(signal, report)));

export const trimVideoFile = (
  file: File,
  job: TrimVideoJob,
  signal: AbortSignal,
  report: ReportStage,
) => call(signal, (api) => api.trim(file, job, progressReporter(signal, report)));
