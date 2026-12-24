import {
  PDFArray,
  PDFBool,
  PDFDict,
  PDFName,
  PDFNumber,
  PDFRawStream,
  PDFRef,
  PDFStream,
  type PDFDocument,
} from '@cantoo/pdf-lib';
import { unzlibSync } from 'fflate';
import { targetDimensions } from '../image/dimensions';
import { resizeImage } from '../image/encode';
import { readJpegInfo } from '../image/jpeg-info';
import { letPageRespond } from '../shared/yield';

/** A picture inside a PDF that can safely be re-encoded as a JPG. */
export type PdfImage = {
  ref: PDFRef;
  stream: PDFRawStream;
  filters: string[];
  channels: 1 | 3;
  width: number;
  height: number;
};

const name = (value: string) => PDFName.of(value);
const MIN_PIXELS = 10_000;

function numberAt(dict: PDFDict, key: string): number | undefined {
  const value = dict.lookup(name(key));
  return value instanceof PDFNumber ? value.asNumber() : undefined;
}

function filtersOf(dict: PDFDict): string[] {
  const filter = dict.lookup(name('Filter'));
  if (filter instanceof PDFName) return [filter.decodeText()];
  if (!(filter instanceof PDFArray)) return [];
  return filter.asArray().map((item) => (item instanceof PDFName ? item.decodeText() : '?'));
}

function channelsOf(dict: PDFDict): 1 | 3 | null {
  const space = dict.lookup(name('ColorSpace'));
  if (space === name('DeviceRGB')) return 3;
  if (space === name('DeviceGray')) return 1;
  if (space instanceof PDFArray && space.lookup(0) === name('ICCBased')) {
    const profile = space.lookup(1);
    const count = profile instanceof PDFStream ? numberAt(profile.dict, 'N') : undefined;
    if (count === 1 || count === 3) return count;
  }
  return null;
}

/** Skips anything unusual, such as CMYK, palettes, masks and 1-bit scans, to avoid damaging it. */
export function findImages(document: PDFDocument): PdfImage[] {
  const objects = document.context.enumerateIndirectObjects();
  const masks = new Set<unknown>();
  for (const [, object] of objects) {
    if (!(object instanceof PDFStream)) continue;
    masks.add(object.dict.get(name('SMask'))).add(object.dict.get(name('Mask')));
  }
  return objects.flatMap(([ref, stream]) => {
    if (!(stream instanceof PDFRawStream) || masks.has(ref)) return [];
    const { dict } = stream;
    if (dict.lookup(name('Subtype')) !== name('Image')) return [];
    if (dict.lookup(name('ImageMask')) === PDFBool.True || dict.has(name('Decode'))) return [];
    if (dict.lookup(name('Mask')) instanceof PDFArray) return [];
    const softMask = dict.lookup(name('SMask'));
    if (softMask instanceof PDFStream && softMask.dict.has(name('Matte'))) return [];

    const filters = filtersOf(dict);
    const known = ['DCTDecode', 'FlateDecode', 'FlateDecode,DCTDecode'].includes(filters.join());
    const channels = channelsOf(dict);
    const width = numberAt(dict, 'Width') ?? 0;
    const height = numberAt(dict, 'Height') ?? 0;
    if (!known || !channels || width * height < MIN_PIXELS) return [];
    if (numberAt(dict, 'BitsPerComponent') !== 8) return [];
    return [{ ref, stream, filters, channels, width, height }];
  });
}

/** Undoes PNG row filters, which PDFs use to make raw pixels compress better. */
export function undoPngFilters(data: Uint8Array, rowBytes: number, pixelBytes: number) {
  const rows = Math.floor(data.length / (rowBytes + 1));
  const output = new Uint8Array(rows * rowBytes);
  for (let row = 0; row < rows; row++) {
    const filter = data[row * (rowBytes + 1)];
    const from = row * (rowBytes + 1) + 1;
    const to = row * rowBytes;
    for (let i = 0; i < rowBytes; i++) {
      const left = i >= pixelBytes ? output[to + i - pixelBytes]! : 0;
      const up = row > 0 ? output[to + i - rowBytes]! : 0;
      const corner = row > 0 && i >= pixelBytes ? output[to + i - rowBytes - pixelBytes]! : 0;
      let guess = 0;
      if (filter === 1) guess = left;
      else if (filter === 2) guess = up;
      else if (filter === 3) guess = (left + up) >> 1;
      else if (filter === 4) {
        const p = left + up - corner;
        const [a, b, c] = [Math.abs(p - left), Math.abs(p - up), Math.abs(p - corner)];
        guess = a <= b && a <= c ? left : b <= c ? up : corner;
      }
      output[to + i] = data[from + i]! + guess;
    }
  }
  return output;
}

async function decode(image: PdfImage): Promise<ImageData | null> {
  const { width, height, channels, filters, stream } = image;
  let data = stream.getContents();
  if (filters[0] === 'FlateDecode') data = unzlibSync(data);

  if (filters.at(-1) === 'DCTDecode') {
    if (readJpegInfo(data)?.components !== channels) return null;
    // Samples are read without colour conversion, so the PDF's own colour space still applies.
    const { default: decodeJpeg } = await import('@jsquash/jpeg/decode');
    return decodeJpeg(data.slice().buffer as ArrayBuffer, { preserveOrientation: false });
  }

  const params = stream.dict.lookup(name('DecodeParms'));
  const predictor = params instanceof PDFDict ? (numberAt(params, 'Predictor') ?? 1) : 1;
  if (predictor >= 10) data = undoPngFilters(data, width * channels, channels);
  else if (predictor !== 1) return null;
  if (data.length < width * height * channels) return null;

  const output = new ImageData(width, height);
  for (let i = 0; i < width * height; i++) {
    for (let c = 0; c < 3; c++) {
      output.data[i * 4 + c] = data[i * channels + (channels === 3 ? c : 0)]!;
    }
    output.data[i * 4 + 3] = 255;
  }
  return output;
}

export type ImageRecompressor = (
  maxEdge: number,
  quality: number,
  onImage?: (done: number) => void,
) => Promise<void>;

/** Always works from the original pictures, so trying several settings doesn't add up damage. */
export function createRecompressor(document: PDFDocument, images: PdfImage[]): ImageRecompressor {
  const { context } = document;
  return async (maxEdge, quality, onImage) => {
    const { default: encodeJpeg } = await import('@jsquash/jpeg/encode');
    for (const [index, image] of images.entries()) {
      onImage?.(index / images.length);
      await letPageRespond();
      context.assign(image.ref, image.stream);
      const decoded = await decode(image).catch(() => null);
      if (!decoded) continue;
      const box = { kind: 'box', width: maxEdge, height: maxEdge, keepAspect: true } as const;
      const tooBig = Math.max(image.width, image.height) > maxEdge;
      const size = tooBig ? targetDimensions(decoded, box) : decoded;
      const resized = await resizeImage(decoded, size.width, size.height);
      const jpeg = await encodeJpeg(resized, {
        quality,
        // 1 is greyscale and 3 is colour, which must match the PDF's colour space.
        color_space: image.channels === 1 ? 1 : 3,
      });
      if (jpeg.byteLength >= image.stream.getContents().length) continue;
      const dict = image.stream.dict.clone(context);
      dict.set(name('Filter'), name('DCTDecode'));
      dict.delete(name('DecodeParms'));
      dict.set(name('Width'), PDFNumber.of(resized.width));
      dict.set(name('Height'), PDFNumber.of(resized.height));
      context.assign(image.ref, PDFRawStream.of(dict, new Uint8Array(jpeg)));
    }
  };
}
