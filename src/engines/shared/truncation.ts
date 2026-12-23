import type { FileKind } from './file-type';

function pngIsComplete(view: DataView): boolean {
  let at = 8;
  while (at + 12 <= view.byteLength) {
    if (view.getUint32(at + 4) === 0x49454e44) return true; // IEND
    at += 12 + view.getUint32(at);
  }
  return false;
}

/**
 * Looks for the end marker after the image data starts. Checking only the end of the file would
 * reject good photos, because some phones add extra data, and checking from the start would find
 * the end of an embedded thumbnail.
 */
function jpgIsComplete(bytes: Uint8Array, view: DataView): boolean {
  let at = 2;
  while (at + 4 <= bytes.length && bytes[at] === 0xff) {
    const marker = bytes[at + 1]!;
    if (marker === 0xff) {
      at++;
      continue;
    }
    at += 2 + view.getUint16(at + 2);
    if (marker !== 0xda) continue;
    for (let i = bytes.indexOf(0xff, at); i !== -1; i = bytes.indexOf(0xff, i + 1)) {
      if (bytes[i + 1] === 0xd9) return true;
    }
    return false;
  }
  return false;
}

function boxesAreComplete(view: DataView): boolean {
  let at = 0;
  while (at + 8 <= view.byteLength) {
    let size = view.getUint32(at);
    if (size === 0) return true; // Runs to the end of the file.
    if (size === 1) {
      if (at + 16 > view.byteLength) return false;
      size = Number(view.getBigUint64(at + 8));
    }
    if (size < 8) return false;
    at += size;
  }
  return at <= view.byteLength;
}

/** Some browsers show a cut-off image as partly blank instead of reporting an error. */
export function isComplete(kind: FileKind, buffer: ArrayBuffer): boolean {
  const view = new DataView(buffer);
  switch (kind) {
    case 'png':
      return pngIsComplete(view);
    case 'jpg':
      return jpgIsComplete(new Uint8Array(buffer), view);
    case 'webp':
      return view.byteLength >= 12 && view.getUint32(4, true) + 8 <= view.byteLength;
    case 'avif':
    case 'heic':
      return boxesAreComplete(view);
    default:
      return true;
  }
}
