import type { Size } from '../image/dimensions';
import type { Rect } from '../image/types';
import { ToolError } from '../shared/errors';
import type { Colour } from './matte';

/** Hair above the face box, as a share of its height, when there is no cut-out to measure. */
const USUAL_HAIR = 0.25;
const MOST_HAIR = 0.8;
/** How much of the free space goes above the head. */
const ABOVE = 0.4;

/** The top of the head, found by following the cut-out upwards from the middle of the face. */
export function findCrown(cutout: ImageData | null, face: Rect): number {
  const usual = face.y - face.height * USUAL_HAIR;
  if (!cutout) return usual;
  const from = Math.max(0, Math.round(face.x + face.width * 0.3));
  const to = Math.min(cutout.width, Math.round(face.x + face.width * 0.7));
  const highest = Math.max(0, Math.round(face.y - face.height * MOST_HAIR));
  let crown = Math.round(face.y + face.height / 2);
  for (let y = crown; y >= highest; y--) {
    let solid = 0;
    for (let x = from; x < to; x++) if (cutout.data[(y * cutout.width + x) * 4 + 3]! > 127) solid++;
    if (solid < (to - from) * 0.3) return y + 1;
    crown = y;
  }
  return crown;
}

/** The area to keep so that the head, from chin to crown, fills the given share of the height. */
export function frameHead(face: Rect, crown: number, ratio: number, headShare: number): Rect {
  const head = face.y + face.height - crown;
  const height = head / headShare;
  const width = height * ratio;
  return {
    x: face.x + face.width / 2 - width / 2,
    y: crown - (height - head) * ABOVE,
    width,
    height,
  };
}

/** Shrinks and moves an area so that it lies inside the picture, keeping its shape. */
export function keepInside(rect: Rect, image: Size): Rect {
  const scale = Math.min(1, image.width / rect.width, image.height / rect.height);
  const width = rect.width * scale;
  const height = rect.height * scale;
  const x = rect.x + (rect.width - width) / 2;
  const y = rect.y + (rect.height - height) * ABOVE;
  return {
    x: Math.min(Math.max(0, x), image.width - width),
    y: Math.min(Math.max(0, y), image.height - height),
    width,
    height,
  };
}

/** Like cropping, but the area may reach past the picture. The rest gets the background colour. */
export function cropWithFill(image: ImageData, rect: Rect, fill: Colour): ImageData {
  const left = Math.round(rect.x);
  const top = Math.round(rect.y);
  const width = Math.max(1, Math.round(rect.width));
  const height = Math.max(1, Math.round(rect.height));
  const output = new ImageData(width, height);
  for (let i = 0; i < output.data.length; i += 4) output.data.set([...fill, 255], i);
  const from = Math.max(0, left);
  const to = Math.min(image.width, left + width);
  if (to <= from) return output;
  for (let y = Math.max(0, top); y < Math.min(image.height, top + height); y++) {
    const row = image.data.subarray((y * image.width + from) * 4, (y * image.width + to) * 4);
    output.data.set(row, ((y - top) * width + from - left) * 4);
  }
  return output;
}

export const PAPERS = {
  '4x6': { width: 101.6, height: 152.4 },
  a4: { width: 210, height: 297 },
} as const;
export type Paper = keyof typeof PAPERS;
const GAP_MM = 2;

/** Arranges copies in a grid on the paper, turning the paper if that fits better. All in mm. */
export function planSheet(photo: Size, copies: number, paper: Paper) {
  const { width: short, height: long } = PAPERS[paper];
  const plans = [
    { width: short, height: long },
    { width: long, height: short },
  ].flatMap((page) =>
    Array.from({ length: copies }, (_, i) => i + 1)
      .filter((columns) => copies % columns === 0)
      .map((columns) => {
        const rows = copies / columns;
        const spareX = page.width - columns * photo.width - (columns - 1) * GAP_MM;
        const spareY = page.height - rows * photo.height - (rows - 1) * GAP_MM;
        return { page, columns, rows, spareX, spareY };
      }),
  );
  const best = plans
    .filter(({ spareX, spareY }) => Math.min(spareX, spareY) >= 2 * GAP_MM)
    .sort((a, b) => Math.min(b.spareX, b.spareY) - Math.min(a.spareX, a.spareY))[0];
  if (!best) throw new ToolError('sheet-too-small');
  const { page, columns, rows, spareX, spareY } = best;
  const places = Array.from({ length: copies }, (_, i) => ({
    x: spareX / 2 + (i % columns) * (photo.width + GAP_MM),
    y: spareY / 2 + Math.floor(i / columns) * (photo.height + GAP_MM),
  }));
  return { page, columns, rows, places };
}

const CUT_LINE = 0xffc8c8c8;

export function drawSheet(photo: ImageData, dpi: number, copies: number, paper: Paper): ImageData {
  const mm = 25.4 / dpi;
  const size = { width: photo.width * mm, height: photo.height * mm };
  const { page, places } = planSheet(size, copies, paper);
  const width = Math.round(page.width / mm);
  const height = Math.round(page.height / mm);
  const sheet = new Uint32Array(width * height).fill(0xffffffff);
  const pixels = new Uint32Array(photo.data.buffer, photo.data.byteOffset, photo.data.length / 4);
  for (const place of places) {
    const x = Math.round(place.x / mm);
    const y = Math.round(place.y / mm);
    // A thin grey line to cut along, just outside the photo.
    for (const row of [y - 1, y + photo.height]) {
      sheet.fill(CUT_LINE, row * width + x - 1, row * width + x + photo.width + 1);
    }
    for (let row = 0; row < photo.height; row++) {
      const start = (y + row) * width + x;
      sheet[start - 1] = CUT_LINE;
      sheet[start + photo.width] = CUT_LINE;
      sheet.set(pixels.subarray(row * photo.width, (row + 1) * photo.width), start);
    }
  }
  return new ImageData(new Uint8ClampedArray(sheet.buffer), width, height);
}
