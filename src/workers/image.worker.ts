import * as Comlink from 'comlink';
import { decodeImage } from '@/engines/image/decode';
import { readDpi } from '@/engines/image/dpi';
import { targetDimensions } from '@/engines/image/dimensions';
import { resizeImage } from '@/engines/image/encode';
import { readJpegInfo } from '@/engines/image/jpeg-info';
import type { DrawStrip } from '@/engines/image/label';
import type { Quad } from '@/engines/image/page-corners';
import { transformImage } from '@/engines/image/transform';
import type {
  ImageFacts,
  ImageJob,
  ImageOutcome,
  ImagePreview,
  JoinJob,
} from '@/engines/image/types';
import { toReply, type ReportStage, type WorkerReply } from '@/engines/shared/worker-client';

const api = {
  async process(
    file: Blob,
    job: ImageJob,
    report: ReportStage,
    draw: DrawStrip,
  ): Promise<WorkerReply<ImageOutcome>> {
    const result = await toReply(async () => {
      report(0.05, 'Opening image');
      return transformImage(await decodeImage(file, job.maxMegapixels), job, report, draw);
    });
    return result.ok ? Comlink.transfer(result, [result.value.bytes]) : result;
  },

  async join(files: File[], job: JoinJob, report: ReportStage) {
    const result = await toReply(async () => {
      const { joinImages } = await import('@/engines/image/join');
      return joinImages(files, job, report);
    });
    return result.ok ? Comlink.transfer(result, [result.value.bytes]) : result;
  },

  /** Opens the whole image, so a damaged file is reported rather than passed. */
  inspect(file: Blob, maxMegapixels: number): Promise<WorkerReply<ImageFacts>> {
    return toReply(async () => {
      const { image, kind, bytes } = await decodeImage(file, maxMegapixels);
      const data = new Uint8Array(bytes);
      const orientation = kind === 'jpg' ? (readJpegInfo(data)?.orientation ?? 1) : 1;
      const { width, height } = image;
      return { kind, width, height, dpi: readDpi(data, kind), sideways: orientation !== 1 };
    });
  },

  /** The corners of a photographed page, or null if none stands out. */
  findPage(file: Blob, maxMegapixels: number): Promise<WorkerReply<Quad | null>> {
    return toReply(async () => {
      const [{ image }, { locatePage }] = await Promise.all([
        decodeImage(file, maxMegapixels),
        import('@/engines/image/scan'),
      ]);
      return locatePage(image);
    });
  },

  /** A small upright copy for on-screen editing. It also covers HEIC, which browsers can't show. */
  async preview(
    file: Blob,
    maxEdge: number,
    maxMegapixels: number,
  ): Promise<WorkerReply<ImagePreview>> {
    const result = await toReply(async () => {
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
