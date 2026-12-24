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
  /** 2 plays twice as fast, at the same pitch. */
  speed?: number;
  /** How much background noise to remove, from 0 to 1. */
  denoise?: number;
  mono?: boolean;
  /** Clears up a voice and brings it to a standard loudness. */
  enhance?: { clarity: boolean };
};

export type CompressAudioJob = { format: AudioFormat; maxBytes: number };

export type AudioOutcome = MediaOutcome & {
  /** Decibels added to an enhanced recording. Null when it held only silence. */
  gain?: number | null;
};

export type CompressAudioOutcome = MediaOutcome & {
  unchanged: boolean;
  fit: 'met' | 'too-big';
  /** 0 when the file is unchanged. */
  kbps: number;
};

export type EditVideoJob = {
  /** auto: MP4, or WEBM if the browser can't make MP4. */
  format: 'mp4' | 'webm' | 'auto';
  /** The new shorter side, such as 720. */
  side?: number;
  speed?: number;
  mute?: boolean;
};

export type GifJob = {
  range: TimeRange;
  fps: number;
  /** Never enlarged beyond the video. */
  width: number;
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

export type EditVideoOutcome = MediaOutcome & {
  /** The picture was copied, so it lost no quality. */
  copied: boolean;
  source: { width: number; height: number };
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
