import { readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ENGINE_FILES, ORT_VERSION } from '@/config/vendor';
import { personSize } from '@/engines/ai/background';
import { tilesFor, writeTile } from '@/engines/ai/enlarge';
import { readFaces } from '@/engines/ai/faces';
import {
  cropWithFill,
  drawSheet,
  findCrown,
  frameHead,
  keepInside,
  planSheet,
} from '@/engines/ai/id-photo';
import { boxBlur, cutOut } from '@/engines/ai/matte';
import { toPlanes } from '@/engines/ai/tensor';

/** Paints each pixel from its position. */
function paint(width: number, height: number, colour: (x: number, y: number) => number[]) {
  const image = new ImageData(width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [r, g, b, a = 255] = colour(x, y);
      image.data.set([r!, g!, b!, a], (y * width + x) * 4);
    }
  }
  return image;
}
const pixel = (image: ImageData, x: number, y: number) => [
  ...image.data.subarray((y * image.width + x) * 4, (y * image.width + x) * 4 + 4),
];

describe('engine files', () => {
  it('has exact sizes, because a download of any other size is rejected', () => {
    for (const { url, bytes } of Object.values(ENGINE_FILES)) {
      expect(statSync(`public${url}`).size, url).toBe(bytes);
      // Cloudflare Pages refuses files over 25 MiB.
      expect(bytes).toBeLessThan(25 * 1024 * 1024);
    }
  });

  it('serves the installed version of ONNX Runtime', () => {
    const { version } = JSON.parse(
      readFileSync('node_modules/onnxruntime-web/package.json', 'utf8'),
    ) as { version: string };
    expect(version).toBe(ORT_VERSION);
  });
});

describe('cutting out', () => {
  // A red block on green, with a mask four times smaller and soft at the edge.
  const inside = (x: number) => x >= 80;
  const image = paint(160, 80, (x) => (inside(x) ? [200, 30, 30] : [30, 200, 30]));
  const small = paint(40, 20, (x) => (inside(x * 4) ? [200, 30, 30] : [30, 200, 30]));
  const mask = {
    width: 40,
    height: 20,
    data: Float32Array.from({ length: 800 }, (_, i) => Math.min(1, Math.max(0, (i % 40) - 18) / 3)),
  };

  it('clears the background, keeps the subject and follows the real edge', () => {
    const { image: result, coverage } = cutOut(image, small, mask, null);
    expect(pixel(result, 10, 40)[3]).toBe(0);
    expect(pixel(result, 150, 40)).toEqual([200, 30, 30, 255]);
    expect(pixel(result, 72, 40)[3]).toBeLessThan(90);
    expect(pixel(result, 88, 40)[3]).toBeGreaterThan(160);
    expect(coverage).toBeCloseTo(0.5, 1);
  });

  it('fills with a colour and leaves no transparency', () => {
    const { image: result } = cutOut(image, small, mask, [255, 255, 255]);
    expect(pixel(result, 10, 40)).toEqual([255, 255, 255, 255]);
    expect(pixel(result, 150, 40)).toEqual([200, 30, 30, 255]);
  });

  it('blurs without darkening the edges', () => {
    const flat = { width: 7, height: 5, data: new Float32Array(35).fill(0.5) };
    for (const value of boxBlur(flat, 3).data) expect(value).toBeCloseTo(0.5);
  });

  it('gives the people model sides that divide by 32', () => {
    expect(personSize({ width: 3000, height: 4000 })).toEqual({ width: 512, height: 672 });
    expect(personSize({ width: 6000, height: 600 })).toEqual({ width: 1024, height: 96 });
  });
});

it('orders colour planes for a model', () => {
  const image = paint(2, 1, (x) => (x ? [4, 5, 6] : [1, 2, 3]));
  expect([...toPlanes(image, (value) => value)]).toEqual([1, 4, 2, 5, 3, 6]);
  expect([...toPlanes(image, (value) => value, [2, 1, 0])]).toEqual([3, 6, 2, 5, 1, 4]);
});

describe('enlarging', () => {
  it('covers every pixel once', () => {
    const tiles = tilesFor(300, 130, 128);
    expect(tiles).toHaveLength(6);
    expect(tiles.reduce((sum, { width, height }) => sum + width * height, 0)).toBe(300 * 130);
  });

  it.each([2, 4] as const)('puts a tile in the right place at %s×', (scale) => {
    const side = 24;
    const wide = side * 4;
    // Brightness grows from left to right across the tile, not counting its padding.
    const result = Float32Array.from({ length: wide * wide * 3 }, (_, i) => ((i % wide) - 40) / 16);
    const output = new ImageData(8 * scale, 4 * scale);
    writeTile(output, { x: 4, y: 0, width: 4, height: 4 }, result, side, scale);
    expect(pixel(output, 3 * scale, 0)[3]).toBe(0);
    expect(pixel(output, 4 * scale, 0)[0]).toBeLessThan(20);
    expect(pixel(output, 8 * scale - 1, 4 * scale - 1)[0]).toBeGreaterThan(215);
  });
});

