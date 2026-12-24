import { AudioTrimEditor } from '@/components/tool-shell/trim-editor';
import {
  BITRATE_FIELD,
  RANGE_FIELDS,
  RANGE_ORDER,
  audioResults,
  bitrate,
  formatField,
  maxMediaMB,
  rangeInOrder,
  rangeShape,
} from './media-shared';
import { defineRuntime } from './types';
import { z } from './zod';

const FORMATS = ['mp3', 'm4r', 'm4a', 'wav', 'ogg', 'flac'] as const;
const fade = z.number('Enter a time.').min(0, 'Enter 0 or more.').max(30, 'Enter 30 or less.');
const schema = z
  .object({ ...rangeShape, fadeIn: fade, fadeOut: fade, format: z.enum(FORMATS), kbps: bitrate })
  .refine(rangeInOrder, RANGE_ORDER);

const FADE = { control: 'number', min: 0, max: 30, step: 0.5, unit: 'seconds' } as const;

export const runtime = defineRuntime<z.infer<typeof schema>>({
  schema,
  defaults: { start: 0, end: null, fadeIn: 0, fadeOut: 0, format: 'mp3', kbps: '192' },
  maxFileMB: maxMediaMB,
  Editor: AudioTrimEditor,
  fields: [
    ...RANGE_FIELDS,
    { key: 'fadeIn', label: 'Fade in', ...FADE },
    { key: 'fadeOut', label: 'Fade out', ...FADE },
    {
      ...formatField(FORMATS),
      hint: 'For an iPhone ringtone, keep the clip to 30 seconds or less.',
    },
    BITRATE_FIELD,
  ],
  run: (files, { start, end, fadeIn, fadeOut, format, kbps }, context) =>
    audioResults(
      files,
      { format, kbps: Number(kbps), range: { start, end: end ?? undefined }, fadeIn, fadeOut },
      '-trimmed',
      context,
    ),
});
