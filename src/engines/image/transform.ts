import { ToolError } from '../shared/errors';
import type { FileKind } from '../shared/file-type';
import type { ReportStage } from '../shared/worker-client';
import { fitToSize, rangeFromKB } from '../shared/fit-size';
import { targetDimensions } from './dimensions';
import { withDpi } from './dpi';
import { QUALITY_RANGE, encodeImage, resizeImage } from './encode';
import { cropPixels, flattenOnWhite, hasTransparency, orientPixels } from './pixels';
import type { ImageFormat, ImageJob, ImageOutcome } from './types';

const MIN_EDGE = 32;
const FORMAT_NAMES: Record<ImageFormat, string> = {
  jpg: 'JPG',
  png: 'PNG',
  webp: 'WEBP',
  avif: 'AVIF',
};

export type Source = { image: ImageData; kind: FileKind; bytes: ArrayBuffer };

function isImageFormat(kind: FileKind): kind is ImageFormat {
  return kind in FORMAT_NAMES;
}

function chooseFormat(job: ImageJob, source: Source, transparent: boolean): ImageFormat {
  if (job.format === 'auto') return transparent ? 'webp' : 'jpg';
  if (job.format !== 'original') return job.format;
  if (isImageFormat(source.kind)) return source.kind;
  return transparent ? 'png' : 'jpg';
}

/** Everything after decoding. It needs no browser APIs beyond ImageData, so it is unit-tested. */
export async function transformImage(
  source: Source,
  job: ImageJob,
  report: ReportStage = () => {},
): Promise<ImageOutcome> {
  let image = orientPixels(source.image, job.rotate ?? 0, !!job.flipX, !!job.flipY);
  if (job.crop) image = cropPixels(image, job.crop);
  if (job.resize) {
    const size = targetDimensions(image, job.resize);
    if ((size.width * size.height) / 1e6 > job.maxMegapixels)
      throw new ToolError('output-too-large');
    report(0.3, 'Resizing');
    image = await resizeImage(image, size.width, size.height);
  }

  const transparent = hasTransparency(image);
  const format = chooseFormat(job, source, transparent);
  const flattened = format === 'jpg' && transparent;
  if (flattened) image = flattenOnWhite(image);

  const base = {
    format,
    sourceWidth: source.image.width,
    sourceHeight: source.image.height,
    flattened,
  };
  const unedited = image === source.image && !job.dpi;
  const range = job.target && rangeFromKB(job.target.maxKB, job.target.minKB);
  const original: ImageOutcome = {
    ...base,
    bytes: source.bytes,
    width: image.width,
    height: image.height,
    shrunk: false,
    unchanged: true,
    fit: range && 'met',
  };
  const mayKeep = job.keepIfSmaller && unedited && format === source.kind;
  const originalSize = source.bytes.byteLength;
  if (mayKeep && range && originalSize <= range.maxBytes && originalSize >= range.minBytes) {
    return original;
  }

  const finish = (bytes: ArrayBuffer) => (job.dpi ? withDpi(bytes, format, job.dpi) : bytes);
  report(0.4, `Encoding ${FORMAT_NAMES[format]}`);

  if (!range) {
    const bytes = finish(await encodeImage(image, format, job.quality, job.optimisePng));
    if (mayKeep && bytes.byteLength >= originalSize) return original;
    return {
      ...base,
      bytes,
      width: image.width,
      height: image.height,
      shrunk: false,
      unchanged: false,
    };
  }

  let scaled = { scale: 1, image };
  const fit = await fitToSize({
    range,
    minQuality: QUALITY_RANGE[format].min,
    maxQuality: QUALITY_RANGE[format].max,
    lossless: format === 'png',
    minScale: Math.min(1, MIN_EDGE / Math.min(image.width, image.height)),
    onAttempt: (attempt) => report(0.4 + 0.55 * (1 - 0.8 ** attempt), 'Finding the best quality'),
    encode: async (scale, quality) => {
      if (scaled.scale !== scale) {
        const size = targetDimensions(image, { kind: 'percent', percent: scale * 100 });
        scaled = { scale, image: await resizeImage(image, size.width, size.height) };
      }
      return finish(await encodeImage(scaled.image, format, quality, job.optimisePng));
    },
  });
  return {
    ...base,
    bytes: fit.bytes,
    width: scaled.image.width,
    height: scaled.image.height,
    fit: fit.outcome,
    shrunk: fit.scale < 1,
    unchanged: false,
  };
}
