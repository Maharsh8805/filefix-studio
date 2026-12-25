import { ToolError } from '../shared/errors';
import type { ReportStage } from '../shared/worker-client';
import { decodeImage } from './decode';
import { resizeImage } from './encode';
import { type Colour, flattenOn, hasTransparency, pasteOnto, plainImage } from './pixels';
import { transformImage } from './transform';
import type { ImageOutcome, JoinJob } from './types';

type Size = { width: number; height: number };
type Place = Size & { x: number; y: number };

/** WEBP stops at 16,383 pixels, and many programs struggle with longer pictures anyway. */
const LONGEST_EDGE = 16_000;

/** Where each picture goes. The gap is a share of the shared side, so it looks the same at any size. */
export function joinLayout(
  sizes: Size[],
  { direction, match, gap }: Pick<JoinJob, 'direction' | 'match' | 'gap'>,
  maxMegapixels: number,
): Size & { places: Place[]; limited: boolean } {
  const row = direction === 'row';
  const turned = (size: Size) => (row ? size : { width: size.height, height: size.width });
  const across = Math.max(...sizes.map((size) => turned(size).height));
  const boxes = sizes.map((size) => {
    const box = turned(size);
    const scale = match ? across / box.height : 1;
    return { width: box.width * scale, height: box.height * scale };
  });
  const space = gap * across;
  const along = boxes.reduce((sum, box) => sum + box.width, space * (boxes.length - 1));
  const scale = Math.min(
    1,
    LONGEST_EDGE / Math.max(along, across),
    Math.sqrt((maxMegapixels * 1e6) / (along * across)),
  );
  const px = (value: number) => Math.max(1, Math.floor(value * scale));
  const height = px(across);
  let next = 0;
  const places = boxes.map((box) => {
    const place = { width: px(box.width), height: px(box.height), x: next, y: 0 };
    place.y = Math.floor((height - place.height) / 2);
    next += place.width + Math.floor(space * scale);
    return place;
  });
  const width = next - Math.floor(space * scale);
  const limited = scale < 1;
  if (row) return { width, height, places, limited };
  return {
    width: height,
    height: width,
    places: places.map((place) => ({ ...turned(place), x: place.y, y: place.x })),
    limited,
  };
}

const parseColour = (hex: string) =>
  [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)) as unknown as Colour;

export async function joinImages(
  files: File[],
  job: JoinJob,
  report: ReportStage,
): Promise<ImageOutcome & { limited: boolean }> {
  const open = (file: File) =>
    decodeImage(file, job.maxMegapixels).then(
      ({ image }) => image,
      (error: unknown) => {
        throw error instanceof ToolError ? new ToolError(error.code, file.name) : error;
      },
    );
  const sizes: Size[] = [];
  /** Pictures stay in memory only while they fit together. The rest are opened again later. */
  const opened: (ImageData | undefined)[] = [];
  let pixels = 0;
  for (const [index, file] of files.entries()) {
    report((0.3 * index) / files.length, `Opening image ${index + 1} of ${files.length}`);
    const image = await open(file);
    pixels += image.width * image.height;
    sizes.push({ width: image.width, height: image.height });
    opened.push(pixels <= job.maxMegapixels * 1e6 ? image : undefined);
  }

  const colour = parseColour(job.colour);
  const { width, height, places, limited } = joinLayout(sizes, job, job.maxMegapixels);
  const joined = plainImage(width, height, colour);
  for (const [index, file] of files.entries()) {
    report(0.3 + (0.3 * index) / files.length, 'Joining images');
    const place = places[index]!;
    let image = await resizeImage(opened[index] ?? (await open(file)), place.width, place.height);
    opened[index] = undefined;
    if (hasTransparency(image)) image = flattenOn(image, colour);
    pasteOnto(joined, image, place.x, place.y);
  }

  const { format, target, maxMegapixels } = job;
  const outcome = await transformImage(
    { image: joined, kind: 'png', bytes: new ArrayBuffer(0) },
    { format, quality: 92, target, maxMegapixels },
    (ratio, stage) => report(0.6 + 0.4 * ratio, stage),
  );
  return { ...outcome, limited };
}
