import type { ErrorCode } from '../shared/errors';

export type ImageFormat = 'jpg' | 'png' | 'webp' | 'avif';
export type Rotation = 0 | 90 | 180 | 270;
export type Rect = { x: number; y: number; width: number; height: number };

export type ResizeJob =
  | { kind: 'percent'; percent: number }
  /** With keepAspect the image is fitted inside the box. A missing side follows the other. */
  | { kind: 'box'; width?: number; height?: number; keepAspect: boolean };

export type ImageJob = {
  rotate?: Rotation;
  flipX?: boolean;
  flipY?: boolean;
  /** In pixels, after rotating and flipping. */
  crop?: Rect;
  resize?: ResizeJob;
  /** Stored in JPG and PNG files so that print sizes are right. */
  dpi?: number;
  /** auto: JPG, or WEBP if the image has transparency. original: keep it, with HEIC becoming JPG. */
  format: ImageFormat | 'auto' | 'original';
  quality: number;
  target?: { maxKB: number; minKB?: number };
  /** Spend longer making PNG files smaller. */
  optimisePng?: boolean;
  /** Return the original file if it already fits, or if re-encoding wouldn't make it smaller. */
  keepIfSmaller?: boolean;
  maxMegapixels: number;
};

export type ImageOutcome = {
  bytes: ArrayBuffer;
  format: ImageFormat;
  width: number;
  height: number;
  sourceWidth: number;
  sourceHeight: number;
  /** Set when a target size was given. */
  fit?: 'met' | 'too-big' | 'too-small';
  /** True when dimensions were reduced to reach the target. */
  shrunk: boolean;
  flattened: boolean;
  unchanged: boolean;
};

export type ImagePreview = { bitmap: ImageBitmap; width: number; height: number };

/** Errors cross the worker boundary as plain codes, because class instances don't survive it. */
export type WorkerReply<T> = { ok: true; value: T } | { ok: false; code: ErrorCode };

export type ReportStage = (ratio: number, stage: string) => void;
