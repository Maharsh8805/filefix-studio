import {
  MkvOutputFormat,
  Mp4OutputFormat,
  Quality,
  WebMOutputFormat,
  canEncodeVideo,
  type ConversionAudioOptions,
  type Input,
  type OutputFormat,
} from 'mediabunny';
import { ToolError } from '../shared/errors';
import type { ReportStage } from '../shared/worker-client';
import { clampRange } from './audio';
import { convert, describe, openMedia } from './convert';
import { ensureEncoder } from './encoders';
import { planVideo, type VideoPlan } from './plan';
import type {
  CompressVideoJob,
  CompressVideoOutcome,
  MediaOutcome,
  TrimVideoJob,
  TrimVideoOutcome,
} from './types';

const MAX_ATTEMPTS = 3;

export async function openVideo(file: Blob) {
  const input = await openMedia(file);
  const info = await describe(input);
  const track = await input.getPrimaryVideoTrack();
  if (!info.video || !track) throw new ToolError('no-video');
  return { input, info: { ...info, video: info.video }, track };
}

/** The real length and dimensions of a finished file. */
export async function inspectResult(result: {
  bytes: ArrayBuffer;
  mime: string;
  extension: string;
}): Promise<MediaOutcome> {
  const input = await openMedia(new Blob([result.bytes]));
  try {
    return { ...result, ...(await describe(input)) };
  } finally {
    input.dispose();
  }
}

/** Re-encodes the sound if possible. Otherwise it is copied, which some older browsers need. */
export async function audioOptions(
  input: Input,
  codec: 'aac' | 'opus',
  bitrate: number,
): Promise<ConversionAudioOptions> {
  const track = await input.getPrimaryAudioTrack();
  if (!track || !(await track.canDecode())) return { codec };
  const rate = await track.getSampleRate();
  const settings = {
    sampleRate: codec === 'aac' && rate === 44_100 ? rate : 48_000,
    numberOfChannels: Math.min(2, await track.getNumberOfChannels()),
  };
  await ensureEncoder(codec, { ...settings, bitrate });
  return { codec, ...settings, quality: new Quality({ bitrate }) };
}

async function chooseEncoder({ width, height }: VideoPlan) {
  if (await canEncodeVideo('avc', { width, height })) {
    return { video: 'avc', audio: 'aac', format: () => new Mp4OutputFormat() } as const;
  }
  if (await canEncodeVideo('vp9', { width, height })) {
    return { video: 'vp9', audio: 'opus', format: () => new WebMOutputFormat() } as const;
  }
  throw new ToolError('unsupported-browser');
}

export async function compressVideo(
  file: Blob,
  { maxBytes, maxSide }: CompressVideoJob,
  report: ReportStage,
): Promise<CompressVideoOutcome> {
  report(0.01, 'Opening video');
  const { input, info, track } = await openVideo(file);
  try {
    const base = { rough: false, fit: 'met' } as const;
    if (file.size <= maxBytes) {
      const bytes = await file.arrayBuffer();
      return { ...base, ...info, bytes, mime: file.type, extension: '', unchanged: true };
    }
    if (!(await track.canDecode())) throw new ToolError('unsupported-codec');
    const { averageFrameRate } = await track.computeFrameRateMetrics();
    const source = {
      ...info.video,
      duration: info.duration,
      hasAudio: info.hasAudio,
      fps: averageFrameRate || 30,
      bytes: file.size,
    };

    let budget = maxBytes;
    for (let attempt = 1; ; attempt++) {
      const plan = planVideo(source, budget, maxSide);
      if (!plan) throw new ToolError('target-too-small');
      const encoder = await chooseEncoder(plan);
      const { width, height } = plan;
      const result = await convert(
        input,
        encoder.format(),
        {
          video: {
            codec: encoder.video,
            quality: new Quality({ bitrate: Math.round(plan.videoBps) }),
            width,
            height,
            fit: 'fill',
            frameRate: plan.fps,
            forceTranscode: true,
          },
          audio: await audioOptions(input, encoder.audio, plan.audioBps),
        },
        report,
        attempt === 1 ? 'Compressing video' : 'Adjusting to fit the size',
      );
      const size = result.bytes.byteLength;
      if (size <= maxBytes || attempt === MAX_ATTEMPTS) {
        const fit = size <= maxBytes ? 'met' : 'too-big';
        return { ...(await inspectResult(result)), unchanged: false, fit, rough: plan.rough };
      }
      // Encoders overshoot by a fairly steady amount, so ask for that much less.
      budget *= (maxBytes / size) * 0.97;
    }
  } finally {
    input.dispose();
  }
}

/** Seconds of video stored before the moment that players start from. */
async function hiddenLead(bytes: ArrayBuffer): Promise<number> {
  const input = await openMedia(new Blob([bytes]));
  try {
    const track = await input.getPrimaryVideoTrack();
    return track ? Math.max(0, -(await input.getFirstTimestamp([track]))) : 0;
  } finally {
    input.dispose();
  }
}

async function containerFor(input: Input): Promise<OutputFormat> {
  const name = (await input.getFormat()).name.toLowerCase();
  if (name.includes('webm')) return new WebMOutputFormat();
  if (name.includes('matroska') || name.includes('mkv')) return new MkvOutputFormat();
  return new Mp4OutputFormat();
}

/**
 * Copying is quick and loses no quality, but a copy must begin at a keyframe. MP4 files can tell
 * players to skip the part before the chosen start. WEBM and MKV files can't, so they start early.
 * An exact cut re-encodes, and leaves that part out, unless a keyframe happens to be there.
 */
export async function trimVideo(
  file: Blob,
  { range, exact }: TrimVideoJob,
  report: ReportStage,
): Promise<TrimVideoOutcome> {
  report(0.01, 'Opening video');
  const { input, info, track } = await openVideo(file);
  try {
    const trim = clampRange(range, info.duration);
    const format = await containerFor(input);
    if (exact) {
      if (!(await track.canDecode())) throw new ToolError('unsupported-codec');
    }
    const result = await convert(
      input,
      format,
      {
        trim,
        copy: exact
          ? { boundaryTolerance: 0.05, shiftTolerance: 0.05 }
          : { shiftTolerance: Infinity },
        // Asking for a quality would force a re-encode.
        video: exact ? { quality: new Quality('high') } : undefined,
      },
      report,
      exact ? 'Cutting video' : 'Copying video',
    );
    const outcome = await inspectResult(result);
    const hidden = await hiddenLead(result.bytes);
    const early = Math.max(0, outcome.duration - (trim.end - trim.start));
    return { ...outcome, lead: hidden || early, leadHidden: hidden > 0 };
  } finally {
    input.dispose();
  }
}
