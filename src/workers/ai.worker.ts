import * as Comlink from 'comlink';
import { changeBackground, enlargeImage, makeIdPhoto } from '@/engines/ai/api';
import type { BackgroundJob, EnlargeJob, IdPhotoJob } from '@/engines/ai/types';
import { toReply, type ReportStage } from '@/engines/shared/worker-client';

const api = {
  async background(file: File, job: BackgroundJob, report: ReportStage) {
    const result = await toReply(() => changeBackground(file, job, report));
    return result.ok ? Comlink.transfer(result, [result.value.bytes]) : result;
  },
  async enlarge(file: File, job: EnlargeJob, report: ReportStage) {
    const result = await toReply(() => enlargeImage(file, job, report));
    return result.ok ? Comlink.transfer(result, [result.value.bytes]) : result;
  },
  async idPhoto(file: File, job: IdPhotoJob, report: ReportStage) {
    const result = await toReply(() => makeIdPhoto(file, job, report));
    if (!result.ok) return result;
    const { photo, sheet } = result.value;
    return Comlink.transfer(result, [photo.bytes, ...(sheet ? [sheet.bytes] : [])]);
  },
};

export type AiWorkerApi = typeof api;

Comlink.expose(api);
