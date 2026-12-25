import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { classifyDevice } from '@/config/limits';
import { LIBHEIF_VERSION, PDFJS_VERSION } from '@/config/vendor';
import { centredRect, dragCorner, editRect, moveRect } from '@/engines/image/crop-rect';
import { cropPixels, flattenOnWhite, hasTransparency, orientPixels } from '@/engines/image/pixels';
import { sniffFileKind } from '@/engines/shared/file-type';
import { fitToSize, rangeFromKB } from '@/engines/shared/fit-size';
import { formatBytes, uniqueNames } from '@/lib/format';
import { allTools } from '@/tools/registry';
import { toolRuntimes } from '@/tools/runtime';

/** Builds an image whose red channel holds the given numbers. */
const grid = (rows: number[][]) =>
  new ImageData(
    new Uint8ClampedArray(rows.flat().flatMap((red) => [red, 0, 0, 255])),
    rows[0]!.length,
    rows.length,
  );
const reds = (image: ImageData) =>
  Array.from({ length: image.height }, (_, y) =>
    Array.from({ length: image.width }, (_, x) => image.data[(y * image.width + x) * 4]),
  );

describe('pixel operations', () => {
  const image = grid([
    [1, 2, 3],
    [4, 5, 6],
  ]);

  it('rotates clockwise and flips', () => {
    expect(reds(orientPixels(image, 90, false, false))).toEqual([
      [4, 1],
      [5, 2],
      [6, 3],
    ]);
    expect(reds(orientPixels(image, 180, false, false))).toEqual([
      [6, 5, 4],
      [3, 2, 1],
    ]);
    expect(reds(orientPixels(image, 270, false, false))).toEqual([
      [3, 6],
      [2, 5],
      [1, 4],
    ]);
    expect(reds(orientPixels(image, 0, true, false))).toEqual([
      [3, 2, 1],
      [6, 5, 4],
    ]);
    expect(reds(orientPixels(image, 90, true, false))).toEqual([
      [1, 4],
      [2, 5],
      [3, 6],
    ]);
    expect(orientPixels(image, 0, false, false)).toBe(image);
  });

  it('crops, keeping the area inside the image', () => {
    expect(reds(cropPixels(image, { x: 1, y: 0, width: 2, height: 2 }))).toEqual([
      [2, 3],
      [5, 6],
    ]);
    expect(reds(cropPixels(image, { x: 2, y: 1, width: 99, height: 99 }))).toEqual([[6]]);
  });

  it('puts transparent areas on white', () => {
    const clear = new ImageData(new Uint8ClampedArray([0, 0, 0, 0, 10, 20, 30, 255]), 2, 1);
    expect(hasTransparency(clear)).toBe(true);
    expect(hasTransparency(image)).toBe(false);
    expect([...flattenOnWhite(clear).data]).toEqual([255, 255, 255, 255, 10, 20, 30, 255]);
  });
});

describe('fitToSize', () => {
  const options = { range: rangeFromKB(50), minQuality: 40, maxQuality: 95, minScale: 0.1 };

  it('needs few attempts and lands close to the limit', async () => {
    let calls = 0;
    const result = await fitToSize({
      ...options,
      encode: async (scale, quality) => {
        calls++;
        return new ArrayBuffer(Math.round(1000 * quality * scale * scale));
      },
    });
    expect(result).toMatchObject({ outcome: 'met', scale: 1 });
    expect(result.bytes.byteLength).toBeGreaterThan(48_000);
    expect(calls).toBeLessThanOrEqual(10);
  });

  it('gives a file that passes whether 1 KB is 1,000 or 1,024 bytes', () => {
    expect(rangeFromKB(50, 20)).toEqual({ minBytes: 20_480, maxBytes: 50_000 });
  });
});

