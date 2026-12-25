import type { FileKind } from '../shared/file-type';
import type { Quad } from './page-corners';
import type { PageShape, ScanLook } from './scan';

export type ImageFormat = 'jpg' | 'png' | 'webp' | 'avif';
export type Rotation = 0 | 90 | 180 | 270;
export type Rect = { x: number; y: number; width: number; height: number };

export type ScaleJob =
  | { kind: 'percent'; percent: number }
  /** With keepAspect the image is fitted inside the box. A missing side follows the other. */
  | {
      kind: 'box';
      width?: number;
      height?: number;
      keepAspect: boolean;
      /** Leave pictures that already fit inside the box alone. Needs keepAspect. */
      shrinkOnly?: boolean;
    };

/** Gives exact dimensions without stretching: cover cuts the edges, contain adds white ones. */
export type FrameJob = { kind: 'frame'; fit: 'cover' | 'contain'; width: number; height: number };

export type ResizeJob = ScaleJob | FrameJob;

export type ScanJob = {
  /** Corners as shares of the width and height, or null to look for the page. */
  corners: Quad | null;
  shape: PageShape;
  look: ScanLook;
};

export type ImageJob = {
  /** Straightens a photographed page before anything else. */
  scan?: ScanJob;
  rotate?: Rotation;
  flipX?: boolean;
  flipY?: boolean;
  /** In pixels, after rotating and flipping. */
  crop?: Rect;
  /** For ink on paper: whiten the paper, and cut away the empty space around the ink. */
  signature?: { clean: boolean; trim: boolean };
  resize?: ResizeJob;
  /** Writing on a white strip below the finished picture. Without a height, it suits the picture. */
  label?: { lines: string[]; height?: number };
  /** Stored in JPG and PNG files so that print sizes are right. */
  dpi?: number;
  /** auto: JPG, or WEBP if the image has transparency. original: keep it, with HEIC becoming JPG. */
  format: ImageFormat | 'auto' | 'original';
  quality: number;
  target?: { maxKB: number; minKB?: number };
  /** Never change the dimensions to reach the target, because the form asks for exact ones. */
  keepSize?: boolean;
  /** Spend longer making PNG files smaller. */
  optimisePng?: boolean;
  /** Return the original file if it already fits, or if re-encoding wouldn't make it smaller. */
  keepIfSmaller?: boolean;
  maxMegapixels: number;
};

export type JoinJob = {
  direction: 'row' | 'column';
  /** Give every picture the same height in a row, or the same width in a column. */
  match: boolean;
  /** As a share of that height or width. */
  gap: number;
  /** Behind the pictures, as #rrggbb. */
  colour: string;
  format: 'jpg' | 'png' | 'webp';
  target?: { maxKB: number };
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
  /** True when a small picture was stretched up to the requested dimensions. */
  enlarged: boolean;
  /** True when blank data was added to reach the minimum size. */
  padded: boolean;
  /** True when trimming was asked for but no ink was found. */
  noInk: boolean;
  /** True when no page was found, so the whole picture was used. */
  noPage: boolean;
  unchanged: boolean;
  /** True when the writing on the strip is too small to read easily. */
  tinyLabel?: boolean;
};

export type ImageFacts = {
  kind: FileKind;
  width: number;
  height: number;
  dpi?: number;
  /** Stored sideways with a note to turn it, which some websites ignore. */
  sideways: boolean;
};

export type ImagePreview = { bitmap: ImageBitmap; width: number; height: number };