describe('finding faces', () => {
  it('turns grids into boxes and drops repeats', () => {
    const grid = (stride: number) => (640 / stride) ** 2;
    const outputs: Record<string, Float32Array> = {};
    for (const stride of [8, 16, 32]) {
      outputs[`cls_${stride}`] = new Float32Array(grid(stride));
      outputs[`obj_${stride}`] = new Float32Array(grid(stride));
      outputs[`bbox_${stride}`] = new Float32Array(grid(stride) * 4);
    }
    // Two neighbouring cells that both see the same 128-pixel face.
    for (const [cell, shift, score] of [
      [5 * 20 + 10, 0, 0.9],
      [5 * 20 + 11, -1, 0.8],
    ] as const) {
      outputs.cls_32![cell] = score;
      outputs.obj_32![cell] = score;
      outputs.bbox_32!.set([shift, 0, Math.log(4), Math.log(4)], cell * 4);
    }
    const faces = readFaces(outputs);
    expect(faces).toHaveLength(1);
    expect(faces[0]!.x).toBeCloseTo(256);
    expect(faces[0]!.y).toBeCloseTo(96);
    expect(faces[0]!.width).toBeCloseTo(128);
  });
});

describe('passport photos', () => {
  const face = { x: 100, y: 200, width: 100, height: 120 };

  it('measures the hair, and guesses without a cut-out', () => {
    const cutout = paint(300, 400, (_, y) => [0, 0, 0, y >= 150 ? 255 : 0]);
    expect(findCrown(cutout, face)).toBe(150);
    expect(findCrown(null, face)).toBe(170);
  });

  it('gives the head its share of the height and centres the face', () => {
    const area = frameHead(face, 150, 3.5 / 4.5, 0.7);
    expect((320 - 150) / area.height).toBeCloseTo(0.7);
    expect(area.width / area.height).toBeCloseTo(3.5 / 4.5);
    expect(area.x + area.width / 2).toBeCloseTo(150);
    expect(area.y).toBeLessThan(150);
  });

  it('stays inside the picture when the background is kept', () => {
    const area = keepInside(
      { x: -50, y: -20, width: 400, height: 500 },
      { width: 300, height: 400 },
    );
    expect(area.width / area.height).toBeCloseTo(0.8);
    expect(area.x).toBeGreaterThanOrEqual(0);
    expect(area.x + area.width).toBeLessThanOrEqual(300);
    expect(area.y + area.height).toBeLessThanOrEqual(400);
  });

  it('fills the part of a crop that lies outside the picture', () => {
    const image = paint(10, 10, () => [1, 2, 3]);
    const result = cropWithFill(image, { x: -5, y: -5, width: 20, height: 12 }, [250, 251, 252]);
    expect(pixel(result, 0, 0)).toEqual([250, 251, 252, 255]);
    expect(pixel(result, 5, 5)).toEqual([1, 2, 3, 255]);
    expect(pixel(result, 15, 6)).toEqual([250, 251, 252, 255]);
  });

  it('fits 4, 6 and 8 common photos on small paper, inside the page and apart', () => {
    const photo = { width: 35, height: 45 };
    for (const copies of [4, 6, 8]) {
      const { page, places } = planSheet(photo, copies, '4x6');
      expect(places).toHaveLength(copies);
      for (const { x, y } of places) {
        expect(x).toBeGreaterThan(1);
        expect(y).toBeGreaterThan(1);
        expect(x + photo.width).toBeLessThan(page.width - 1);
        expect(y + photo.height).toBeLessThan(page.height - 1);
      }
    }
    expect(() => planSheet({ width: 51, height: 51 }, 8, '4x6')).toThrow('sheet-too-small');
    expect(planSheet({ width: 51, height: 51 }, 8, 'a4').places).toHaveLength(8);
  });

  it('draws the sheet at its real size', () => {
    const sheet = drawSheet(
      paint(138, 177, () => [9, 9, 9]),
      100,
      4,
      '4x6',
    );
    expect([sheet.width, sheet.height].sort((a, b) => a - b)).toEqual([400, 600]);
    let dark = 0;
    for (let i = 0; i < sheet.data.length; i += 4) if (sheet.data[i] === 9) dark++;
    expect(dark).toBe(4 * 138 * 177);
  });
});
