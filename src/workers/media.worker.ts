import * as Comlink from 'comlink';
import { compressAudio, extractAudio, readPeaks } from '@/engines/media/audio';
import { refuseHugeBuffers } from '@/engines/media/buffers';
import { editVideo } from '@/engines/media/edit-video';
import type {
  AudioJob,
  CompressAudioJob,
  CompressVideoJob,
  EditVideoJob,
  GifJob,
  MediaOutcome,
  TrimVideoJob,
} from '@/engines/media/types';
import { compressVideo, trimVideo } from '@/engines/media/video';
import { toReply, type ReportStage } from '@/engines/shared/worker-client';

refuseHugeBuffers(self, navigator.userAgent);

async function send<T extends MediaOutcome>(task: () => Promise<T>) {
  const result = await toReply(task);
  return result.ok ? Comlink.transfer(result, [result.value.bytes]) : result;
}

/** Video and audio share one worker because both use the same library. */
const api = {
  audio: (file: File, job: AudioJob, report: ReportStage) =>
    send(() => extractAudio(file, job, report)),
  compressAudio: (file: File, job: CompressAudioJob, report: ReportStage) =>
    send(() => compressAudio(file, job, report)),
  edit: (file: File, job: EditVideoJob, report: ReportStage) =>
    send(() => editVideo(file, job, report)),
  gif: (file: File, job: GifJob, report: ReportStage) =>
    send(async () => (await import('@/engines/media/gif')).videoToGif(file, job, report)),
  compress: (file: File, job: CompressVideoJob, report: ReportStage) =>
    send(() => compressVideo(file, job, report)),
  trim: (file: File, job: TrimVideoJob, report: ReportStage) =>
    send(() => trimVideo(file, job, report)),
  peaks: (file: File, count: number) => toReply(() => readPeaks(file, count)),
};

export type MediaWorkerApi = typeof api;

Comlink.expose(api);
