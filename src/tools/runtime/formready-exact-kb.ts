import { inOrder, optionalKB, RANGE_ERROR } from './formready-shared';
import { maxFileMB, runImageJob } from './image-shared';
import { defineRuntime } from './types';
import { z } from './zod';

const schema = z
  .object({
    minKB: optionalKB,
    maxKB: z
      .number('Enter a size.')
      .positive('Enter a number above 0.')
      .max(100_000, 'That size is too large.'),
    format: z.enum(['jpg', 'png']),
  })
  .refine(inOrder, RANGE_ERROR);

export const runtime = defineRuntime<z.infer<typeof schema>>({
  schema,
  defaults: { minKB: 20, maxKB: 50, format: 'jpg' },
  maxFileMB,
  fields: [
    {
      key: 'minKB',
      label: 'Minimum size',
      control: 'number',
      min: 0,
      max: 100_000,
      unit: 'KB',
      optional: true,
    },
    { key: 'maxKB', label: 'Maximum size', control: 'number', min: 1, max: 100_000, unit: 'KB' },
    {
      key: 'format',
      label: 'Save as',
      control: 'select',
      options: [
        { value: 'jpg', label: 'JPG' },
        { value: 'png', label: 'PNG' },
      ],
    },
  ],
  run: (files, { minKB, maxKB, format }, context) =>
    runImageJob(
      files,
      {
        format,
        quality: 95,
        target: { maxKB, minKB: minKB ?? undefined },
        optimisePng: true,
        keepIfSmaller: true,
      },
      `-${maxKB}kb`,
      context,
      minKB ? `between ${minKB} and ${maxKB} KB` : `under ${maxKB} KB`,
    ),
});
