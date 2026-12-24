import {
  AudioSample,
  AudioSampleSink,
  FlacOutputFormat,
  Mp3OutputFormat,
  Mp4OutputFormat,
  OggOutputFormat,
  Quality,
  WavOutputFormat,
  type AudioCodec,
  type ConversionAudioOptions,
  type OutputFormat,
} from 'mediabunny';
import { ToolError } from '../shared/errors';
import type { ReportStage } from '../shared/worker-client';
import { convert, describe, openMedia } from './convert';
import { ensureEncoder } from './encoders';
import type { AudioFormat, AudioJob, MediaOutcome, TimeRange } from './types';

const FORMATS: Record<
  AudioFormat,
  { codec: AudioCodec; output: () => OutputFormat; mime: string; rates: number[] }
> = {
  mp3: {
    codec: 'mp3',
    output: () => new Mp3OutputFormat(),
    mime: 'audio/mpeg',
    rates: [32_000, 44_100, 48_000],
  },
  m4a: {
    codec: 'aac',
    output: () => new Mp4OutputFormat(),
    mime: 'audio/mp4',
    rates: [44_100, 48_000],
  },
  m4r: {
    codec: 'aac',
    output: () => new Mp4OutputFormat(),
    mime: 'audio/mp4',
    rates: [44_100, 48_000],
  },
  wav: { codec: 'pcm-s16', output: () => new WavOutputFormat(), mime: 'audio/wav', rates: [] },
  ogg: { codec: 'opus', output: () => new OggOutputFormat(), mime: 'audio/ogg', rates: [48_000] },
  flac: { codec: 'flac', output: () => new FlacOutputFormat(), mime: 'audio/flac', rates: [] },
};
const KEEPS_EVERYTHING: AudioFormat[] = ['wav', 'flac'];

/** Checks a range against the real length, and fills in the end. */
export function clampRange(range: TimeRange | undefined, duration: number) {
  const start = Math.max(0, range?.start ?? 0);
  const end = Math.min(range?.end ?? duration, duration);
  if (end - start < 0.05) throw new ToolError('empty-range');
  return { start, end };
}

/** How loud the sound should be at a moment, from 0 to 1. */
export function fadeGain(time: number, length: number, fadeIn: number, fadeOut: number): number {
  const rising = fadeIn > 0 ? time / fadeIn : 1;
  const falling = fadeOut > 0 ? (length - time) / fadeOut : 1;
  return Math.max(0, Math.min(1, rising, falling));
}

function applyFade(sample: AudioSample, gainAt: (time: number) => number): AudioSample {
  const { numberOfFrames: frames, numberOfChannels: channels, sampleRate, timestamp } = sample;
  const data = new Float32Array(frames * channels);
  for (let channel = 0; channel < channels; channel++) {
    const plane = data.subarray(channel * frames, (channel + 1) * frames);
    sample.copyTo(plane, { planeIndex: channel, format: 'f32-planar' });
    for (let i = 0; i < frames; i++) plane[i]! *= gainAt(timestamp + i / sampleRate);
  }
  return new AudioSample({
    data,
    format: 'f32-planar',
    numberOfChannels: channels,
    sampleRate,
    timestamp,
  });
}

export async function extractAudio(
  file: Blob,
  job: AudioJob,
  report: ReportStage,
): Promise<MediaOutcome> {
  report(0.01, 'Opening file');
  const input = await openMedia(file);
  try {
    const { duration, hasAudio } = await describe(input);
    if (!hasAudio) throw new ToolError('no-audio');
    const track = (await input.getPrimaryAudioTrack())!;
    if (!(await track.canDecode())) throw new ToolError('unsupported-codec');
    const range = clampRange(job.range, duration);
    const { codec, output, mime, rates } = FORMATS[job.format];
    const rate = await track.getSampleRate();
    const sampleRate = rates.length === 0 || rates.includes(rate) ? rate : rates.at(-1)!;
    // No format here gains from surround sound, and several can't store it.
    const numberOfChannels = Math.min(2, await track.getNumberOfChannels());
    const bitrate = KEEPS_EVERYTHING.includes(job.format) ? undefined : job.kbps * 1000;
    report(0.02, 'Loading engine');
    await ensureEncoder(codec, { sampleRate, numberOfChannels, bitrate });

    const { fadeIn = 0, fadeOut = 0 } = job;
    const length = range.end - range.start;
    const audio: ConversionAudioOptions = {
      codec,
      forceTranscode: true,
      sampleRate,
      numberOfChannels,
      quality: bitrate ? new Quality({ bitrate }) : undefined,
      process:
        fadeIn || fadeOut
          ? (sample) => applyFade(sample, (time) => fadeGain(time, length, fadeIn, fadeOut))
          : undefined,
    };
    const result = await convert(
      input,
      output(),
      { audio, video: { discard: true }, trim: range },
      report,
      'Converting audio',
    );
    return { ...result, mime, extension: job.format, duration: length, hasAudio: true };
  } finally {
    input.dispose();
  }
}

const READ_FULLY_UP_TO = 600;

/** The loudest point in each slice of the file, from 0 to 1, for drawing a waveform. */
export async function readPeaks(file: Blob, count: number) {
  const input = await openMedia(file);
  try {
    const { duration, hasAudio } = await describe(input);
    if (!hasAudio) throw new ToolError('no-audio');
    const track = (await input.getPrimaryAudioTrack())!;
    if (!(await track.canDecode())) throw new ToolError('unsupported-codec');
    const peaks = new Float32Array(count);
    const sink = new AudioSampleSink(track);
    // Reading all of a long recording is slow, so look at one moment in each slice instead.
    const samples =
      duration <= READ_FULLY_UP_TO
        ? sink.samples()
        : sink.samplesAtTimestamps(
            Array.from({ length: count }, (_, i) => ((i + 0.5) * duration) / count),
          );
    for await (const sample of samples) {
      if (!sample) continue;
      const plane = new Float32Array(sample.numberOfFrames);
      sample.copyTo(plane, { planeIndex: 0, format: 'f32-planar' });
      for (let i = 0; i < plane.length; i++) {
        const time = sample.timestamp + i / sample.sampleRate;
        const slice = Math.min(count - 1, Math.max(0, Math.floor((time / duration) * count)));
        peaks[slice] = Math.max(peaks[slice]!, Math.abs(plane[i]!));
      }
      sample.close();
    }
    return { peaks, duration };
  } finally {
    input.dispose();
  }
}
