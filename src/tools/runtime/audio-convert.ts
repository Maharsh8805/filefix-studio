import { BITRATE_FIELD, audioResults, bitrate, formatField, maxMediaMB } from './media-shared';
import { defineRuntime } from './types';
import { z } from './zod';

const FORMATS = ['mp3', 'm4a', 'wav', 'ogg', 'flac'] as const;
const schema = z.object({ format: z.enum(FORMATS), kbps: bitrate });

export const runtime = defineRuntime<z.infer<typeof schema>>({
  schema,
  defaults: { format: 'mp3', kbps: '192' },
  maxFileMB: maxMediaMB,
  fields: [formatField(FORMATS), BITRATE_FIELD],
  run: (files, { format, kbps }, context) =>
    audioResults(files, { format, kbps: Number(kbps) }, '', context),
});
