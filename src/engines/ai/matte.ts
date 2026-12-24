/** One number for each pixel. */
export type Plane = { data: Float32Array; width: number; height: number };
export type Colour = readonly [number, number, number];

/** Averages each value with its neighbours, in time that doesn't depend on the radius. */
export function boxBlur({ data, width, height }: Plane, radius: number): Plane {
  const pass = (source: Float32Array, w: number, h: number) => {
    // Writes the result turned on its side, so running it twice covers both directions.
    const output = new Float32Array(source.length);
    for (let y = 0; y < h; y++) {
      const row = y * w;
      let sum = 0;
      for (let x = 0; x < Math.min(radius, w); x++) sum += source[row + x]!;
      for (let x = 0; x < w; x++) {
        if (x + radius < w) sum += source[row + x + radius]!;
        if (x - radius - 1 >= 0) sum -= source[row + x - radius - 1]!;
        const count = Math.min(w - 1, x + radius) - Math.max(0, x - radius) + 1;
        output[x * h + y] = sum / count;
      }
    }
    return output;
  };
  return { data: pass(pass(data, width, height), height, width), width, height };
}

const combine = (a: Plane, b: Plane, mix: (a: number, b: number) => number): Plane => ({
  ...a,
  data: a.data.map((value, i) => mix(value, b.data[i]!)),
});

function channelOf({ data, width, height }: ImageData, channel: number): Plane {
  const plane = new Float32Array(width * height);
  for (let i = 0; i < plane.length; i++) plane[i] = data[i * 4 + channel]! / 255;
  return { data: plane, width, height };
}

function brightness({ data, width, height }: ImageData): Plane {
  const plane = new Float32Array(width * height);
  for (let i = 0; i < plane.length; i++) {
    const at = i * 4;
    plane[i] = (0.299 * data[at]! + 0.587 * data[at + 1]! + 0.114 * data[at + 2]!) / 255;
  }
  return { data: plane, width, height };
}

const EDGE_RADIUS = 3;
const EDGE_DETAIL = 4e-4;
const COLOUR_RADIUS = 8;

/**
 * Lines the edge of a small mask up with the picture (a guided filter), and works out what colour
 * the subject and the background have near each point. All planes have the size of the mask.
 */
function analyse(small: ImageData, mask: Plane) {
  const guide = brightness(small);
  const blur = (plane: Plane) => boxBlur(plane, EDGE_RADIUS);
  const times = (a: Plane, b: Plane) => combine(a, b, (x, y) => x * y);
  const guideMean = blur(guide);
  const maskMean = blur(mask);
  const variance = combine(blur(times(guide, guide)), guideMean, (x, m) => x - m * m);
  const together = combine(blur(times(guide, mask)), times(guideMean, maskMean), (x, m) => x - m);
  const slope = combine(together, variance, (c, v) => c / (v + EDGE_DETAIL));
  const offset = combine(maskMean, times(slope, guideMean), (m, s) => m - s);

  const rest = { ...mask, data: mask.data.map((value) => 1 - value) };
  const near = (weight: Plane) => {
    const total = boxBlur(weight, COLOUR_RADIUS);
    return [0, 1, 2].map((c) => {
      const channel = channelOf(small, c);
      const sum = boxBlur(times(channel, weight), COLOUR_RADIUS);
      for (let i = 0; i < sum.data.length; i++) {
        const amount = total.data[i]!;
        sum.data[i] = amount > 0.004 ? sum.data[i]! / amount : channel.data[i]!;
      }
      return sum;
    });
  };
  return { slope: blur(slope), offset: blur(offset), subject: near(mask), behind: near(rest) };
}

/** Pushes nearly empty and nearly solid pixels the whole way, which removes a faint haze. */
const settle = (alpha: number) => Math.min(1, Math.max(0, (alpha - 0.06) / 0.88));

/**
 * Cuts the subject out of a full-size image, using a mask made from a smaller copy. Colour that the
 * old background left on hair and edges is removed. With a fill the result has no transparency.
 */
export function cutOut(
  image: ImageData,
  small: ImageData,
  mask: Plane,
  fill: Colour | null,
): { image: ImageData; coverage: number } {
  const { slope, offset, subject, behind } = analyse(small, mask);
  const { width, height, data } = image;
  const output = new Uint8ClampedArray(data.length);
  const columns = Array.from({ length: width }, (_, x) => {
    const at = Math.min(mask.width - 1, Math.max(0, ((x + 0.5) * mask.width) / width - 0.5));
    const left = Math.floor(at);
    return { left, right: Math.min(mask.width - 1, left + 1), part: at - left };
  });
  let covered = 0;
  for (let y = 0; y < height; y++) {
    const gy = Math.min(mask.height - 1, Math.max(0, ((y + 0.5) * mask.height) / height - 0.5));
    const top = Math.floor(gy);
    const upper = top * mask.width;
    const lower = Math.min(mask.height - 1, top + 1) * mask.width;
    const down = gy - top;
    for (let x = 0; x < width; x++) {
      const { left, right, part } = columns[x]!;
      const read = ({ data: values }: Plane) =>
        (values[upper + left]! * (1 - part) + values[upper + right]! * part) * (1 - down) +
        (values[lower + left]! * (1 - part) + values[lower + right]! * part) * down;
      const at = (y * width + x) * 4;
      const light = (0.299 * data[at]! + 0.587 * data[at + 1]! + 0.114 * data[at + 2]!) / 255;
      const alpha = settle(read(slope) * light + read(offset)) * (data[at + 3]! / 255);
      covered += alpha;
      for (let c = 0; c < 3; c++) {
        let value = data[at + c]!;
        if (alpha > 0 && alpha < 1) {
          const near = read(subject[c]!) * 255;
          const far = read(behind[c]!) * 255;
          value = near + alpha * (value - alpha * near - (1 - alpha) * far);
          value = Math.min(255, Math.max(0, value));
        }
        output[at + c] = fill ? value * alpha + fill[c]! * (1 - alpha) : value;
      }
      output[at + 3] = fill ? 255 : alpha * 255;
    }
  }
  return { image: new ImageData(output, width, height), coverage: covered / (width * height) };
}
