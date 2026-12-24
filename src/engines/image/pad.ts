import { crc32, insert } from './dpi';
import type { ImageFormat } from './types';

const MAX_COMMENT = 65_533;

/**
 * Adds an empty comment so the file reaches a form's minimum size. The picture doesn't change.
 * Returns the file untouched if the format has no safe place for one.
 */
export function padToSize(buffer: ArrayBuffer, format: ImageFormat, size: number): ArrayBuffer {
  const bytes = new Uint8Array(buffer);
  const missing = size - bytes.length;
  if (missing <= 0) return buffer;

  if (format === 'jpg') {
    // After the JFIF header, which has to come first.
    const hasJfif = bytes[2] === 0xff && bytes[3] === 0xe0;
    const at = hasJfif ? 4 + ((bytes[4]! << 8) | bytes[5]!) : 2;
    const count = Math.ceil(missing / (MAX_COMMENT + 4));
    const each = Math.max(0, Math.ceil(missing / count) - 4);
    const comments = new Uint8Array(count * (each + 4)).fill(0x20);
    for (let i = 0; i < count; i++) {
      comments.set([0xff, 0xfe, (each + 2) >> 8, (each + 2) & 255], i * (each + 4));
    }
    return insert(bytes, at, 0, comments);
  }
  if (format === 'png') {
    const keyword = 'Comment';
    const text = Math.max(keyword.length + 1, missing - 12);
    const chunk = new Uint8Array(text + 12).fill(0x20);
    const view = new DataView(chunk.buffer);
    view.setUint32(0, text);
    chunk.set(new TextEncoder().encode(`tEXt${keyword}\0`), 4);
    view.setUint32(text + 8, crc32(chunk.subarray(4, text + 8)));
    return insert(bytes, 33, 0, chunk);
  }
  return buffer;
}
