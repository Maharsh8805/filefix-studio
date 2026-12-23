import { QUALITY_FIELD, maxFileMB, runImageJob } from './image-shared';
import { defineRuntime } from './types';
import { z } from './zod';

const schema = z.object({
  mode: z.enum(['size', 'quality']),
  target: z
    .number('Enter a size.')
    .min(1, 'Enter 1 or more.')
    .max(100_000, 'That size is too large.'),
  unit: z.enum(['KB', 'MB']),
  quality: z.number().min(30).max(100),
  format: z.enum(['auto', 'original', 'jpg', 'webp', 'avif', 'png']),
});

export const runtime = defineRuntime<z.infer<typeof schema>>({
  schema,
  defaults: { mode: 'size', target: 100, unit: 'KB', quality: 75, format: 'auto' },
  maxFileMB,
  fields: [
    {
      key: 'mode',
      label: 'Compress by',
      control: 'select',
      options: [
        { value: 'size', label: 'Target size' },
        { value: 'quality', label: 'Quality' },
      ],
    },
    {
      key: 'target',
      label: 'Maximum size',
      control: 'number',
      min: 1,
      max: 100_000,
      when: (settings) => settings.mode === 'size',
    },
    {
      key: 'unit',
      label: 'Unit',
      control: 'select',
      options: [
        { value: 'KB', label: 'KB' },
        { value: 'MB', label: 'MB' },
      ],
      when: (settings) => settings.mode === 'size',
    },
    { ...QUALITY_FIELD, when: (settings) => settings.mode === 'quality' },
    {
      key: 'format',
      label: 'Save as',
      control: 'select',
      options: [
        { value: 'auto', label: 'Automatic' },
        { value: 'original', label: 'Same as original' },
        { value: 'jpg', label: 'JPG' },
        { value: 'webp', label: 'WEBP' },
        { value: 'avif', label: 'AVIF (slower)' },
        { value: 'png', label: 'PNG' },
      ],
      hint: 'Automatic uses JPG, or WEBP if the image has transparent areas.',
    },
  ],
  run: (files, settings, context) => {
    const maxKB = settings.unit === 'MB' ? settings.target * 1000 : settings.target;
    const bySize = settings.mode === 'size';
    return runImageJob(
      files,
      {
        format: settings.format,
        quality: settings.quality,
        target: bySize ? { maxKB } : undefined,
        optimisePng: true,
        keepIfSmaller: true,
      },
      '-compressed',
      context,
      `under ${settings.target} ${settings.unit}`,
    );
  },
});
