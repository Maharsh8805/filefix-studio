export type CompressLevel = 'light' | 'balanced' | 'strong';

export type CompressJob = {
  /** Either a size to reach or a level. */
  target?: { maxKB: number };
  level: CompressLevel;
  /** Allow pages to be turned into pictures if nothing else reaches the target. */
  allowRaster: boolean;
};

export type CompressOutcome = {
  bytes: ArrayBuffer;
  pages: number;
  method: 'unchanged' | 'lossless' | 'images' | 'raster';
  fit?: 'met' | 'too-big';
  /** The original had a digital signature, which any change makes invalid. */
  signed: boolean;
};

export type PdfFile = { bytes: ArrayBuffer; pages: number };
export type PageImage = { bytes: ArrayBuffer; width: number; height: number };

export type PageLayout = {
  size: 'a4' | 'letter' | 'fit';
  orientation: 'auto' | 'portrait' | 'landscape';
  marginMm: number;
};
