import { MEDIA_LIMITS, deviceClass } from '@/config/limits';
import { convertAudio } from '@/engines/media/client';
import type { AudioFormat, AudioJob, MediaInfo } from '@/engines/media/types';
import { formatTime } from '@/lib/format';
import { stem } from './pdf-shared';
import type { RunContext, ToolResult } from './types';
import { z } from './zod';

export const maxMediaMB = () => MEDIA_LIMITS[deviceClass()].maxFileMB;

const LABELS: Record<AudioFormat, string> = {
  mp3: 'MP3',
  m4a: 'M4A (AAC)',
  m4r: 'iPhone ringtone (M4R)',
  wav: 'WAV (no quality loss, large)',
  ogg: 'OGG (Opus)',
  flac: 'FLAC (no quality loss)',
};
const BITRATES = ['64', '96', '128', '192', '256', '320'] as const;

export const bitrate = z.enum(BITRATES);
export const isCompressed = ({ format }: { format: AudioFormat }) =>
  format !== 'wav' && format !== 'flac';

export const formatField = (formats: readonly AudioFormat[]) =>
  ({
    key: 'format',
    label: 'Save as',
    control: 'select',
    options: formats.map((value) => ({ value, label: LABELS[value] })),
  }) as const;

export const BITRATE_FIELD = {
  key: 'kbps',
  label: 'Quality',
  control: 'select',
  options: BITRATES.map((value) => ({
    value,
    label: `${value} kbps${value === '192' ? ' (recommended)' : value === '64' ? ' (speech)' : ''}`,
  })),
  when: isCompressed,
} as const;

const time = z.number('Enter a time.').min(0, 'Enter 0 or more.');
export const rangeShape = { start: time, end: time.nullable() };
export const rangeInOrder = ({ start, end }: { start: number; end: number | null }) =>
  end === null || start < end;
export const RANGE_ORDER = { path: ['end'], message: 'The end must be after the start.' };
export const RANGE_FIELDS = [
  {
    key: 'start',
    label: 'Start time',
    control: 'number',
    min: 0,
    max: 86_400,
    step: 0.1,
    unit: 'seconds',
  },
  {
    key: 'end',
    label: 'End time',
    control: 'number',
    min: 0,
    max: 86_400,
    step: 0.1,
    unit: 'seconds',
    optional: true,
  },
] as const;

export const describeVideo = ({ duration, video }: MediaInfo, extension: string) => [
  formatTime(duration),
  ...(video ? [`${video.width} × ${video.height}`] : []),
  extension.toUpperCase(),
];

const SPEEDS = ['0.25', '0.5', '0.75', '1.25', '1.5', '1.75', '2', '3', '4'] as const;
export const speed = z.enum(SPEEDS);
export const SPEED_FIELD = {
  key: 'speed',
  label: 'Speed',
  control: 'select',
  options: SPEEDS.map((value) => ({
    value,
    label: `${value}× ${Number(value) < 1 ? 'slower' : 'faster'}`,
  })),
} as const;

/** Says how the volume changed, when a voice was enhanced. */
export function gainNote(gain: number | null | undefined): string[] {
  if (gain === undefined) return [];
  if (gain === null)
    return ['Nothing could be heard in this recording, so its volume is the same.'];
  const decibels = Math.round(Math.abs(gain));
  if (decibels === 0) return ['The volume was already right.'];
  return [`The voice is now ${decibels} dB ${gain > 0 ? 'louder' : 'quieter'}.`];
}

export async function audioResults(
  files: File[],
  job: AudioJob,
  suffix: string,
  { onProgress, signal }: RunContext,
): Promise<ToolResult[]> {
  const results: ToolResult[] = [];
  for (const file of files) {
    const outcome = await convertAudio(file, job, signal, onProgress);
    results.push({
      blob: new Blob([outcome.bytes], { type: outcome.mime }),
      fileName: `${stem(file)}${suffix}.${outcome.extension}`,
      details: [formatTime(outcome.duration), outcome.extension.toUpperCase()],
      notes: gainNote(outcome.gain),
    });
  }
  return results;
}
