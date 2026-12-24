import { BITRATE_FIELD, audioResults, bitrate, formatField, maxMediaMB } from './media-shared';
import { defineRuntime } from './types';
import { z } from './zod';

const FORMATS = ['mp3', 'm4a', 'wav'] as const;
const schema = z.object({
  strength: z.enum(['full', 'natural']),
  format: z.enum(FORMATS),
  kbps: bitrate,
});

export const runtime = defineRuntime<z.infer<typeof schema>>({
  schema,
  defaults: { strength: 'full', format: 'mp3', kbps: '192' },
  maxFileMB: maxMediaMB,
  fields: [
    {
      key: 'strength',
      label: 'Noise removal',
      control: 'select',
      options: [
        { value: 'full', label: 'Full: as quiet as possible' },
        { value: 'natural', label: 'Natural: leaves a little background' },
      ],
    },
    formatField(FORMATS),
    BITRATE_FIELD,
  ],
  run: (files, { strength, format, kbps }, context) =>
    audioResults(
      files,
      { format, kbps: Number(kbps), denoise: strength === 'full' ? 1 : 0.85 },
      '-clean',
      context,
    ),
});
