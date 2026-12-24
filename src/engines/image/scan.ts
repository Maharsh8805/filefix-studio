import { targetDimensions } from './dimensions';
import { resizeImage } from './encode';
import { findPageCorners, type Point, type Quad } from './page-corners';
import { cleanPaper } from './signature';

/** On a page, corners are shares of the width and height, from 0 to 1. */
export type PageShape = 'auto' | 'a4' | 'letter';
export type ScanLook = 'clean' | 'grey' | 'colour' | 'original';

const SEARCH_EDGE = 480;
/** Trims a sliver when the page was found automatically, so no table shows along the edge. */
const TRIM = 0.004;
/** A4 at 300 DPI. More detail than this only makes the file larger. */
const LONGEST_SIDE = 3508;
const SHAPES = { a4: 297 / 210, letter: 11 / 8.5 };

export const WHOLE: Quad = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 1, y: 1 },
  { x: 0, y: 1 },
];

export async function locatePage(image: ImageData): Promise<Quad | null> {
  const box = { kind: 'box', width: SEARCH_EDGE, height: SEARCH_EDGE, keepAspect: true } as const;
  const size = targetDimensions(image, box);
  const quad = findPageCorners(await resizeImage(image, size.width, size.height));
  if (!quad) return null;
  const middle = { x: 0, y: 0 };
  for (const { x, y } of quad) {
    middle.x += x / 4;
    middle.y += y / 4;
  }
  return quad.map(({ x, y }) => ({
    x: (x + (middle.x - x) * TRIM * 2) / size.width,
    y: (y + (middle.y - y) * TRIM * 2) / size.height,
  })) as Quad;
}

/** The eight numbers that map a unit square onto four points, as seen in perspective. */
function squareToQuad([p0, p1, p2, p3]: Quad) {
  const [dx1, dx2, dx3] = [p1.x - p2.x, p3.x - p2.x, p0.x - p1.x + p2.x - p3.x];
  const [dy1, dy2, dy3] = [p1.y - p2.y, p3.y - p2.y, p0.y - p1.y + p2.y - p3.y];
  const base = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / base;
  const h = (dx1 * dy3 - dx3 * dy1) / base;
  return {
    a: p1.x - p0.x + g * p1.x,
    b: p3.x - p0.x + h * p3.x,
    c: p0.x,
    d: p1.y - p0.y + g * p1.y,
    e: p3.y - p0.y + h * p3.y,
    f: p0.y,
    g,
    h,
  };
}

export function flatSize(quad: Quad, shape: PageShape) {
  const between = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
  let width = Math.max(between(quad[0], quad[1]), between(quad[3], quad[2]));
  let height = Math.max(between(quad[0], quad[3]), between(quad[1], quad[2]));
  if (shape !== 'auto') {
    const ratio = SHAPES[shape];
    const long = Math.max(width, height);
    [width, height] = height >= width ? [long / ratio, long] : [long, long / ratio];
  }
  const scale = Math.min(1, LONGEST_SIDE / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/** Straightens the part of the picture inside four corners, given in pixels. */
export function flattenPage(image: ImageData, quad: Quad, shape: PageShape): ImageData {
  const { width, height } = flatSize(quad, shape);
  const { a, b, c, d, e, f, g, h } = squareToQuad(quad);
  const { data } = image;
  const output = new ImageData(width, height);
  for (let y = 0; y < height; y++) {
    const v = (y + 0.5) / height;
    for (let x = 0; x < width; x++) {
      const u = (x + 0.5) / width;
      const depth = g * u + h * v + 1;
      const sx = Math.min(image.width - 1, Math.max(0, (a * u + b * v + c) / depth - 0.5));
      const sy = Math.min(image.height - 1, Math.max(0, (d * u + e * v + f) / depth - 0.5));
      const left = Math.floor(sx);
      const top = Math.floor(sy);
      const right = Math.min(image.width - 1, left + 1);
      const bottom = Math.min(image.height - 1, top + 1);
      const [px, py] = [sx - left, sy - top];
      const to = (y * width + x) * 4;
      for (let k = 0; k < 3; k++) {
        const upper =
          data[(top * image.width + left) * 4 + k]! * (1 - px) +
          data[(top * image.width + right) * 4 + k]! * px;
        const lower =
          data[(bottom * image.width + left) * 4 + k]! * (1 - px) +
          data[(bottom * image.width + right) * 4 + k]! * px;
        output.data[to + k] = upper * (1 - py) + lower * py;
      }
      output.data[to + 3] = 255;
    }
  }
  return output;
}

function toGrey(image: ImageData): ImageData {
  const data = new Uint8ClampedArray(image.data);
  for (let i = 0; i < data.length; i += 4) {
    data.fill(0.299 * data[i]! + 0.587 * data[i + 1]! + 0.114 * data[i + 2]!, i, i + 3);
  }
  return new ImageData(data, image.width, image.height);
}

export function finishPage(image: ImageData, look: ScanLook): ImageData {
  if (look === 'original') return image;
  // Colour only evens out the light. Photos on the page keep their dark areas.
  if (look === 'colour')
    return cleanPaper(image, { paper: 0.97, black: 0, darkestPaper: 0.6, reach: 4 });
  const cleaned = cleanPaper(image, { paper: 0.86, black: 0.2, darkestPaper: 0.3, reach: 1 });
  return look === 'grey' ? toGrey(cleaned) : cleaned;
}
