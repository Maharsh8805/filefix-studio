// @vitest-environment node
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { init as initJpeg } from '@jsquash/jpeg/encode';
import { init as initPng } from '@jsquash/png/encode';
import decodePng, { init as initPngDecode } from '@jsquash/png/decode';
import { initResize } from '@jsquash/resize';
import { presets } from '@/config/presets';
import { PresetSchema } from '@/config/presets/schema';
import { readDpi, withDpi } from '@/engines/image/dpi';
import { padToSize } from '@/engines/image/pad';
import { cleanPaper, findInk } from '@/engines/image/signature';
import { transformImage } from '@/engines/image/transform';
import type { ImageJob } from '@/engines/image/types';
import { checkFile, needsWork, requirementsFor, toolFor, type FileFacts } from '@/lib/requirements';
import { toolRuntimes } from '@/tools/runtime';

const wasm = (path: string) => WebAssembly.compile(readFileSync(`node_modules/@jsquash/${path}`));

beforeAll(async () => {
  await initJpeg(await wasm('jpeg/codec/enc/mozjpeg_enc.wasm'));
  const png = await wasm('png/codec/pkg/squoosh_png_bg.wasm');
  await initPng(png);
  await initPngDecode(png);
  await initResize(await wasm('resize/lib/resize/pkg/squoosh_resize_bg.wasm'));
});

type Paint = (x: number, y: number) => [number, number, number];
function paint(width: number, height: number, colour: Paint): ImageData {
  const image = new ImageData(width, height);
  for (let i = 0; i < width * height; i++) {
    image.data.set([...colour(i % width, Math.floor(i / width)), 255], i * 4);
  }
  return image;
}
const pixel = (image: ImageData, x: number, y: number) => [
  ...image.data.slice((y * image.width + x) * 4, (y * image.width + x) * 4 + 3),
];

/** A blue zigzag on yellowish paper that falls into shadow, with one speck of dust. */
const inkAt = (x: number, y: number) =>
  x >= 200 && x < 400 && Math.abs(y - 150 - 30 * Math.sin(x / 12)) < 5;
const signature = paint(600, 300, (x, y) => {
  const light = 1 - (0.5 * x) / 600;
  if (inkAt(x, y)) return [40 * light, 50 * light, 130 * light];
  if (x === 20 && y === 20) return [60, 60, 60];
  return [235 * light, 225 * light, 195 * light];
});

const noise = (() => {
  let seed = 3;
  return paint(900, 1200, () => {
    seed = (seed * 16807) % 2147483647;
    return [seed % 256, (seed >> 8) % 256, (seed >> 16) % 256];
  });
})();

const run = (image: ImageData, changes: Partial<ImageJob>) =>
  transformImage(
    { image, kind: 'jpg', bytes: new ArrayBuffer(9_000_000) },
    { format: 'jpg', quality: 90, maxMegapixels: 50, ...changes },
  );

describe('signature cleaning', () => {
  it('makes shadowed paper white and keeps the ink blue', () => {
    const clean = cleanPaper(signature);
    for (const [x, y] of [
      [5, 5],
      [595, 5],
      [595, 295],
      [300, 250],
    ] as const) {
      expect(pixel(clean, x, y)).toEqual([255, 255, 255]);
    }
    const [r, , b] = pixel(clean, 300, Math.round(150 + 30 * Math.sin(25)));
    expect(r).toBeLessThan(60);
    expect(b! - r!).toBeGreaterThan(50);
  });

  it('finds the ink and ignores dust', () => {
    const box = findInk(cleanPaper(signature))!;
    expect(box.x).toBeGreaterThan(180);
    expect(box.x).toBeLessThanOrEqual(200);
    expect(box.x + box.width).toBeGreaterThanOrEqual(400);
    expect(box.x + box.width).toBeLessThan(420);
    expect(box.y).toBeGreaterThan(90);
  });

  it('reports a blank page instead of trimming it away', async () => {
    const blank = paint(300, 200, () => [230, 228, 220]);
    const result = await run(blank, { signature: { clean: true, trim: true } });
    expect(result).toMatchObject({ noInk: true, width: 300, height: 200 });
  });
});

describe('exact dimensions', () => {
  it('cuts to shape for a photo and adds white for a signature', async () => {
    const image = paint(400, 200, (x) => (x < 100 || x >= 300 ? [255, 0, 0] : [0, 0, 255]));
    const cover = await run(image, {
      format: 'png',
      resize: { kind: 'frame', fit: 'cover', width: 100, height: 100 },
    });
    const covered = await decodePng(cover.bytes);
    expect(pixel(covered, 1, 50)[2]).toBeGreaterThan(200);
    expect(cover.enlarged).toBe(false);

    const contain = await run(image, {
      format: 'png',
      resize: { kind: 'frame', fit: 'contain', width: 100, height: 100 },
    });
    const contained = await decodePng(contain.bytes);
    expect([contained.width, contained.height]).toEqual([100, 100]);
    expect(pixel(contained, 50, 5)).toEqual([255, 255, 255]);
    expect(pixel(contained, 50, 50)[2]).toBeGreaterThan(200);
  });

  it('never changes fixed dimensions, even when the target is impossible', async () => {
    const resize = { kind: 'frame', fit: 'cover', width: 600, height: 800 } as const;
    const result = await run(noise, { resize, keepSize: true, target: { maxKB: 10 } });
    expect(result).toMatchObject({ fit: 'too-big', width: 600, height: 800, shrunk: false });
  });

  it('says when a small picture was enlarged', async () => {
    const small = paint(50, 50, () => [9, 9, 9]);
    const resize = { kind: 'frame', fit: 'cover', width: 200, height: 200 } as const;
    expect((await run(small, { resize })).enlarged).toBe(true);
  });
});

