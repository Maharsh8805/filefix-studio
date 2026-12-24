import type { Rect, Rotation } from './types';

const words = (image: ImageData) =>
  new Uint32Array(image.data.buffer, image.data.byteOffset, image.width * image.height);

function fromWords(pixels: Uint32Array<ArrayBuffer>, width: number, height: number): ImageData {
  return new ImageData(new Uint8ClampedArray(pixels.buffer), width, height);
}

export function cropPixels(image: ImageData, rect: Rect): ImageData {
  const x = Math.min(Math.max(0, Math.round(rect.x)), image.width - 1);
  const y = Math.min(Math.max(0, Math.round(rect.y)), image.height - 1);
  const width = Math.max(1, Math.min(Math.round(rect.width), image.width - x));
  const height = Math.max(1, Math.min(Math.round(rect.height), image.height - y));
  const source = words(image);
  const output = new Uint32Array(width * height);
  for (let row = 0; row < height; row++) {
    const start = (y + row) * image.width + x;
    output.set(source.subarray(start, start + width), row * width);
  }
  return fromWords(output, width, height);
}

/** Centres the image on a white background of the given size. */
export function placeOnWhite(image: ImageData, width: number, height: number): ImageData {
  if (image.width === width && image.height === height) return image;
  const output = new Uint32Array(width * height).fill(0xffffffff);
  const source = words(image);
  const x = Math.floor((width - image.width) / 2);
  const y = Math.floor((height - image.height) / 2);
  for (let row = 0; row < image.height; row++) {
    const start = row * image.width;
    output.set(source.subarray(start, start + image.width), (y + row) * width + x);
  }
  return fromWords(output, width, height);
}

/** Rotates clockwise, then flips. */
export function orientPixels(
  image: ImageData,
  rotate: Rotation,
  flipX: boolean,
  flipY: boolean,
): ImageData {
  if (rotate === 0 && !flipX && !flipY) return image;
  const { width: w, height: h } = image;
  const sideways = rotate === 90 || rotate === 270;
  const width = sideways ? h : w;
  const height = sideways ? w : h;
  const source = words(image);
  const output = new Uint32Array(w * h);
  for (let y = 0; y < height; y++) {
    const ry = flipY ? height - 1 - y : y;
    for (let x = 0; x < width; x++) {
      const rx = flipX ? width - 1 - x : x;
      let sx = rx;
      let sy = ry;
      if (rotate === 90) [sx, sy] = [ry, h - 1 - rx];
      else if (rotate === 180) [sx, sy] = [w - 1 - rx, h - 1 - ry];
      else if (rotate === 270) [sx, sy] = [w - 1 - ry, rx];
      output[y * width + x] = source[sy * w + sx]!;
    }
  }
  return fromWords(output, width, height);
}

export function hasTransparency(image: ImageData): boolean {
  const { data } = image;
  for (let i = 3; i < data.length; i += 4) if (data[i] !== 255) return true;
  return false;
}

/** Places the image on white, for formats without transparency. */
export function flattenOnWhite(image: ImageData): ImageData {
  const data = new Uint8ClampedArray(image.data);
  for (let i = 0; i < data.length; i += 4) {
    const alpha = data[i + 3]! / 255;
    for (let c = i; c < i + 3; c++) data[c] = data[c]! * alpha + 255 * (1 - alpha);
    data[i + 3] = 255;
  }
  return new ImageData(data, image.width, image.height);
}
