import {
  BITRATE_FIELD,
  SPEED_FIELD,
  audioResults,
  bitrate,
  formatField,
  maxMediaMB,
  speed,
} from './media-shared';
import { defineRuntime } from './types';
import { z } from './zod';

const FORMATS = ['mp3', 'm4a', 'wav'] as const;
const schema = z.object({ speed, format: z.enum(FORMATS), kbps: bitrate });

export const runtime = defineRuntime<z.infer<typeof schema>>({
  schema,
  defaults: { speed: '1.5', format: 'mp3', kbps: '192' },
  maxFileMB: maxMediaMB,
  fields: [SPEED_FIELD, formatField(FORMATS), BITRATE_FIELD],
  run: (files, { speed: rate, format, kbps }, context) =>
    audioResults(files, { format, kbps: Number(kbps), speed: Number(rate) }, `-${rate}x`, context),
});
