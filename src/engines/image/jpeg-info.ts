export type JpegInfo = {
  width: number;
  height: number;
  /** 1 is greyscale, 3 is colour and 4 is CMYK. */
  components: number;
  /** EXIF orientation. 1 is upright. */
  orientation: number;
  /** Print resolution, if the file records one. */
  dpi?: number;
};

type Exif = { orientation: number; dpi?: number };

function readExif(view: DataView, start: number, end: number): Exif {
  const exif: Exif = { orientation: 1 };
  // "Exif\0\0", then a TIFF header.
  if (end - start < 14 || view.getUint32(start) !== 0x45786966) return exif;
  const tiff = start + 6;
  const little = view.getUint16(tiff) === 0x4949;
  const directory = tiff + view.getUint32(tiff + 4, little);
  if (directory + 2 > end) return exif;
  let resolution = 0;
  let perCm = false;
  const count = view.getUint16(directory, little);
  for (let i = 0; i < count; i++) {
    const entry = directory + 2 + i * 12;
    if (entry + 12 > end) break;
    const tag = view.getUint16(entry, little);
    if (tag === 0x0112) exif.orientation = view.getUint16(entry + 8, little);
    if (tag === 0x0128) perCm = view.getUint16(entry + 8, little) === 3;
    if (tag === 0x011a) {
      const at = tiff + view.getUint32(entry + 8, little);
      if (at + 8 <= end) resolution = view.getUint32(at, little) / view.getUint32(at + 4, little);
    }
  }
  if (resolution > 0 && Number.isFinite(resolution)) {
    exif.dpi = Math.round(resolution * (perCm ? 2.54 : 1));
  }
  return exif;
}

/** Reads the header without decoding. Returns null if it isn't a JPG with a readable header. */
export function readJpegInfo(bytes: Uint8Array): JpegInfo | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let orientation = 1;
  let dpi: number | undefined;
  let at = 2;
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  while (at + 10 <= bytes.length && bytes[at] === 0xff) {
    const marker = bytes[at + 1]!;
    if (marker === 0xff) {
      at++;
      continue;
    }
    const length = view.getUint16(at + 2);
    const isFrame = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
    if (isFrame) {
      const height = view.getUint16(at + 5);
      const width = view.getUint16(at + 7);
      return { width, height, components: bytes[at + 9]!, orientation, dpi };
    }
    // "JFIF". A unit of 0 means the numbers are only a shape, not a resolution.
    if (marker === 0xe0 && at + 16 <= bytes.length && view.getUint32(at + 4) === 0x4a464946) {
      const unit = bytes[at + 11];
      if (unit) dpi = Math.round(view.getUint16(at + 12) * (unit === 2 ? 2.54 : 1));
    }
    if (marker === 0xe1) {
      const exif = readExif(view, at + 4, Math.min(at + 2 + length, bytes.length));
      if (exif.orientation !== 1) orientation = exif.orientation;
      dpi ??= exif.dpi;
    }
    if (marker === 0xda) return null;
    at += 2 + length;
  }
  return null;
}
