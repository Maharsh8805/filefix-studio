// @vitest-environment node
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { init as initJpeg } from '@jsquash/jpeg/encode';
import initOxipng from '@jsquash/oxipng/codec/pkg/squoosh_oxipng';
import { init as initPng } from '@jsquash/png/encode';
import { initResize } from '@jsquash/resize';
import { init as initWebp } from '@jsquash/webp/encode';
import { toPixels, targetDimensions } from '@/engines/image/dimensions';
import { withDpi } from '@/engines/image/dpi';
import { transformImage, type Source } from '@/engines/image/transform';
import type { ImageJob } from '@/engines/image/types';
import { sniffFileKind } from '@/engines/shared/file-type';
import { isComplete } from '@/engines/shared/truncation';

const wasm = (path: string) => WebAssembly.compile(readFileSync(`node_modules/@jsquash/${path}`));

beforeAll(async () => {
  await initJpeg(await wasm('jpeg/codec/enc/mozjpeg_enc.wasm'));
  await initWebp(await wasm('webp/codec/enc/webp_enc_simd.wasm'));
  await initPng(await wasm('png/codec/pkg/squoosh_png_bg.wasm'));
  await initOxipng(await wasm('oxipng/codec/pkg/squoosh_oxipng_bg.wasm'));
  await initResize(await wasm('resize/lib/resize/pkg/squoosh_resize_bg.wasm'));
});

/** A synthetic photo: smooth shapes plus repeatable grain, so it compresses like a real one. */
function photo(width: number, height: number, alpha = 255): ImageData {
  const image = new ImageData(width, height);
  let seed = 1;
  for (let i = 0; i < width * height; i++) {
    const x = i % width;
    const y = Math.floor(i / width);
    seed = (seed * 16807) % 2147483647;
    const grain = (seed % 25) - 12;
    image.data[i * 4] = 128 + 90 * Math.sin(x / 37) + grain;
    image.data[i * 4 + 1] = 128 + 90 * Math.cos(y / 53) + grain;
    image.data[i * 4 + 2] = 128 + 90 * Math.sin((x + y) / 71) + grain;
    image.data[i * 4 + 3] = alpha;
  }
  return image;
}

const source = (image: ImageData, kind: Source['kind'] = 'jpg'): Source => ({
  image,
  kind,
  bytes: new ArrayBuffer(5_000_000),
});
const job = (changes: Partial<ImageJob>): ImageJob => ({
  format: 'jpg',
  quality: 80,
  maxMegapixels: 50,
  ...changes,
});
const kindOf = (bytes: ArrayBuffer) => sniffFileKind(new Uint8Array(bytes));

describe('exact-size compression', () => {
  const large = photo(1000, 750);

  it.each([20, 50, 100, 200])('gets a JPG just under %i KB', async (maxKB) => {
    const result = await transformImage(source(large), job({ target: { maxKB } }));
    expect(result.fit).toBe('met');
    expect(result.bytes.byteLength).toBeLessThanOrEqual(maxKB * 1000);
    expect(result.bytes.byteLength).toBeGreaterThan(maxKB * 1000 * 0.8);
    expect(kindOf(result.bytes)).toBe('jpg');
    expect(result.width / result.height).toBeCloseTo(4 / 3, 1);
  });

  it('gets a WEBP under the target', async () => {
    const result = await transformImage(
      source(photo(800, 600)),
      job({ format: 'webp', target: { maxKB: 50 } }),
    );
    expect(result.fit).toBe('met');
    expect(result.bytes.byteLength).toBeLessThanOrEqual(50_000);
    expect(kindOf(result.bytes)).toBe('webp');
  });

  it('shrinks a PNG, because quality can’t', async () => {
    const result = await transformImage(
      source(photo(400, 300)),
      job({ format: 'png', target: { maxKB: 50 }, optimisePng: true }),
    );
    expect(result).toMatchObject({ fit: 'met', shrunk: true });
    expect(result.bytes.byteLength).toBeLessThanOrEqual(50_000);
    expect(kindOf(result.bytes)).toBe('png');
  });

  it('says so when a target can’t be reached', async () => {
    const result = await transformImage(source(photo(300, 300)), job({ target: { maxKB: 0.2 } }));
    expect(result.fit).toBe('too-big');
  });

  it('says so when an image can’t fill a minimum size', async () => {
    const result = await transformImage(
      source(photo(40, 40)),
      job({ format: 'webp', target: { maxKB: 200, minKB: 100 } }),
    );
    expect(result.fit).toBe('too-small');
  });

  it('returns an original that already fits', async () => {
    const original = { ...source(photo(40, 40)), bytes: new ArrayBuffer(9000) };
    const keep = job({ format: 'original', target: { maxKB: 10 }, keepIfSmaller: true });
    const result = await transformImage(original, keep);
    expect(result.unchanged).toBe(true);
    expect(result.bytes).toBe(original.bytes);
    const edited = await transformImage(original, { ...keep, rotate: 90 });
    expect(edited.unchanged).toBe(false);
  });
});

