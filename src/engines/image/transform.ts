import { ToolError } from '../shared/errors';
import type { FileKind } from '../shared/file-type';
import type { ReportStage } from '../shared/worker-client';
import { fitToSize, rangeFromKB } from '../shared/fit-size';
import { centredRect } from './crop-rect';
import { targetDimensions } from './dimensions';
import { withDpi } from './dpi';
import { READABLE, addedStripHeight, placeBelow, type DrawStrip } from './label';
import type { Quad } from './page-corners';
import { QUALITY_RANGE, encodeImage, resizeImage } from './encode';
import { padToSize } from './pad';
import { cropPixels, flattenOnWhite, hasTransparency, orientPixels, placeOnWhite } from './pixels';
import { cleanPaper, findInk } from './signature';
import type { ImageFormat, ImageJob, ImageOutcome, ResizeJob } from './types';

const MIN_EDGE = 32;
/** With fixed dimensions, quality is the only thing left to lower, so it may go further down. */
const FIXED_SIZE_MIN_QUALITY = 20;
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

async function resizeTo(image: ImageData, job: ResizeJob, maxMegapixels: number) {
  const exact = job.kind === 'frame';
  const size = job.kind === 'frame' ? job : targetDimensions(image, job);
  if ((size.width * size.height) / 1e6 > maxMegapixels) throw new ToolError('output-too-large');
  if (job.kind === 'frame' && job.fit === 'cover') {
    image = cropPixels(image, centredRect(image, job.width / job.height));
  }
  const inner =
    job.kind === 'frame' && job.fit === 'contain'
      ? targetDimensions(image, { ...job, kind: 'box', keepAspect: true })
      : size;
  const enlarged = exact && (inner.width > image.width || inner.height > image.height);
  image = await resizeImage(image, inner.width, inner.height);
  if (job.kind === 'frame' && job.fit === 'contain') {
    if (hasTransparency(image)) image = flattenOnWhite(image);
    image = placeOnWhite(image, job.width, job.height);
  }
  return { image, enlarged };
}

/** Everything after decoding. It needs no browser APIs beyond ImageData, so it is unit-tested. */
export async function transformImage(
  source: Source,
  job: ImageJob,
  report: ReportStage = () => {},
  draw?: DrawStrip,
): Promise<ImageOutcome> {
  let image = orientPixels(source.image, job.rotate ?? 0, !!job.flipX, !!job.flipY);
  if (job.crop) image = cropPixels(image, job.crop);
  let noPage = false;
  if (job.scan) {
    const { locatePage, flattenPage, finishPage, WHOLE } = await import('./scan');
    if (hasTransparency(image)) image = flattenOnWhite(image);
    report(0.15, 'Straightening the page');
    const found = job.scan.corners ?? (await locatePage(image));
    noPage = !found;
    const { width, height } = image;
    const quad = (found ?? WHOLE).map(({ x, y }) => ({ x: x * width, y: y * height })) as Quad;
    image = flattenPage(image, quad, job.scan.shape);
    report(0.3, 'Cleaning the page');
    image = finishPage(image, job.scan.look);
  }
  let noInk = false;
  if (job.signature) {
    report(0.2, 'Cleaning the background');
    if (hasTransparency(image)) image = flattenOnWhite(image);
    const cleaned = cleanPaper(image);
    const ink = findInk(cleaned);
    noInk = !ink;
    if (job.signature.clean) image = cleaned;
    if (job.signature.trim && ink) image = cropPixels(image, ink);
  }
  let enlarged = false;
  if (job.resize) {
    report(0.3, 'Resizing');
    ({ image, enlarged } = await resizeTo(image, job.resize, job.maxMegapixels));
  }

  let letters = Infinity;
  if (job.label && draw) {
    const { lines, height = addedStripHeight(image.height, lines.length) } = job.label;
    if (hasTransparency(image)) image = flattenOnWhite(image);
    const drawn = await draw(image.width, height, lines);
    image = placeBelow(image, drawn.strip);
    letters = drawn.letters;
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
    enlarged,
    noInk,
    noPage,
    tinyLabel: letters < READABLE,
    padded: false,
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
    minQuality: job.keepSize ? FIXED_SIZE_MIN_QUALITY : QUALITY_RANGE[format].min,
    maxQuality: range.minBytes > 0 ? 100 : QUALITY_RANGE[format].max,
    lossless: format === 'png',
    minScale: job.keepSize ? 1 : Math.min(1, MIN_EDGE / Math.min(image.width, image.height)),
    onAttempt: (attempt) => report(0.4 + 0.55 * (1 - 0.8 ** attempt), 'Finding the best quality'),
    encode: async (scale, quality) => {
      if (scaled.scale !== scale) {
        const size = targetDimensions(image, { kind: 'percent', percent: scale * 100 });
        scaled = { scale, image: await resizeImage(image, size.width, size.height) };
      }
      return finish(await encodeImage(scaled.image, format, quality, job.optimisePng));
    },
  });
  const bytes =
    fit.outcome === 'too-small' ? padToSize(fit.bytes, format, range.minBytes) : fit.bytes;
  const padded = bytes !== fit.bytes && bytes.byteLength <= range.maxBytes;
  return {
    ...base,
    bytes: padded ? bytes : fit.bytes,
    padded,
    width: scaled.image.width,
    height: scaled.image.height,
    fit: padded ? 'met' : fit.outcome,
    shrunk: fit.scale < 1,
    tinyLabel: letters * fit.scale < READABLE,
    unchanged: false,
  };
}
