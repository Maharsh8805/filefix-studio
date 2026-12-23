import { LIBHEIF_URL } from '@/config/vendor';
import { ToolError } from '../shared/errors';
import { isComplete } from '../shared/truncation';
import { SNIFF_LENGTH, sniffFileKind, type FileKind } from '../shared/file-type';

type HeifImage = {
  get_width(): number;
  get_height(): number;
  display(target: ImageData, done: (result: ImageData | null) => void): void;
  free(): void;
};
type Libheif = {
  ready?: Promise<unknown>;
  HeifDecoder: new () => { decode(bytes: Uint8Array): HeifImage[] };
};

let libheif: Promise<Libheif> | undefined;

/** A separate file, not bundled: it's large, rarely needed, and LGPL requires it be replaceable. */
function loadLibheif(): Promise<Libheif> {
  libheif ??= (async () => {
    const url = new URL(LIBHEIF_URL, self.location.origin).href;
    const { default: create } = (await import(/* turbopackIgnore: true */ url)) as {
      default: () => Libheif | Promise<Libheif>;
    };
    const library = await create();
    await library.ready;
    return library;
  })().catch(() => {
    libheif = undefined;
    throw new ToolError('download-failed');
  });
  return libheif;
}

function checkPixels(width: number, height: number, maxMegapixels: number) {
  if ((width * height) / 1e6 > maxMegapixels) throw new ToolError('too-many-pixels');
}

async function decodeHeic(bytes: ArrayBuffer, maxMegapixels: number): Promise<ImageData> {
  const library = await loadLibheif();
  const [first, ...rest] = new library.HeifDecoder().decode(new Uint8Array(bytes));
  rest.forEach((image) => image.free());
  if (!first) throw new ToolError('corrupt-file');
  try {
    checkPixels(first.get_width(), first.get_height(), maxMegapixels);
    const target = new ImageData(first.get_width(), first.get_height());
    return await new Promise((resolve, reject) =>
      first.display(target, (result) =>
        result ? resolve(target) : reject(new ToolError('corrupt-file')),
      ),
    );
  } finally {
    first.free();
  }
}

/** Reads in strips because iOS limits a canvas to about 16.7 million pixels. */
function readPixels(bitmap: ImageBitmap): ImageData {
  const { width, height } = bitmap;
  const stripHeight = Math.min(height, Math.max(1, Math.floor(8e6 / width)));
  const canvas = new OffscreenCanvas(width, stripHeight);
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new ToolError('unsupported-browser');
  const output = new ImageData(width, height);
  for (let y = 0; y < height; y += stripHeight) {
    const rows = Math.min(stripHeight, height - y);
    context.clearRect(0, 0, width, stripHeight);
    context.drawImage(bitmap, 0, -y);
    output.data.set(context.getImageData(0, 0, width, rows).data, y * width * 4);
  }
  return output;
}

/** For browsers without OffscreenCanvas, such as Safari before 16.4. */
async function decodeWithWasm(kind: FileKind, bytes: ArrayBuffer): Promise<ImageData | null> {
  switch (kind) {
    case 'jpg':
      return (await import('@jsquash/jpeg/decode')).default(bytes, { preserveOrientation: true });
    case 'png':
      return (await import('@jsquash/png/decode')).default(bytes);
    case 'webp':
      return (await import('@jsquash/webp/decode')).default(bytes);
    case 'avif':
      return (await import('@jsquash/avif/decode')).default(bytes);
    default:
      return null;
  }
}

const SUPPORTED: FileKind[] = ['jpg', 'png', 'webp', 'avif', 'heic'];

export async function decodeImage(file: Blob, maxMegapixels: number) {
  const bytes = await file.arrayBuffer();
  if (bytes.byteLength === 0) throw new ToolError('empty-file');
  const kind = sniffFileKind(new Uint8Array(bytes, 0, Math.min(SNIFF_LENGTH, bytes.byteLength)));
  if (!kind || !SUPPORTED.includes(kind)) throw new ToolError('wrong-type');
  if (!isComplete(kind, bytes)) throw new ToolError('corrupt-file');
  if (kind === 'heic') return { image: await decodeHeic(bytes, maxMegapixels), kind, bytes };

  const type = kind === 'jpg' ? 'image/jpeg' : `image/${kind}`;
  const bitmap = await createImageBitmap(new Blob([bytes], { type })).catch(() => {
    throw new ToolError('corrupt-file');
  });
  try {
    checkPixels(bitmap.width, bitmap.height, maxMegapixels);
    if (typeof OffscreenCanvas !== 'undefined') return { image: readPixels(bitmap), kind, bytes };
    const image = await decodeWithWasm(kind, bytes).catch(() => null);
    if (!image) throw new ToolError('corrupt-file');
    return { image, kind, bytes };
  } finally {
    bitmap.close();
  }
}
