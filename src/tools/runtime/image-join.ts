import { joinImageFiles } from '@/engines/image/client';
import { imageLimits, imageResult, maxFileMB } from './image-shared';
import { defineRuntime } from './types';
import { z } from './zod';

const GAPS = { none: 0, small: 0.02, medium: 0.05, large: 0.1 };

const schema = z.object({
  direction: z.enum(['row', 'column']),
  match: z.boolean(),
  gap: z.enum(['none', 'small', 'medium', 'large']),
  colour: z.string().regex(/^#[0-9a-f]{6}$/i),
  format: z.enum(['jpg', 'png', 'webp']),
  maxKB: z
    .number('Enter a size.')
    .min(5, 'Enter 5 or more.')
    .max(100_000, 'That size is too large.')
    .nullable(),
});

export const runtime = defineRuntime<z.infer<typeof schema>>({
  schema,
  defaults: {
    direction: 'row',
    match: true,
    gap: 'small',
    colour: '#ffffff',
    format: 'jpg',
    maxKB: null,
  },
  maxFileMB,
  together: { minFiles: 2, label: 'Joined in this order' },
  fields: [
    {
      key: 'direction',
      label: 'Arrange',
      control: 'select',
      options: [
        { value: 'row', label: 'Side by side' },
        { value: 'column', label: 'One below another' },
      ],
    },
    {
      key: 'gap',
      label: 'Space between',
      control: 'select',
      options: [
        { value: 'none', label: 'None' },
        { value: 'small', label: 'Small' },
        { value: 'medium', label: 'Medium' },
        { value: 'large', label: 'Large' },
      ],
    },
    {
      key: 'match',
      label: 'Make them the same size',
      control: 'toggle',
      hint: 'Same height side by side, or same width one below another. Nothing is cut or stretched.',
    },
    { key: 'colour', label: 'Background colour', control: 'color' },
    {
      key: 'format',
      label: 'Save as',
      control: 'select',
      options: [
        { value: 'jpg', label: 'JPG' },
        { value: 'png', label: 'PNG' },
        { value: 'webp', label: 'WEBP' },
      ],
    },
    {
      key: 'maxKB',
      label: 'Maximum size',
      control: 'number',
      min: 5,
      max: 100_000,
      unit: 'KB',
      optional: true,
    },
  ],
  run: async (files, { gap, maxKB, ...settings }, { onProgress, signal }) => {
    const { maxMegapixels } = imageLimits();
    const outcome = await joinImageFiles(
      files,
      { ...settings, gap: GAPS[gap], target: maxKB ? { maxKB } : undefined, maxMegapixels },
      signal,
      onProgress,
    );
    const result = imageResult(outcome, 'joined', `under ${maxKB} KB`);
    if (outcome.limited) {
      result.notes.push('Together the pictures were too large, so all of them were made smaller.');
    }
    return [result];
  },
});
