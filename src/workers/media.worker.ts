import * as Comlink from 'comlink';
import { extractAudio, readPeaks } from '@/engines/media/audio';
import type { AudioJob, CompressVideoJob, MediaOutcome, TrimVideoJob } from '@/engines/media/types';
import { compressVideo, trimVideo } from '@/engines/media/video';
import { toReply, type ReportStage } from '@/engines/shared/worker-client';

async function send<T extends MediaOutcome>(task: () => Promise<T>) {
  const result = await toReply(task);
  return result.ok ? Comlink.transfer(result, [result.value.bytes]) : result;
}

/** Video and audio share one worker because both use the same library. */
const api = {
  audio: (file: File, job: AudioJob, report: ReportStage) =>
    send(() => extractAudio(file, job, report)),
  compress: (file: File, job: CompressVideoJob, report: ReportStage) =>
    send(() => compressVideo(file, job, report)),
  trim: (file: File, job: TrimVideoJob, report: ReportStage) =>
    send(() => trimVideo(file, job, report)),
  peaks: (file: File, count: number) => toReply(() => readPeaks(file, count)),
};

export type MediaWorkerApi = typeof api;

Comlink.expose(api);
