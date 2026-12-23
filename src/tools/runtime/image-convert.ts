import { QUALITY_FIELD, maxFileMB, runImageJob } from './image-shared';
import { defineRuntime } from './types';
import { z } from './zod';

const schema = z.object({
  format: z.enum(['jpg', 'png', 'webp', 'avif']),
  quality: z.number().min(30).max(100),
});

export const runtime = defineRuntime<z.infer<typeof schema>>({
  schema,
  defaults: { format: 'jpg', quality: 90 },
  maxFileMB,
  fields: [
    {
      key: 'format',
      label: 'Convert to',
      control: 'select',
      options: [
        { value: 'jpg', label: 'JPG' },
        { value: 'png', label: 'PNG' },
        { value: 'webp', label: 'WEBP' },
        { value: 'avif', label: 'AVIF (slower)' },
      ],
    },
    { ...QUALITY_FIELD, when: (settings) => settings.format !== 'png' },
  ],
  run: (files, { format, quality }, context) =>
    runImageJob(files, { format, quality }, '', context),
});
