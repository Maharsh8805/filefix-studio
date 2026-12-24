import {
  Mp4OutputFormat,
  Quality,
  WebMOutputFormat,
  canEncodeVideo,
  type ConversionAudioOptions,
  type ConversionVideoOptions,
  type Input,
  type VideoSample,
} from 'mediabunny';
import { ToolError } from '../shared/errors';
import type { ReportStage } from '../shared/worker-client';
import { convert } from './convert';
import { effectProcessor } from './effects';
import { createStretcher } from './stretch';
import type { EditVideoJob, EditVideoOutcome } from './types';
import { audioOptions, inspectResult, openVideo } from './video';

const CONTAINERS = {
  mp4: {
    video: 'avc',
    audio: 'aac',
    copyVideo: ['avc'],
    copyAudio: ['aac', 'mp3'],
    format: () => new Mp4OutputFormat(),
  },
  webm: {
    video: 'vp9',
    audio: 'opus',
    copyVideo: ['vp8', 'vp9', 'av1'],
    copyAudio: ['opus', 'vorbis'],
    format: () => new WebMOutputFormat(),
  },
} as const;
const AUDIO_BPS = 160_000;

const even = (value: number) => Math.max(2, 2 * Math.round(value / 2));

/** Scales so that the shorter side is `side`, as in "720p". */
export function sizeForSide({ width, height }: { width: number; height: number }, side: number) {
  const scale = side / Math.min(width, height);
  return { width: even(width * scale), height: even(height * scale) };
}

/** Moves frames to their new times, and drops those that would exceed the original frame rate. */
export function retime(speed: number, fps: number) {
  let lastSlot = -1;
  return (sample: VideoSample): VideoSample | null => {
    const time = sample.timestamp / speed;
    const slot = Math.floor(time * fps + 0.01);
    if (slot === lastSlot) return null;
    lastSlot = slot;
    sample.setTimestamp(time);
    sample.setDuration(sample.duration / speed);
    return sample;
  };
}

async function audioFor(
  input: Input,
  container: (typeof CONTAINERS)['mp4' | 'webm'],
  speed: number,
): Promise<ConversionAudioOptions | undefined> {
  const track = await input.getPrimaryAudioTrack();
  if (!track) return undefined;
  const codec = await track.getCodec();
  if (speed === 1 && (container.copyAudio as readonly unknown[]).includes(codec)) return undefined;
  if (!(await track.canDecode())) throw new ToolError('unsupported-codec');
  const options = await audioOptions(input, container.audio, AUDIO_BPS);
  if (speed === 1) return options;
  const { sampleRate = 48_000, numberOfChannels = 2 } = options;
  const stretcher = createStretcher(numberOfChannels, sampleRate, speed);
  return {
    ...options,
    forceTranscode: true,
    process: effectProcessor(stretcher, await track.computeDuration()),
  };
}

/** Changes the format, resolution or speed. Whatever doesn't have to change is copied. */
export async function editVideo(
  file: Blob,
  { format, side, speed = 1, mute = false }: EditVideoJob,
  report: ReportStage,
): Promise<EditVideoOutcome> {
  report(0.01, 'Opening video');
  const { input, info, track } = await openVideo(file);
  try {
    const size = side ? sizeForSide(info.video, side) : info.video;
    const resized = size.width !== info.video.width || size.height !== info.video.height;
    const codec = await track.getCodec();
    const canCopy = (name: 'mp4' | 'webm') =>
      !resized && speed === 1 && (CONTAINERS[name].copyVideo as readonly unknown[]).includes(codec);
    const canEncode = (name: 'mp4' | 'webm') => canEncodeVideo(CONTAINERS[name].video, size);

    let name = format;
    if (name === 'auto') {
      name = (await canEncode('mp4')) ? 'mp4' : 'webm';
    }
    const container = CONTAINERS[name];
    const copied = canCopy(name);
    let video: ConversionVideoOptions | undefined;
    if (!copied) {
      if (!(await track.canDecode())) throw new ToolError('unsupported-codec');
      if (!(await canEncode(name))) throw new ToolError('unsupported-output');
      const { averageFrameRate } = await track.computeFrameRateMetrics();
      video = {
        codec: container.video,
        quality: new Quality('high'),
        forceTranscode: true,
        ...(resized ? { ...size, fit: 'fill' as const } : {}),
        process: speed === 1 ? undefined : retime(speed, averageFrameRate || 30),
      };
    }
    const result = await convert(
      input,
      container.format(),
      { video, audio: mute ? { discard: true } : await audioFor(input, container, speed) },
      // Progress is measured in the new time.
      (ratio, stage) => report(Math.min(1, ratio * speed), stage),
      copied ? 'Copying video' : 'Converting video',
    );
    return { ...(await inspectResult(result)), copied, source: info.video };
  } finally {
    input.dispose();
  }
}
