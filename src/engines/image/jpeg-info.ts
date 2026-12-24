export type JpegInfo = {
  width: number;
  height: number;
  /** 1 is greyscale, 3 is colour and 4 is CMYK. */
  components: number;
  /** EXIF orientation. 1 is upright. */
  orientation: number;
};

function exifOrientation(view: DataView, start: number, end: number): number {
  // "Exif\0\0", then a TIFF header.
  if (end - start < 14 || view.getUint32(start) !== 0x45786966) return 1;
  const tiff = start + 6;
  const little = view.getUint16(tiff) === 0x4949;
  const directory = tiff + view.getUint32(tiff + 4, little);
  if (directory + 2 > end) return 1;
  const count = view.getUint16(directory, little);
  for (let i = 0; i < count; i++) {
    const entry = directory + 2 + i * 12;
    if (entry + 12 > end) return 1;
    if (view.getUint16(entry, little) === 0x0112) return view.getUint16(entry + 8, little);
  }
  return 1;
}

/** Reads the header without decoding. Returns null if it isn't a JPG with a readable header. */
export function readJpegInfo(bytes: Uint8Array): JpegInfo | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let orientation = 1;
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
      return { width: view.getUint16(at + 7), height, components: bytes[at + 9]!, orientation };
    }
    if (marker === 0xe1) {
      orientation = exifOrientation(view, at + 4, Math.min(at + 2 + length, bytes.length));
    }
    if (marker === 0xda) return null;
    at += 2 + length;
  }
  return null;
}
