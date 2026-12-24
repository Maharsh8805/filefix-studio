export type AudioFormat = 'mp3' | 'm4a' | 'm4r' | 'wav' | 'ogg' | 'flac';
/** In seconds. A missing end means the end of the file. */
export type TimeRange = { start: number; end?: number };

export type AudioJob = {
  format: AudioFormat;
  /** Ignored for WAV and FLAC, which keep everything. */
  kbps: number;
  range?: TimeRange;
  /** In seconds. */
  fadeIn?: number;
  fadeOut?: number;
};

export type CompressVideoJob = {
  maxBytes: number;
  /** Largest allowed shorter side, such as 720. */
  maxSide?: number;
};

export type TrimVideoJob = { range: TimeRange; exact: boolean };

export type MediaInfo = {
  duration: number;
  video?: { width: number; height: number };
  hasAudio: boolean;
};

export type MediaOutcome = MediaInfo & {
  bytes: ArrayBuffer;
  mime: string;
  extension: string;
};

export type TrimVideoOutcome = MediaOutcome & {
  /** Seconds from before the chosen start that a copy had to keep. */
  lead: number;
  /** Players skip the lead, although it is still in the file. */
  leadHidden: boolean;
};

export type CompressVideoOutcome = MediaOutcome & {
  unchanged: boolean;
  fit: 'met' | 'too-big';
  /** The size is so tight for the length that the picture will look rough. */
  rough: boolean;
};
