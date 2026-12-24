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
import { effectProcessor, type Effect } from './effects';
import { ensureEncoder } from './encoders';
import { createStretcher } from './stretch';
import type {
  AudioFormat,
  AudioJob,
  CompressAudioJob,
  AudioOutcome,
  CompressAudioOutcome,
  TimeRange,
} from './types';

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
): Promise<AudioOutcome> {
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
    const { fadeIn = 0, fadeOut = 0, speed = 1, denoise = 0, enhance } = job;
    // The noise remover and the voice enhancer work at 48 kHz only.
    const keepRate = !denoise && !enhance && (rates.length === 0 || rates.includes(rate));
    const sampleRate = keepRate ? rate : (rates.at(-1) ?? 48_000);
    // No format here gains from surround sound, and several can't store it.
    const numberOfChannels = job.mono ? 1 : Math.min(2, await track.getNumberOfChannels());
    const bitrate = KEEPS_EVERYTHING.includes(job.format) ? undefined : job.kbps * 1000;
    report(0.02, 'Loading engine');
    await ensureEncoder(codec, { sampleRate, numberOfChannels, bitrate });

    const length = range.end - range.start;
    const sourceLength = Math.min(length, (await track.computeDuration()) - range.start);
    let process: ConversionAudioOptions['process'];
    let gain: number | null | undefined;
    /** Share of the time spent measuring a voice. */
    let listening = 0;
    let makeCleaner: (() => Effect) | undefined;
    if (denoise) {
      report(0.02, 'Downloading noise remover (≈3 MB)');
      const { createDenoiser, loadDenoiser } = await import('./denoise');
      const library = await loadDenoiser();
      makeCleaner = () => createDenoiser(library, numberOfChannels, denoise);
    }
    if (enhance) {
      const kit = await import('./enhance');
      const { chain } = kit;
      const improve = () => {
        const tone = kit.createTone(numberOfChannels, enhance.clarity);
        return makeCleaner ? chain(makeCleaner(), tone) : tone;
      };
      // The right volume is known only at the end, so the recording is heard twice.
      const meter = kit.createMeter(numberOfChannels);
      const measured = kit.measuredLength(sourceLength);
      listening = measured / (measured + sourceLength);
      let heard = 0;
      const listener: Effect = {
        push(channels) {
          meter.listen(channels);
          heard += channels[0]!.length;
          report((listening * heard) / sampleRate / measured, 'Listening to the recording');
          return channels;
        },
        end: () => Array.from({ length: numberOfChannels }, () => new Float32Array(0)),
      };
      await convert(
        input,
        new WavOutputFormat(),
        {
          audio: {
            codec: 'pcm-s16',
            forceTranscode: true,
            sampleRate,
            numberOfChannels,
            process: effectProcessor(
              chain(kit.createSampler(numberOfChannels, sourceLength), improve(), listener),
              sourceLength,
            ),
          },
          video: { discard: true },
          trim: range,
        },
        () => {},
        '',
      );
      const loudness = meter.loudness();
      gain = loudness === null ? null : kit.gainFor(loudness);
      const leveller = kit.createLeveller(numberOfChannels, gain ?? 0);
      process = effectProcessor(chain(improve(), leveller), sourceLength);
    } else if (makeCleaner) {
      process = effectProcessor(makeCleaner(), sourceLength);
    } else if (speed !== 1) {
      process = effectProcessor(createStretcher(numberOfChannels, sampleRate, speed), sourceLength);
    } else if (fadeIn || fadeOut) {
      process = (sample) => applyFade(sample, (time) => fadeGain(time, length, fadeIn, fadeOut));
    }
    const audio: ConversionAudioOptions = {
      codec,
      forceTranscode: true,
      sampleRate,
      numberOfChannels,
      quality: bitrate ? new Quality({ bitrate }) : undefined,
      process,
    };
    const result = await convert(
      input,
      output(),
      { audio, video: { discard: true }, trim: range },
      // Progress is measured in the new time.
      (ratio, stage) =>
        report(enhance ? listening + ratio * (1 - listening) : Math.min(1, ratio * speed), stage),
      enhance ? 'Improving the voice' : denoise ? 'Removing noise' : 'Converting audio',
    );
    return {
      ...result,
      gain,
      mime,
      extension: job.format,
      duration: length / speed,
      hasAudio: true,
    };
  } finally {
    input.dispose();
  }
}

const STEPS = [32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];
/** Below this, one clear channel sounds better than two rough ones. */
const MONO_BELOW = 56;
const SAFETY = 0.98;

/** Uses the highest bitrate that fits, without going above what the source already had. */
export async function compressAudio(
  file: File,
  { format, maxBytes }: CompressAudioJob,
  report: ReportStage,
): Promise<CompressAudioOutcome> {
  const input = await openMedia(file);
  const info = await describe(input).finally(() => input.dispose());
  if (!info.hasAudio) throw new ToolError('no-audio');
  if (file.size <= maxBytes && file.name.toLowerCase().endsWith(`.${format}`)) {
    const bytes = await file.arrayBuffer();
    const { mime } = FORMATS[format];
    return { ...info, bytes, mime, extension: format, unchanged: true, fit: 'met', kbps: 0 };
  }
  const fits = (maxBytes * 8 * SAFETY) / info.duration / 1000;
  const original = (file.size * 8) / info.duration / 1000;
  const ceiling = STEPS.find((step) => step >= original * 0.95) ?? STEPS.at(-1)!;
  let choice = STEPS.findLastIndex((step) => step <= Math.min(fits, ceiling));
  if (choice < 0) throw new ToolError('target-too-small');
  for (;;) {
    const kbps = STEPS[choice]!;
    const result = await extractAudio(file, { format, kbps, mono: kbps < MONO_BELOW }, report);
    const met = result.bytes.byteLength <= maxBytes;
    if (met || choice === 0) {
      return { ...result, unchanged: false, fit: met ? 'met' : 'too-big', kbps };
    }
    choice--;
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
