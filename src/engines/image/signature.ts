import type { Rect } from './types';

type Cleaning = {
  /** Anything this close to the brightness of the paper counts as paper. */
  paper: number;
  /** Anything this dark, compared with the paper, becomes black. */
  black: number;
  /** The darkest that paper in shadow can be, compared with the brightest paper. */
  darkestPaper: number;
  /** How many cells away to look for clean paper. */
  reach: number;
};
const INK: Cleaning = { paper: 0.82, black: 0.15, darkestPaper: 0, reach: 1 };
const INK_BELOW = 170;

const luminance = (r: number, g: number, b: number) => 0.299 * r + 0.587 * g + 0.114 * b;

/** Estimates the paper colour in a coarse grid, so shadows and uneven light can be removed. */
function paperGrid({ data, width, height }: ImageData, { darkestPaper, reach }: Cleaning) {
  const cell = Math.max(8, Math.round(Math.max(width, height) / 40));
  const columns = Math.ceil(width / cell);
  const rows = Math.ceil(height / cell);
  const step = Math.max(1, Math.floor(cell / 16));
  const raw = new Float32Array(columns * rows * 3);
  const histogram = new Uint32Array(256);
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      for (let c = 0; c < 3; c++) {
        histogram.fill(0);
        let count = 0;
        for (let y = row * cell; y < Math.min(height, (row + 1) * cell); y += step) {
          for (let x = column * cell; x < Math.min(width, (column + 1) * cell); x += step) {
            histogram[data[(y * width + x) * 4 + c]!]!++;
            count++;
          }
        }
        // The brightest tenth is paper unless the cell is full of ink.
        let level = 255;
        for (
          let seen = histogram[255]!;
          level > 0 && seen < count / 10;
          seen += histogram[level]!
        ) {
          level--;
        }
        raw[(row * columns + column) * 3 + c] = level;
      }
    }
  }
  // Below this a cell is a dark picture, not paper in shadow.
  const floors = [0, 1, 2].map((c) => {
    const levels = raw.filter((_, i) => i % 3 === c).sort();
    return Math.max(40, levels[Math.floor(levels.length * 0.9)]! * darkestPaper);
  });
  // Taking the brightest neighbour covers cells that are full of ink.
  const paper = new Float32Array(raw.length);
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      for (let c = 0; c < 3; c++) {
        let best = floors[c]!;
        for (let y = Math.max(0, row - reach); y <= Math.min(rows - 1, row + reach); y++) {
          for (
            let x = Math.max(0, column - reach);
            x <= Math.min(columns - 1, column + reach);
            x++
          ) {
            best = Math.max(best, raw[(y * columns + x) * 3 + c]!);
          }
        }
        paper[(row * columns + column) * 3 + c] = best;
      }
    }
  }
  return { cell, columns, rows, paper };
}

/** Turns paper plain white and strengthens the ink, keeping the ink's colour. */
export function cleanPaper(image: ImageData, cleaning = INK): ImageData {
  const { paper: PAPER, black: BLACK } = cleaning;
  const { data, width, height } = image;
  const { cell, columns, rows, paper } = paperGrid(image, cleaning);
  const output = new Uint8ClampedArray(data.length).fill(255);
  for (let y = 0; y < height; y++) {
    const gy = Math.min(rows - 1, Math.max(0, (y + 0.5) / cell - 0.5));
    const top = Math.floor(gy);
    const bottom = Math.min(rows - 1, top + 1);
    for (let x = 0; x < width; x++) {
      const gx = Math.min(columns - 1, Math.max(0, (x + 0.5) / cell - 0.5));
      const left = Math.floor(gx);
      const right = Math.min(columns - 1, left + 1);
      const at = (y * width + x) * 4;
      const ratio = (c: number) => {
        const upper =
          paper[(top * columns + left) * 3 + c]! * (1 - gx + left) +
          paper[(top * columns + right) * 3 + c]! * (gx - left);
        const lower =
          paper[(bottom * columns + left) * 3 + c]! * (1 - gx + left) +
          paper[(bottom * columns + right) * 3 + c]! * (gx - left);
        return data[at + c]! / (upper * (1 - gy + top) + lower * (gy - top));
      };
      const [r, g, b] = [ratio(0), ratio(1), ratio(2)];
      const light = luminance(r, g, b);
      if (light >= PAPER) continue;
      // One factor for all three channels, so darkening the ink doesn't change its colour.
      const scale = (255 * Math.max(0, light - BLACK)) / (PAPER - BLACK) / Math.max(light, 0.01);
      output[at] = r * scale;
      output[at + 1] = g * scale;
      output[at + 2] = b * scale;
    }
  }
  return new ImageData(output, width, height);
}

/**
 * The area holding the ink, with a small margin, or null if there is none. Expects a cleaned image.
 * Marks that touch are grouped, and groups too small to be handwriting are treated as dust.
 */
export function findInk({ data, width, height }: ImageData): Rect | null {
  const cell = Math.max(1, Math.ceil(Math.max(width, height) / 300));
  const columns = Math.ceil(width / cell);
  const rows = Math.ceil(height / cell);
  const ink = new Uint32Array(columns * rows);
  let total = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const at = (y * width + x) * 4;
      if (luminance(data[at]!, data[at + 1]!, data[at + 2]!) >= INK_BELOW) continue;
      ink[Math.floor(y / cell) * columns + Math.floor(x / cell)]!++;
      total++;
    }
  }

  let [left, top, right, bottom] = [columns, rows, -1, -1];
  for (let first = 0; first < ink.length; first++) {
    if (!ink[first]) continue;
    const group = [columns, rows, -1, -1] as [number, number, number, number];
    let amount = 0;
    const queue = [first];
    amount += ink[first]!;
    ink[first] = 0;
    while (queue.length > 0) {
      const at = queue.pop()!;
      const x = at % columns;
      const y = Math.floor(at / columns);
      group[0] = Math.min(group[0], x);
      group[1] = Math.min(group[1], y);
      group[2] = Math.max(group[2], x);
      group[3] = Math.max(group[3], y);
      for (let ny = Math.max(0, y - 1); ny <= Math.min(rows - 1, y + 1); ny++) {
        for (let nx = Math.max(0, x - 1); nx <= Math.min(columns - 1, x + 1); nx++) {
          const next = ny * columns + nx;
          if (!ink[next]) continue;
          amount += ink[next]!;
          ink[next] = 0;
          queue.push(next);
        }
      }
    }
    if (amount < total * 0.001) continue;
    left = Math.min(left, group[0]);
    top = Math.min(top, group[1]);
    right = Math.max(right, group[2]);
    bottom = Math.max(bottom, group[3]);
  }
  if (right < 0) return null;

  const margin = Math.max(2, Math.round((right - left + 1) * cell * 0.04));
  const x = Math.max(0, left * cell - margin);
  const y = Math.max(0, top * cell - margin);
  return {
    x,
    y,
    width: Math.min(width, (right + 1) * cell + margin) - x,
    height: Math.min(height, (bottom + 1) * cell + margin) - y,
  };
}