describe('sniffFileKind', () => {
  const ftyp = (...brands: string[]) =>
    new Uint8Array([
      0,
      0,
      0,
      8 + 4 + 4 * brands.length,
      ...new TextEncoder().encode(`ftyp${brands[0]}\0\0\0\0${brands.slice(1).join('')}`),
    ]);

  it('recognises files by content', () => {
    expect(sniffFileKind(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe('jpg');
    expect(sniffFileKind(new TextEncoder().encode('%PDF-1.7'))).toBe('pdf');
    expect(sniffFileKind(new TextEncoder().encode('hello world'))).toBeNull();
    expect(sniffFileKind(new Uint8Array())).toBeNull();
    expect(sniffFileKind(new Uint8Array(readFileSync('tests/fixtures/gradient.heic')))).toBe(
      'heic',
    );
  });

  it('tells AVIF from HEIC when both list the generic brand', () => {
    expect(sniffFileKind(ftyp('mif1', 'mif1', 'avif'))).toBe('avif');
    expect(sniffFileKind(ftyp('mif1', 'mif1', 'heic'))).toBe('heic');
  });
});

describe('crop area', () => {
  const image = { width: 400, height: 200 };

  it('centres a fixed shape', () => {
    expect(centredRect(image, 1)).toEqual({ x: 100, y: 0, width: 200, height: 200 });
    expect(centredRect(image, null)).toEqual({ x: 0, y: 0, width: 400, height: 200 });
  });

  it('stays inside the image and keeps its shape', () => {
    const rect = { x: 100, y: 50, width: 100, height: 100 };
    expect(moveRect(rect, 999, -999, image)).toMatchObject({ x: 300, y: 0 });
    for (const corner of ['nw', 'ne', 'sw', 'se'] as const) {
      for (const [dx, dy] of [
        [999, 999],
        [-999, -999],
        [30, -10],
      ] as const) {
        const next = dragCorner(rect, corner, dx, dy, image, 1);
        expect(next.width).toBeCloseTo(next.height);
        expect(next.x).toBeGreaterThanOrEqual(0);
        expect(next.y).toBeGreaterThanOrEqual(0);
        expect(next.x + next.width).toBeLessThanOrEqual(400);
        expect(next.y + next.height).toBeLessThanOrEqual(200);
      }
    }
    expect(editRect(rect, 'height', 80, image, 2)).toMatchObject({ width: 160, height: 80 });
    expect(editRect(rect, 'width', 9999, image, 1)).toMatchObject({ width: 150, height: 150 });
  });
});

describe('formatting', () => {
  it('shows sizes the way Windows does', () => {
    expect(formatBytes(500)).toBe('500 bytes');
    expect(formatBytes(50_000)).toBe('48.8 KB');
    expect(formatBytes(204_800)).toBe('200 KB');
    expect(formatBytes(5 * 1024 * 1024)).toBe('5.00 MB');
  });

  it('gives repeated names a number', () => {
    expect(uniqueNames(['a.jpg', 'A.jpg', 'a.jpg', 'b'])).toEqual([
      'a.jpg',
      'A (2).jpg',
      'a (3).jpg',
      'b',
    ]);
  });
});

/** What a person has to type before these tools can start. */
const TYPED: Record<string, object> = {
  'formready-name-date': { name: 'A. Person' },
  'pdf-lock': { password: 'example' },
  'pdf-unlock': { password: 'example' },
};

describe('configuration', () => {
  it('sorts devices by memory', () => {
    expect(classifyDevice(2, true)).toBe('low');
    expect(classifyDevice(8, false)).toBe('high');
    expect(classifyDevice(8, true)).toBe('mid');
    expect(classifyDevice(undefined, true)).toBe('mid');
  });

  it.each([
    ['libheif-js', LIBHEIF_VERSION],
    ['pdfjs-dist', PDFJS_VERSION],
  ])('points to the installed version of %s', (name, expected) => {
    const { version } = JSON.parse(readFileSync(`node_modules/${name}/package.json`, 'utf8'));
    expect(expected).toBe(version);
  });

  it.each(allTools.filter((tool) => toolRuntimes[tool.id]).map((tool) => [tool.id, tool] as const))(
    '%s has valid defaults, fields and variants',
    async (id, tool) => {
      const runtime = await toolRuntimes[id]!();
      const presets = [{}, ...(tool.variants ?? []).map((variant) => variant.presetSettings)];
      for (const preset of presets) {
        for (const key of Object.keys(preset)) expect(runtime.defaults).toHaveProperty(key);
        expect(
          runtime.schema.safeParse({ ...runtime.defaults, ...preset, ...TYPED[id] }).success,
        ).toBe(true);
      }
      for (const field of runtime.fields) expect(runtime.defaults).toHaveProperty(field.key);
    },
  );
});
