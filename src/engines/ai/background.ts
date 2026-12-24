import { resizeImage } from '../image/encode';
import { flattenOnWhite, hasTransparency } from '../image/pixels';
import { ToolError } from '../shared/errors';
import type { ReportStage } from '../shared/worker-client';
import { cutOut, type Colour, type Plane } from './matte';
import { loadModel } from './session';
import { toPlanes } from './tensor';

export type Subject = 'person' | 'object';

const MEAN = [0.485, 0.456, 0.406];
const DEVIATION = [0.229, 0.224, 0.225];
const OBJECT_SIDE = 320;
const PERSON_SHORT_SIDE = 512;
const PERSON_LONG_SIDE = 1024;

/** MODNet needs sides that divide by 32, and works best with the shorter one at about 512. */
export function personSize({ width, height }: { width: number; height: number }) {
  const scale = Math.min(
    PERSON_SHORT_SIDE / Math.min(width, height),
    PERSON_LONG_SIDE / Math.max(width, height),
  );
  const side = (length: number) => Math.max(32, Math.round((length * scale) / 32) * 32);
  return { width: side(width), height: side(height) };
}

async function findSubject(
  image: ImageData,
  subject: Subject,
  report: ReportStage,
): Promise<{ small: ImageData; mask: Plane }> {
  if (subject === 'person') {
    const model = await loadModel('people', report);
    const { width, height } = personSize(image);
    const small = await resizeImage(image, width, height);
    report(0.3, 'Finding the person');
    const input = toPlanes(small, (value) => value / 127.5 - 1);
    const { output } = await model.run(input, [1, 3, height, width]);
    return { small, mask: { data: output!, width, height } };
  }
  const model = await loadModel('objects', report);
  const small = await resizeImage(image, OBJECT_SIDE, OBJECT_SIDE);
  report(0.3, 'Finding the subject');
  const input = toPlanes(small, (value, c) => (value / 255 - MEAN[c]!) / DEVIATION[c]!);
  const outputs = await model.run(input, [1, 3, OBJECT_SIDE, OBJECT_SIDE]);
  const raw = outputs['1959']!;
  let [low, high] = [Infinity, -Infinity];
  for (const value of raw) {
    low = Math.min(low, value);
    high = Math.max(high, value);
  }
  const data = raw.map((value) => (value - low) / Math.max(1e-6, high - low));
  return { small, mask: { data, width: OBJECT_SIDE, height: OBJECT_SIDE } };
}

/** Removes what is behind the subject. Fill is the new background, or null for transparent. */
export async function removeBackground(
  source: ImageData,
  subject: Subject,
  fill: Colour | null,
  report: ReportStage,
): Promise<ImageData> {
  const image = hasTransparency(source) ? flattenOnWhite(source) : source;
  const { small, mask } = await findSubject(image, subject, report);
  report(0.7, 'Cutting out');
  const result = cutOut(image, small, mask, fill);
  if (result.coverage < 0.005) throw new ToolError('no-subject');
  return result.image;
}
