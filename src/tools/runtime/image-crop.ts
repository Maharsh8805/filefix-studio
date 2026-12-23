import { CropEditor } from '@/components/tool-shell/crop-editor';
import type { Rotation } from '@/engines/image/types';
import { QUALITY_FIELD, maxFileMB, runImageJob } from './image-shared';
import { defineRuntime } from './types';
import { z } from './zod';

const schema = z.object({
  ratio: z.enum(['free', '1:1', '4:5', '16:9', '35:45']),
  rotate: z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]),
  flipX: z.boolean(),
  flipY: z.boolean(),
  crop: z
    .object({ x: z.number(), y: z.number(), width: z.number(), height: z.number() })
    .nullable(),
  format: z.enum(['original', 'jpg', 'png', 'webp']),
  quality: z.number().min(30).max(100),
});

export type CropSettings = z.infer<typeof schema> & { rotate: Rotation };

export const runtime = defineRuntime<CropSettings>({
  schema,
  defaults: {
    ratio: 'free',
    rotate: 0,
    flipX: false,
    flipY: false,
    crop: null,
    format: 'original',
    quality: 92,
  },
  maxFileMB,
  Editor: CropEditor,
  fields: [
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
  run: (files, { rotate, flipX, flipY, crop, format, quality }, context) =>
    runImageJob(
      files,
      { rotate, flipX, flipY, crop: crop ?? undefined, format, quality },
      '-cropped',
      context,
    ),
});
