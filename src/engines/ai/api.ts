import { decodeImage } from '../image/decode';
import { withDpi } from '../image/dpi';
import { encodeImage, resizeImage } from '../image/encode';
import { flattenOnWhite, hasTransparency } from '../image/pixels';
import { transformImage } from '../image/transform';
import type { ImageOutcome } from '../image/types';
import { ToolError } from '../shared/errors';
import type { ReportStage } from '../shared/worker-client';
import { removeBackground } from './background';
import { enlarge } from './enlarge';
import { findFaces } from './faces';
import { cropWithFill, drawSheet, findCrown, frameHead, keepInside } from './id-photo';
import type { BackgroundJob, EnlargeJob, IdPhotoJob, IdPhotoOutcome } from './types';

const WHITE = [255, 255, 255] as const;
const SHEET_QUALITY = 95;

export async function changeBackground(
  file: Blob,
  { subject, fill, output }: BackgroundJob,
  report: ReportStage,
): Promise<ImageOutcome> {
  report(0, 'Opening image');
  const source = await decodeImage(file, output.maxMegapixels);
  const image = await removeBackground(source.image, subject, fill, report);
  report(0.85, 'Saving');
  return transformImage({ ...source, image }, output);
}

export async function enlargeImage(
  file: Blob,
  { scale, output }: EnlargeJob,
  report: ReportStage,
): Promise<ImageOutcome> {
  report(0, 'Opening image');
  const source = await decodeImage(file, output.maxMegapixels);
  const image = await enlarge(source.image, scale, output.maxMegapixels, report);
  report(0.97, 'Saving');
  const { width: sourceWidth, height: sourceHeight } = source.image;
  return { ...(await transformImage({ ...source, image }, output)), sourceWidth, sourceHeight };
}

export async function makeIdPhoto(
  file: Blob,
  job: IdPhotoJob,
  report: ReportStage,
): Promise<IdPhotoOutcome> {
  report(0, 'Opening image');
  const source = await decodeImage(file, job.output.maxMegapixels);
  const image = hasTransparency(source.image) ? flattenOnWhite(source.image) : source.image;
  const faces = await findFaces(image, report);
  const face = faces[0];
  if (!face) throw new ToolError('no-face');

  const cutout = job.fill && (await removeBackground(image, 'person', null, report));
  const wanted = frameHead(face, findCrown(cutout, face), job.width / job.height, job.headShare);
  const area = cutout ? wanted : keepInside(wanted, image);
  let photo = cropWithFill(cutout ?? image, area, job.fill ?? WHITE);
  if (job.fill) photo = placeOn(photo, job.fill);

  report(0.85, 'Saving');
  photo = await resizeImage(photo, job.width, job.height);
  const outcome = await transformImage({ ...source, image: photo }, job.output);
  const result: IdPhotoOutcome = {
    photo: { ...outcome, enlarged: area.height < job.height * 0.95 },
    faces: faces.filter(({ width }) => width > face.width / 3).length,
    cutShort: area.y + area.height > image.height * 1.005,
  };
  if (job.sheet) {
    const sheet = drawSheet(photo, job.dpi, job.sheet.copies, job.sheet.paper);
    const bytes = withDpi(await encodeImage(sheet, 'jpg', SHEET_QUALITY), 'jpg', job.dpi);
    result.sheet = { bytes, width: sheet.width, height: sheet.height };
  }
  return result;
}

/** Puts a cut-out on a plain colour. */
function placeOn({ data, width, height }: ImageData, fill: readonly number[]): ImageData {
  const output = new Uint8ClampedArray(data.length);
  for (let i = 0; i < data.length; i += 4) {
    const alpha = data[i + 3]! / 255;
    for (let c = 0; c < 3; c++) output[i + c] = data[i + c]! * alpha + fill[c]! * (1 - alpha);
    output[i + 3] = 255;
  }
  return new ImageData(output, width, height);
}
