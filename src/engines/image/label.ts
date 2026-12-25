import { ToolError } from '../shared/errors';

/** Share of the finished picture that each line of writing takes. */
const LINE_SHARE = 0.085;
const FONT = '"Arial", "Noto Sans", "Nirmala UI", system-ui, sans-serif';
/** Below this many pixels, letters are hard to read. */
export const READABLE = 10;

/** The height of the strip inside a finished picture of this height. */
export function stripHeight(totalHeight: number, lines: number): number {
  return Math.max(1, Math.round(totalHeight * LINE_SHARE * lines));
}

/** The height of a strip to add below a picture that keeps all of its own height. */
export function addedStripHeight(pictureHeight: number, lines: number): number {
  return Math.max(1, Math.round((pictureHeight * LINE_SHARE * lines) / (1 - LINE_SHARE * lines)));
}

/** Both pictures must have the same width. */
export function placeBelow(image: ImageData, strip: ImageData): ImageData {
  const data = new Uint8ClampedArray(image.data.length + strip.data.length);
  data.set(image.data);
  data.set(strip.data, image.data.length);
  return new ImageData(data, image.width, image.height + strip.height);
}

/**
 * Black writing on white, as large as fits. `letters` is the size of the smallest line.
 * Runs on the page, because workers can't draw text in Safari before 16.4.
 */
export function drawStrip(
  width: number,
  height: number,
  lines: string[],
): { strip: ImageData; letters: number } {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new ToolError('unsupported-browser');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, width, height);
  context.fillStyle = '#000';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  const lineHeight = height / lines.length;
  let letters = Infinity;
  lines.forEach((line, index) => {
    const largest = lineHeight * 0.74;
    context.font = `bold ${largest}px ${FONT}`;
    const size = Math.min(largest, (largest * width * 0.94) / context.measureText(line).width);
    letters = Math.min(letters, size);
    context.font = `bold ${size}px ${FONT}`;
    context.fillText(line, width / 2, lineHeight * (index + 0.53));
  });
  return { strip: context.getImageData(0, 0, width, height), letters };
}

export type DrawStrip = (
  ...values: Parameters<typeof drawStrip>
) => ReturnType<typeof drawStrip> | Promise<ReturnType<typeof drawStrip>>;
