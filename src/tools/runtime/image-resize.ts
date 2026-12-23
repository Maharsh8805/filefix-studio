import { toPixels } from '@/engines/image/dimensions';
import { QUALITY_FIELD, maxFileMB, runImageJob } from './image-shared';
import { defineRuntime } from './types';
import { z } from './zod';

const side = z
  .number()
  .positive('Enter a size above 0.')
  .max(20_000, 'That size is too large.')
  .nullable();

const schema = z
  .object({
    unit: z.enum(['px', 'percent', 'cm', 'in']),
    percent: z
      .number('Enter a percentage.')
      .min(1, 'Enter 1 or more.')
      .max(400, 'Enter 400 or less.'),
    width: side,
    height: side,
    dpi: z.number('Enter a DPI.').min(30, 'Enter 30 or more.').max(1200, 'Enter 1200 or less.'),
    keepAspect: z.boolean(),
    format: z.enum(['original', 'jpg', 'png', 'webp']),
    quality: z.number().min(30).max(100),
  })
  .refine((s) => s.unit === 'percent' || s.width !== null || s.height !== null, {
    path: ['width'],
    message: 'Enter a width, a height or both.',
  });

type Settings = z.infer<typeof schema>;
const isPrint = (settings: Settings) => settings.unit === 'cm' || settings.unit === 'in';
const isBox = (settings: Settings) => settings.unit !== 'percent';

export const runtime = defineRuntime<Settings>({
  schema,
  defaults: {
    unit: 'px',
    percent: 50,
    width: 1200,
    height: null,
    dpi: 300,
    keepAspect: true,
    format: 'original',
    quality: 90,
  },
  maxFileMB,
  fields: [
    {
      key: 'unit',
      label: 'Resize by',
      control: 'select',
      options: [
        { value: 'px', label: 'Pixels' },
        { value: 'percent', label: 'Percentage' },
        { value: 'cm', label: 'Centimetres' },
        { value: 'in', label: 'Inches' },
      ],
    },
    {
      key: 'percent',
      label: 'Percentage of original',
      control: 'number',
      min: 1,
      max: 400,
      unit: '%',
      when: (settings) => settings.unit === 'percent',
    },
    {
      key: 'width',
      label: 'Width',
      control: 'number',
      min: 0,
      max: 20_000,
      step: 0.1,
      optional: true,
      when: isBox,
    },
    {
      key: 'height',
      label: 'Height',
      control: 'number',
      min: 0,
      max: 20_000,
      step: 0.1,
      optional: true,
      when: isBox,
    },
    { key: 'dpi', label: 'DPI', control: 'number', min: 30, max: 1200, when: isPrint },
    {
      key: 'keepAspect',
      label: 'Keep proportions',
      control: 'toggle',
      hint: 'With both sides set, the image is fitted inside them. Turn off for exact dimensions.',
      when: isBox,
    },
    {
      key: 'format',
      label: 'Save as',
      control: 'select',
      options: [
        { value: 'original', label: 'Same as original' },
        { value: 'jpg', label: 'JPG' },
        { value: 'png', label: 'PNG' },
        { value: 'webp', label: 'WEBP' },
      ],
    },
    { ...QUALITY_FIELD, when: (settings) => settings.format !== 'png' },
  ],
  run: (files, settings, context) => {
    const { unit, dpi } = settings;
    const pixels = (value: number | null) =>
      value === null || unit === 'percent' ? undefined : toPixels(value, unit, dpi);
    return runImageJob(
      files,
      {
        resize:
          unit === 'percent'
            ? { kind: 'percent', percent: settings.percent }
            : {
                kind: 'box',
                width: pixels(settings.width),
                height: pixels(settings.height),
                keepAspect: settings.keepAspect,
              },
        dpi: isPrint(settings) ? dpi : undefined,
        format: settings.format,
        quality: settings.quality,
      },
      '-resized',
      context,
    );
  },
});
