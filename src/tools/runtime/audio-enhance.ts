import { BITRATE_FIELD, audioResults, bitrate, formatField, maxMediaMB } from './media-shared';
import { defineRuntime } from './types';
import { z } from './zod';

const FORMATS = ['mp3', 'm4a', 'wav'] as const;
const STRENGTHS = { full: 1, natural: 0.85, off: undefined };
const schema = z.object({
  noise: z.enum(['full', 'natural', 'off']),
  clarity: z.boolean(),
  format: z.enum(FORMATS),
  kbps: bitrate,
});

export const runtime = defineRuntime<z.infer<typeof schema>>({
  schema,
  defaults: { noise: 'natural', clarity: true, format: 'mp3', kbps: '192' },
  maxFileMB: maxMediaMB,
  fields: [
    {
      key: 'noise',
      label: 'Noise removal',
      control: 'select',
      options: [
        { value: 'natural', label: 'Natural: leaves a little background' },
        { value: 'full', label: 'Full: as quiet as possible' },
        { value: 'off', label: 'Off' },
      ],
    },
    {
      key: 'clarity',
      label: 'Clearer speech',
      control: 'toggle',
      hint: 'Makes a voice less boomy and its consonants easier to hear.',
    },
    formatField(FORMATS),
    BITRATE_FIELD,
  ],
  run: (files, { noise, clarity, format, kbps }, context) =>
    audioResults(
      files,
      { format, kbps: Number(kbps), denoise: STRENGTHS[noise], enhance: { clarity } },
      '-enhanced',
      context,
    ),
});
