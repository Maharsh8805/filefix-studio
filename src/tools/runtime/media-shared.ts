import { MEDIA_LIMITS, deviceClass } from '@/config/limits';
import { convertAudio } from '@/engines/media/client';
import type { AudioFormat, AudioJob } from '@/engines/media/types';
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
    label: 'Start',
    control: 'number',
    min: 0,
    max: 86_400,
    step: 0.1,
    unit: 'seconds',
  },
  {
    key: 'end',
    label: 'End',
    control: 'number',
    min: 0,
    max: 86_400,
    step: 0.1,
    unit: 'seconds',
    optional: true,
  },
] as const;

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
      notes: [],
    });
  }
  return results;
}
