// @vitest-environment node
import { readFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { PDFDict, PDFDocument, PDFName, PDFRawStream, StandardFonts } from '@cantoo/pdf-lib';
import { init as initJpegDecoder } from '@jsquash/jpeg/decode';
import { init as initJpeg } from '@jsquash/jpeg/encode';
import { initResize } from '@jsquash/resize';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { encodeImage } from '@/engines/image/encode';
import { readJpegInfo } from '@/engines/image/jpeg-info';
import { compressPdf } from '@/engines/pdf/compress';
import { openPdf, readPdfBytes, savePdf, tidy } from '@/engines/pdf/document';
import { imagesToPdf, placeImage } from '@/engines/pdf/from-images';
import { findImages, undoPngFilters } from '@/engines/pdf/images';
import { mergePdfs } from '@/engines/pdf/merge';
import type { CompressJob } from '@/engines/pdf/types';
import { makePng } from '../fixtures/images';

const wasm = (path: string) => WebAssembly.compile(readFileSync(`node_modules/@jsquash/${path}`));
const noReport = () => {};

beforeAll(async () => {
  await initJpeg(await wasm('jpeg/codec/enc/mozjpeg_enc.wasm'));
  await initJpegDecoder(await wasm('jpeg/codec/dec/mozjpeg_dec.wasm'));
  await initResize(await wasm('resize/lib/resize/pkg/squoosh_resize_bg.wasm'));
});

function photo(width: number, height: number): ImageData {
  const image = new ImageData(width, height);
  let seed = 7;
  for (let i = 0; i < width * height; i++) {
    seed = (seed * 16807) % 2147483647;
    const grain = (seed % 21) - 10;
    image.data[i * 4] = 128 + 90 * Math.sin((i % width) / 37) + grain;
    image.data[i * 4 + 1] = 128 + 90 * Math.cos(i / width / 53) + grain;
    image.data[i * 4 + 2] = 110 + grain;
    image.data[i * 4 + 3] = 255;
  }
  return image;
}

const jpeg = (width: number, height: number, quality = 95) =>
  encodeImage(photo(width, height), 'jpg', quality);
const bytesOf = async (document: PDFDocument) =>
  new Uint8Array(await document.save()) as Uint8Array<ArrayBuffer>;
const file = (bytes: BlobPart, name: string) => new File([bytes], name);

async function textPdf(...sizes: [number, number][]) {
  const document = await PDFDocument.create();
  const font = await document.embedFont(StandardFonts.Helvetica);
  sizes.forEach((size, i) =>
    document.addPage(size).drawText(`Page ${i + 1}`, { font, x: 40, y: 40 }),
  );
  return document;
}

async function photoPdf() {
  const document = await textPdf([600, 800]);
  const picture = await document.embedJpg(await jpeg(900, 700));
  document.getPage(0).drawImage(picture, { x: 0, y: 200, width: 600, height: 460 });
  return bytesOf(document);
}

const job = (changes: Partial<CompressJob>): CompressJob => ({
  level: 'balanced',
  allowRaster: false,
  ...changes,
});
const noRenderer = vi.fn(async () => {
  throw new Error('should not render');
});

describe('merging', () => {
  it('keeps every page in order', async () => {
    const a = file(await bytesOf(await textPdf([300, 400], [310, 410])), 'a.pdf');
    const b = file(await bytesOf(await textPdf([500, 600])), 'b.pdf');
    const result = await mergePdfs([b, a], noReport);
    const merged = await PDFDocument.load(result.bytes);
    expect(result.pages).toBe(3);
    expect(merged.getPages().map((page) => page.getWidth())).toEqual([500, 300, 310]);
  });

  it('names the file that can’t be read', async () => {
    const good = file(await bytesOf(await textPdf([300, 400])), 'good.pdf');
    const cases = [
      [file('%PDF-1.7 nonsense', 'bad.pdf'), 'corrupt-file'],
      [file('hello', 'text.pdf'), 'wrong-type'],
      [file('', 'empty.pdf'), 'empty-file'],
    ] as const;
    for (const [bad, code] of cases) {
      await expect(mergePdfs([good, bad], noReport)).rejects.toMatchObject({
        code,
        fileName: bad.name,
      });
    }
  });
});

describe('opening', () => {
  it('explains password protection', async () => {
    const document = await textPdf([300, 400]);
    document.encrypt({ userPassword: 'secret', ownerPassword: 'owner' });
    await expect(openPdf(await bytesOf(document))).rejects.toMatchObject({
      code: 'password-protected',
    });
  });

  it('accepts data before the start of the PDF', async () => {
    const bytes = await bytesOf(await textPdf([300, 400]));
    const shifted = await readPdfBytes(new Blob(['junk\n', bytes]));
    expect(shifted.length).toBe(bytes.length + 5);
  });
});

describe('images to PDF', () => {
  it('places pictures on the page', () => {
    const wide = { width: 1000, height: 500 };
    const a4 = placeImage(wide, { size: 'a4', orientation: 'auto', marginMm: 0 });
    expect(a4.page).toEqual([841.89, 595.28]);
    expect(a4.width).toBeCloseTo(841.89);
    expect(a4.y).toBeCloseTo((595.28 - a4.height) / 2);
    const portrait = placeImage(wide, { size: 'letter', orientation: 'portrait', marginMm: 25.4 });
    expect(portrait).toMatchObject({ page: [612, 792], x: 72, width: 468, height: 234 });
    const fit = placeImage(wide, { size: 'fit', orientation: 'auto', marginMm: 0 });
    expect(fit).toMatchObject({ page: [750, 375], x: 0, width: 750 });
    const huge = placeImage(
      { width: 90_000, height: 10 },
      { size: 'fit', orientation: 'auto', marginMm: 0 },
    );
    expect(huge.page[0]).toBeCloseTo(14_400);
  });

  it('embeds upright JPG files without re-encoding them', async () => {
    const original = new Uint8Array(await jpeg(200, 100));
    const files = [file(original, 'a.jpg'), file(new Uint8Array(makePng(50, 80)), 'b.png')];
    const layout = { size: 'fit', orientation: 'auto', marginMm: 0 } as const;
    const result = await imagesToPdf(files, layout, 50, noReport);
    const document = await PDFDocument.load(result.bytes);
    expect(document.getPages().map((page) => page.getSize())).toEqual([
      { width: 150, height: 75 },
      { width: 37.5, height: 60 },
    ]);
    const [picture] = findImages(document);
    expect(picture!.stream.getContents()).toEqual(original);
  });

  it('names an incomplete image', async () => {
    const cut = file((await jpeg(200, 100)).slice(0, 900), 'cut.jpg');
    const layout = { size: 'a4', orientation: 'auto', marginMm: 0 } as const;
    await expect(imagesToPdf([cut], layout, 50, noReport)).rejects.toMatchObject({
      code: 'corrupt-file',
      fileName: 'cut.jpg',
    });
  });
});

describe('compressing', () => {
  it('reaches a target by compressing pictures and keeps the text', async () => {
    const original = await photoPdf();
    expect(original.length).toBeGreaterThan(200_000);
    const result = await compressPdf(original, job({ target: { maxKB: 100 } }), noRenderer);
    expect(result).toMatchObject({ method: 'images', fit: 'met', pages: 1, signed: false });
    expect(result.bytes.byteLength).toBeLessThanOrEqual(100_000);
    const page = (await PDFDocument.load(result.bytes)).getPage(0);
    const fonts = page.node.Resources()!.lookup(PDFName.of('Font'), PDFDict);
    expect(fonts.keys()).toHaveLength(1);
  });

  it('makes stronger levels smaller', async () => {
    const original = await photoPdf();
    const sizes = [];
    for (const level of ['light', 'balanced', 'strong'] as const) {
      sizes.push((await compressPdf(original, job({ level }), noRenderer)).bytes.byteLength);
    }
    expect(sizes[0]).toBeLessThan(original.length);
    expect(sizes[1]).toBeLessThan(sizes[0]!);
    expect(sizes[2]).toBeLessThan(sizes[1]!);
  });

  it('returns a file that already fits', async () => {
    const original = await bytesOf(await textPdf([300, 400]));
    const result = await compressPdf(original, job({ target: { maxKB: 500 } }), noRenderer);
    expect(result).toMatchObject({ method: 'unchanged', fit: 'met' });
    expect(result.bytes).toBe(original.buffer);
  });

  it('turns pages into pictures only when allowed and needed', async () => {
    const original = await photoPdf();
    const target = { maxKB: 12 };
    const refused = await compressPdf(original, job({ target }), noRenderer);
    expect(refused.fit).toBe('too-big');

    const close = vi.fn(async () => {});
    const render = async (_page: number, dpi: number) => ({
      image: new ImageData(
        new Uint8ClampedArray(Math.round(dpi * 4) * Math.round(dpi * 5) * 4).fill(255),
        Math.round(dpi * 4),
        Math.round(dpi * 5),
      ),
      width: 288,
      height: 360,
    });
    const result = await compressPdf(original, job({ target, allowRaster: true }), async () => ({
      pages: 1,
      render,
      close,
    }));
    expect(result).toMatchObject({ method: 'raster', fit: 'met' });
    expect(close).toHaveBeenCalled();
    const page = (await PDFDocument.load(result.bytes)).getPage(0);
    expect(page.getSize()).toEqual({ width: 288, height: 360 });
  });

  it('removes objects nothing uses', async () => {
    const document = await textPdf([300, 400]);
    const before = document.context.enumerateIndirectObjects().length;
    document.context.register(document.context.stream(new Uint8Array(50_000).fill(65)));
    await document.flush();
    tidy(document);
    expect(document.context.enumerateIndirectObjects().length).toBeLessThanOrEqual(before + 5);
    expect((await savePdf(document)).byteLength).toBeLessThan(5_000);
  });
});

describe('pictures inside PDFs', () => {
  function rawImage(document: PDFDocument, entries: Record<string, unknown>, data: Uint8Array) {
    const dict = document.context.obj({
      Type: 'XObject',
      Subtype: 'Image',
      Width: 200,
      Height: 100,
      BitsPerComponent: 8,
      Filter: 'FlateDecode',
      ...entries,
    } as never) as unknown as PDFDict;
    document.context.register(PDFRawStream.of(dict, new Uint8Array(deflateSync(data))));
  }

  it('skips kinds that can’t be re-encoded safely', async () => {
    const document = await PDFDocument.create();
    const pixels = new Uint8Array(200 * 100 * 4);
    rawImage(document, { ColorSpace: 'DeviceCMYK' }, pixels);
    rawImage(document, { ColorSpace: 'DeviceGray', BitsPerComponent: 1 }, pixels);
    rawImage(document, { ColorSpace: 'DeviceRGB', Decode: [1, 0, 1, 0, 1, 0] }, pixels);
    rawImage(document, { ColorSpace: 'DeviceRGB', Mask: [0, 0, 0, 0, 0, 0] }, pixels);
    expect(findImages(document)).toEqual([]);
    rawImage(document, { ColorSpace: 'DeviceGray' }, pixels);
    expect(findImages(document)).toHaveLength(1);
  });

  it('compresses greyscale pictures as greyscale', async () => {
    const document = await textPdf([300, 400]);
    const colour = photo(200, 100);
    const grey = Uint8Array.from({ length: 200 * 100 }, (_, i) => colour.data[i * 4]!);
    rawImage(document, { ColorSpace: 'DeviceGray' }, grey);
    // Attach it to the catalogue so that it counts as used.
    const [picture] = findImages(document);
    document.catalog.set(PDFName.of('Test'), picture!.ref);
    const result = await compressPdf(await bytesOf(document), job({ level: 'strong' }), noRenderer);
    const [after] = findImages(await PDFDocument.load(result.bytes));
    expect(after).toMatchObject({ filters: ['DCTDecode'], channels: 1 });
    expect(readJpegInfo(after!.stream.getContents())?.components).toBe(1);
  });

  it('undoes PNG row filters', () => {
    const rows = [
      [0, 1, 2, 3],
      [1, 5, 1, 1],
      [2, 1, 1, 1],
      [3, 4, 4, 4],
      [4, 1, 1, 1],
    ];
    expect([...undoPngFilters(new Uint8Array(rows.flat()), 3, 1)]).toEqual([
      1, 2, 3, 5, 6, 7, 6, 7, 8, 7, 11, 13, 8, 12, 14,
    ]);
  });
});

describe('readJpegInfo', () => {
  it('reads size, colour and rotation', async () => {
    const plain = new Uint8Array(await jpeg(120, 80));
    expect(readJpegInfo(plain)).toEqual({ width: 120, height: 80, components: 3, orientation: 1 });
    // prettier-ignore
    const exif = [0xff, 0xe1, 0, 34, 0x45, 0x78, 0x69, 0x66, 0, 0, 0x4d, 0x4d, 0, 42, 0, 0, 0, 8,
      0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, 6, 0, 0, 0, 0, 0, 0];
    const turned = new Uint8Array([...plain.subarray(0, 2), ...exif, ...plain.subarray(2)]);
    expect(readJpegInfo(turned)?.orientation).toBe(6);
    expect(readJpegInfo(new Uint8Array([1, 2, 3]))).toBeNull();
  });
});