describe('formats and transparency', () => {
  it('chooses WEBP for transparent images and JPG otherwise', async () => {
    const auto = job({ format: 'auto' });
    expect((await transformImage(source(photo(20, 20)), auto)).format).toBe('jpg');
    expect((await transformImage(source(photo(20, 20, 100), 'png'), auto)).format).toBe('webp');
  });

  it('turns HEIC into JPG when asked to keep the original format', async () => {
    const result = await transformImage(source(photo(20, 20), 'heic'), job({ format: 'original' }));
    expect(result.format).toBe('jpg');
  });

  it('reports when transparency is lost', async () => {
    const result = await transformImage(source(photo(20, 20, 0), 'png'), job({}));
    expect(result.flattened).toBe(true);
  });
});

describe('resizing', () => {
  it('resizes, crops and rotates in the right order', async () => {
    const result = await transformImage(
      source(photo(200, 100)),
      job({
        rotate: 90,
        crop: { x: 0, y: 0, width: 100, height: 100 },
        resize: { kind: 'box', width: 50, keepAspect: true },
      }),
    );
    expect(result).toMatchObject({ width: 50, height: 50, sourceWidth: 200, sourceHeight: 100 });
  });

  it('refuses an output too large for memory', async () => {
    const huge = job({ resize: { kind: 'box', width: 9000, height: 9000, keepAspect: false } });
    await expect(transformImage(source(photo(20, 20)), huge)).rejects.toMatchObject({
      code: 'output-too-large',
    });
  });

  it('works out dimensions', () => {
    const from = { width: 400, height: 200 };
    const box = { kind: 'box', width: 100, height: 100 } as const;
    expect(targetDimensions(from, { ...box, keepAspect: true })).toEqual({
      width: 100,
      height: 50,
    });
    expect(targetDimensions(from, { ...box, keepAspect: false })).toEqual({
      width: 100,
      height: 100,
    });
    expect(targetDimensions(from, { kind: 'percent', percent: 25 })).toEqual({
      width: 100,
      height: 50,
    });
    expect(Math.round(toPixels(5, 'cm', 300))).toBe(591);
    expect(Math.round(toPixels(5, 'cm', 200))).toBe(394);
    expect(toPixels(2, 'in', 300)).toBe(600);
  });
});

describe('DPI', () => {
  it('is stored in JPG files', async () => {
    const { bytes } = await transformImage(source(photo(20, 20)), job({ dpi: 300 }));
    const header = new DataView(bytes);
    expect(kindOf(bytes)).toBe('jpg');
    expect([header.getUint8(13), header.getUint16(14), header.getUint16(16)]).toEqual([
      1, 300, 300,
    ]);
    // Exactly one JFIF header: the next marker isn't another APP0.
    expect(header.getUint16(20)).not.toBe(0xffe0);
  });

  it('is stored in PNG files with a valid checksum', async () => {
    const { bytes } = await transformImage(source(photo(20, 20)), job({ format: 'png', dpi: 300 }));
    const view = new DataView(bytes);
    expect(new TextDecoder().decode(bytes.slice(37, 41))).toBe('pHYs');
    expect(view.getUint32(41)).toBe(11811);
    const { crc32 } = await import('node:zlib');
    expect(view.getUint32(50)).toBe(crc32(new Uint8Array(bytes, 37, 13)));
  });

  it('leaves other formats alone', () => {
    const bytes = new ArrayBuffer(8);
    expect(withDpi(bytes, 'webp', 300)).toBe(bytes);
  });
});

describe('incomplete files', () => {
  it.each(['jpg', 'png', 'webp'] as const)('spots a cut-off %s', async (format) => {
    const { bytes } = await transformImage(source(photo(60, 40)), job({ format, dpi: 300 }));
    expect(isComplete(format, bytes)).toBe(true);
    const half = Math.floor(bytes.byteLength / 2);
    for (const length of [half, bytes.byteLength - 2, 12]) {
      expect(isComplete(format, bytes.slice(0, length))).toBe(false);
    }
  });

  it('spots a cut-off HEIC', () => {
    const heic = new Uint8Array(readFileSync('tests/fixtures/gradient.heic')).buffer;
    expect(isComplete('heic', heic)).toBe(true);
    expect(isComplete('heic', heic.slice(0, 3000))).toBe(false);
  });

  it('accepts a photo with extra data after the end, as some phones add', async () => {
    const { bytes } = await transformImage(source(photo(60, 40)), job({}));
    const longer = new Uint8Array(bytes.byteLength + 500);
    longer.set(new Uint8Array(bytes));
    expect(isComplete('jpg', longer.buffer)).toBe(true);
  });
});
