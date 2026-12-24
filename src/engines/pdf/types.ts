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

/** Pages in their new order. Index counts from zero, and turn is in degrees clockwise. */
export type PagePlan = { index: number; turn: number }[];

export type SplitRule =
  | { by: 'every'; size: number }
  /** Page numbers as people write them, such as "1-3, 5". */
  | { by: 'ranges' | 'extract'; pages: string };
