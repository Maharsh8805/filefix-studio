import * as Comlink from 'comlink';
import { decodeImage } from '@/engines/image/decode';
import { targetDimensions } from '@/engines/image/dimensions';
import { resizeImage } from '@/engines/image/encode';
import { transformImage } from '@/engines/image/transform';
import type {
  ImageJob,
  ImageOutcome,
  ImagePreview,
  ReportStage,
  WorkerReply,
} from '@/engines/image/types';
import { toErrorCode } from '@/engines/shared/errors';

async function reply<T>(task: () => Promise<T>): Promise<WorkerReply<T>> {
  try {
    return { ok: true, value: await task() };
  } catch (error) {
    return { ok: false, code: toErrorCode(error) };
  }
}

const api = {
  async process(
    file: Blob,
    job: ImageJob,
    report: ReportStage,
  ): Promise<WorkerReply<ImageOutcome>> {
    const result = await reply(async () => {
      report(0.05, 'Opening image');
      return transformImage(await decodeImage(file, job.maxMegapixels), job, report);
    });
    return result.ok ? Comlink.transfer(result, [result.value.bytes]) : result;
  },

  /** A small upright copy for on-screen editing. It also covers HEIC, which browsers can't show. */
  async preview(
    file: Blob,
    maxEdge: number,
    maxMegapixels: number,
  ): Promise<WorkerReply<ImagePreview>> {
    const result = await reply(async () => {
      const { image } = await decodeImage(file, maxMegapixels);
      const { width, height } = image;
      const box = { kind: 'box', width: maxEdge, height: maxEdge, keepAspect: true } as const;
      const size = Math.max(width, height) > maxEdge ? targetDimensions(image, box) : image;
      const small = await resizeImage(image, size.width, size.height);
      return { bitmap: await createImageBitmap(small), width, height };
    });
    return result.ok ? Comlink.transfer(result, [result.value.bitmap]) : result;
  },
};

export type ImageWorkerApi = typeof api;

Comlink.expose(api);