describe('minimum size', () => {
  it.each(['jpg', 'png'] as const)('pads a plain %s into the range', async (format) => {
    const plain = paint(200, 200, () => [200, 210, 220]);
    const result = await run(plain, { format, dpi: 200, target: { minKB: 20, maxKB: 50 } });
    expect(result).toMatchObject({ fit: 'met', padded: true });
    expect(result.bytes.byteLength).toBeGreaterThanOrEqual(20 * 1024);
    expect(result.bytes.byteLength).toBeLessThanOrEqual(50_000);
    expect(readDpi(new Uint8Array(result.bytes), format)).toBe(200);
    if (format === 'png')
      expect(pixel(await decodePng(result.bytes), 9, 9)).toEqual([200, 210, 220]);
  });

  it('handles padding larger than one JPG comment', async () => {
    const { bytes } = await run(
      paint(20, 20, () => [1, 2, 3]),
      {},
    );
    const padded = padToSize(bytes, 'jpg', 200_000);
    expect(padded.byteLength).toBeGreaterThanOrEqual(200_000);
    expect(padded.byteLength).toBeLessThan(200_020);
    expect(readDpi(new Uint8Array(withDpi(padded, 'jpg', 150)), 'jpg')).toBe(150);
  });
});

describe('requirement checks', () => {
  const facts: FileFacts = { kind: 'jpg', bytes: 40_000, width: 300, height: 400, dpi: 200 };
  const wanted = {
    formats: ['jpg' as const],
    minKB: 20,
    maxKB: 50,
    width: 300,
    height: 400,
    dpi: 200,
  };
  const statuses = (changes: Partial<FileFacts>) =>
    Object.fromEntries(
      checkFile({ ...facts, ...changes }, wanted).map(({ label, status }) => [label, status]),
    );

  it('passes a file that meets everything', () => {
    expect(needsWork(checkFile(facts, wanted))).toBe(false);
  });

  it('separates wrong dimensions from the wrong shape', () => {
    expect(statuses({ width: 600, height: 800 })).toMatchObject({
      Dimensions: 'fail',
      Shape: 'pass',
    });
    expect(statuses({ width: 400, height: 400 })).toMatchObject({
      Dimensions: 'fail',
      Shape: 'fail',
    });
  });

  it('warns where websites disagree or information is missing', () => {
    expect(statuses({ bytes: 50_500 })['File size']).toBe('warn');
    expect(statuses({ bytes: 20_200 })['File size']).toBe('warn');
    expect(statuses({ bytes: 51_201 })['File size']).toBe('fail');
    expect(statuses({ bytes: 19_999 })['File size']).toBe('fail');
    expect(statuses({ dpi: undefined }).DPI).toBe('warn');
    expect(statuses({ dpi: 72 }).DPI).toBe('fail');
    expect(statuses({ sideways: true }).Rotation).toBe('warn');
    expect(statuses({ kind: 'png' }).Format).toBe('fail');
  });

  it('checks only the shape when centimetres come without a DPI', () => {
    const document = { type: 'photo', label: 'x', format: ['jpeg'], maxKB: 50 } as const;
    const rules = requirementsFor({ ...document, format: ['jpeg'], widthCm: 3, heightCm: 4 });
    expect(rules).toMatchObject({ formats: ['jpg'], ratio: 0.75 });
    expect(rules.width).toBeUndefined();
  });
});

describe('presets', () => {
  const [example] = presets;

  it('uses only fictional names and sources until values are supplied', () => {
    for (const preset of presets.filter((candidate) => !candidate.verified)) {
      expect(preset.name).toMatch(/^Example /);
      expect(preset.sourceUrl).toMatch(/^https:\/\/example\.com\//);
    }
  });

  it('has unique ids and labels', () => {
    expect(new Set(presets.map(({ id }) => id)).size).toBe(presets.length);
    for (const { documents } of presets) {
      expect(new Set(documents.map(({ label }) => label)).size).toBe(documents.length);
    }
  });

  it('rejects mistakes in preset data', () => {
    const [document] = example!.documents;
    const withDocument = (changes: object) => ({
      ...example,
      documents: [{ ...document, ...changes }],
    });
    for (const bad of [
      { ...example, verified: true },
      { ...example, lastVerified: '1/2/2026' },
      withDocument({ minKB: 500 }),
      withDocument({ heightPx: undefined }),
      withDocument({ format: ['pdf'] }),
      withDocument({ maxKb: 10 }),
    ]) {
      expect(PresetSchema.safeParse(bad).success).toBe(false);
    }
  });

  it('fills in settings that each tool accepts', async () => {
    for (const document of presets.flatMap((preset) => preset.documents)) {
      const { toolId, settings } = toolFor(document);
      const runtime = await toolRuntimes[toolId]!();
      expect(Object.keys(runtime.defaults)).toEqual(expect.arrayContaining(Object.keys(settings)));
      const parsed = runtime.schema.safeParse({ ...runtime.defaults, ...settings });
      expect(parsed.success, `${document.label}: ${JSON.stringify(parsed)}`).toBe(true);
    }
  });
});
