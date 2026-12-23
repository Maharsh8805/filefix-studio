import type { AVIFModule } from '@jsquash/avif/codec/enc/avif_enc';
import { defaultOptions as avifDefaults } from '@jsquash/avif/meta';
import type { ImageFormat } from './types';

/** The lowest quality that still looks acceptable, and the highest worth its size. */
export const QUALITY_RANGE: Record<ImageFormat, { min: number; max: number }> = {
  jpg: { min: 45, max: 95 },
  webp: { min: 40, max: 95 },
  avif: { min: 35, max: 90 },
  png: { min: 100, max: 100 },
};

/**
 * The AVIF and OxiPNG packages also ship multi-threaded builds. Those need cross-origin isolation,
 * which the site doesn't use, and their self-starting workers hang the Turbopack build. These two
 * functions load the single-threaded builds directly.
 */
let avif: Promise<AVIFModule> | undefined;

async function encodeAvif(image: ImageData, quality: number): Promise<ArrayBuffer> {
  avif ??= import('@jsquash/avif/codec/enc/avif_enc').then(({ default: create }) =>
    create({ noInitialRun: true }),
  );
  const codec = await avif;
  const pixels = new Uint8Array(image.data.buffer);
  const output = codec.encode(pixels, image.width, image.height, {
    ...avifDefaults,
    quality,
    speed: 8,
  });
  if (!output) throw new Error('AVIF encoding failed');
  return output.slice().buffer;
}

async function optimisePngFile(png: ArrayBuffer): Promise<ArrayBuffer> {
  const { default: init, optimise } = await import('@jsquash/oxipng/codec/pkg/squoosh_oxipng');
  await init();
  return optimise(new Uint8Array(png), 2, false, false).slice().buffer as ArrayBuffer;
}

/** Each codec downloads the first time it is needed. */
export async function encodeImage(
  image: ImageData,
  format: ImageFormat,
  quality: number,
  optimisePng = false,
): Promise<ArrayBuffer> {
  switch (format) {
    case 'jpg':
      return (await import('@jsquash/jpeg/encode')).default(image, { quality });
    case 'webp':
      return (await import('@jsquash/webp/encode')).default(image, { quality });
    case 'avif':
      return encodeAvif(image, quality);
    case 'png': {
      const png = await (await import('@jsquash/png/encode')).default(image);
      if (!optimisePng) return png;
      return optimisePngFile(png);
    }
  }
}

export async function resizeImage(
  image: ImageData,
  width: number,
  height: number,
): Promise<ImageData> {
  if (width === image.width && height === image.height) return image;
  const { default: resize } = await import('@jsquash/resize');
  return resize(image, { width, height, method: 'lanczos3', fitMethod: 'stretch' });
}
