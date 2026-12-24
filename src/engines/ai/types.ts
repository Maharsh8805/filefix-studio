import type { ImageJob, ImageOutcome } from '../image/types';
import type { Subject } from './background';
import type { Paper } from './id-photo';
import type { Colour } from './matte';

export type BackgroundJob = {
  subject: Subject;
  /** null leaves the background transparent. */
  fill: Colour | null;
  /** How to save the result. */
  output: ImageJob;
};

export type EnlargeJob = { scale: 2 | 4; output: ImageJob };

export type IdPhotoJob = {
  width: number;
  height: number;
  dpi: number;
  /** Chin to crown, as a share of the photo's height. */
  headShare: number;
  /** null keeps the original background. */
  fill: Colour | null;
  output: ImageJob;
  sheet?: { copies: number; paper: Paper };
};

export type IdPhotoOutcome = {
  photo: ImageOutcome;
  sheet?: { bytes: ArrayBuffer; width: number; height: number };
  faces: number;
  /** The picture ends above the bottom edge of the photo. */
  cutShort: boolean;
};
