import { resizeImage } from '../image/encode';
import type { Rect } from '../image/types';
import type { ReportStage } from '../shared/worker-client';
import { loadModel } from './session';
import { toPlanes } from './tensor';

const SIDE = 640;
const STRIDES = [8, 16, 32] as const;
const CONFIDENCE = 0.6;
const OVERLAP = 0.3;

export type Face = Rect & { score: number };

function overlap(a: Rect, b: Rect): number {
  const width = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const height = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  if (width <= 0 || height <= 0) return 0;
  const shared = width * height;
  return shared / (a.width * a.height + b.width * b.height - shared);
}

/** Turns the model's grids of numbers into faces, best first, without repeats. */
export function readFaces(outputs: Record<string, Float32Array>, side = SIDE): Face[] {
  const found: Face[] = [];
  for (const stride of STRIDES) {
    const columns = side / stride;
    const sure = outputs[`cls_${stride}`]!;
    const present = outputs[`obj_${stride}`]!;
    const box = outputs[`bbox_${stride}`]!;
    for (let i = 0; i < sure.length; i++) {
      const score = Math.sqrt(sure[i]! * present[i]!);
      if (score < CONFIDENCE) continue;
      const width = Math.exp(box[i * 4 + 2]!) * stride;
      const height = Math.exp(box[i * 4 + 3]!) * stride;
      const x = ((i % columns) + box[i * 4]!) * stride - width / 2;
      const y = (Math.floor(i / columns) + box[i * 4 + 1]!) * stride - height / 2;
      found.push({ x, y, width, height, score });
    }
  }
  found.sort((a, b) => b.score - a.score);
  const kept: Face[] = [];
  for (const face of found) {
    if (kept.every((other) => overlap(face, other) < OVERLAP)) kept.push(face);
  }
  return kept;
}

/** Faces in the picture, largest first. */
export async function findFaces(image: ImageData, report: ReportStage): Promise<Face[]> {
  const model = await loadModel('faces', report);
  report(0.1, 'Finding the face');
  const scale = SIDE / Math.max(image.width, image.height);
  const small = await resizeImage(
    image,
    Math.max(1, Math.round(image.width * scale)),
    Math.max(1, Math.round(image.height * scale)),
  );
  const square = new ImageData(SIDE, SIDE);
  for (let y = 0; y < small.height; y++) {
    const row = small.data.subarray(y * small.width * 4, (y + 1) * small.width * 4);
    square.data.set(row, y * SIDE * 4);
  }
  // This model was trained on blue, green, red.
  const outputs = await model.run(
    toPlanes(square, (value) => value, [2, 1, 0]),
    [1, 3, SIDE, SIDE],
  );
  return readFaces(outputs)
    .map((face) => ({
      ...face,
      x: face.x / scale,
      y: face.y / scale,
      width: face.width / scale,
      height: face.height / scale,
    }))
    .sort((a, b) => b.width * b.height - a.width * a.height);
}
