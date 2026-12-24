import type { FileKind } from '../shared/file-type';
import { readJpegInfo } from './jpeg-info';
import type { ImageFormat } from './types';

export function crc32(bytes: Uint8Array): number {
  let crc = ~0;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return ~crc >>> 0;
}

export function insert(
  source: Uint8Array,
  at: number,
  remove: number,
  extra: Uint8Array,
): ArrayBuffer {
  const output = new Uint8Array(source.length - remove + extra.length);
  output.set(source.subarray(0, at));
  output.set(extra, at);
  output.set(source.subarray(at + remove), at + extra.length);
  return output.buffer;
}

/** Records the print resolution. WEBP and AVIF have no standard place for it, so they're unchanged. */
export function withDpi(buffer: ArrayBuffer, format: ImageFormat, dpi: number): ArrayBuffer {
  const bytes = new Uint8Array(buffer);
  if (format === 'jpg') {
    const app0 = new Uint8Array([
      0xff,
      0xe0,
      0,
      16,
      0x4a,
      0x46,
      0x49,
      0x46,
      0,
      1,
      1,
      1,
      dpi >> 8,
      dpi & 255,
      dpi >> 8,
      dpi & 255,
      0,
      0,
    ]);
    const hasJfif = bytes[2] === 0xff && bytes[3] === 0xe0;
    return insert(bytes, 2, hasJfif ? 2 + ((bytes[4]! << 8) | bytes[5]!) : 0, app0);
  }
  if (format === 'png') {
    const chunk = new Uint8Array(21);
    const view = new DataView(chunk.buffer);
    const perMetre = Math.round(dpi / 0.0254);
    view.setUint32(0, 9);
    chunk.set([0x70, 0x48, 0x59, 0x73], 4);
    view.setUint32(8, perMetre);
    view.setUint32(12, perMetre);
    chunk[16] = 1;
    view.setUint32(17, crc32(chunk.subarray(4, 17)));
    // Straight after the signature (8 bytes) and IHDR chunk (25 bytes). Our encoders write no pHYs.
    return insert(bytes, 33, 0, chunk);
  }
  return buffer;
}

/** The print resolution a JPG or PNG records, if any. */
export function readDpi(bytes: Uint8Array, kind: FileKind): number | undefined {
  if (kind === 'jpg') return readJpegInfo(bytes)?.dpi;
  if (kind !== 'png') return undefined;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (let at = 8; at + 21 <= bytes.length; at += 12 + view.getUint32(at)) {
    const type = view.getUint32(at + 4);
    // pHYs, with a unit of 1 for metres. It always comes before IDAT.
    if (type === 0x70485973) {
      return bytes[at + 16] === 1 ? Math.round(view.getUint32(at + 8) * 0.0254) : undefined;
    }
    if (type === 0x49444154) return undefined;
  }
  return undefined;
}
