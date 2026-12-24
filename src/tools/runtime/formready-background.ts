import { changeBackgroundOf } from '@/engines/ai/client';
import { colour, toColour } from './ai-shared';
import { RANGE_ERROR, inOrder, optionalKB } from './formready-shared';
import { MIME, imageLimits, maxFileMB, notesFor } from './image-shared';
import { stem } from './pdf-shared';
import { defineRuntime } from './types';
import { z } from './zod';

const schema = z
  .object({
    background: z.enum(['white', 'custom']),
    colour,
    minKB: optionalKB,
    maxKB: optionalKB,
  })
  .refine(inOrder, RANGE_ERROR);

export const runtime = defineRuntime<z.infer<typeof schema>>({
  schema,
  defaults: { background: 'white', colour: '#dbeafe', minKB: null, maxKB: null },
  maxFileMB,
  fields: [
    {
      key: 'background',
      label: 'New background',
      control: 'select',
      options: [
        { value: 'white', label: 'White' },
        { value: 'custom', label: 'Another colour' },
      ],
      hint: 'Use the colour your form names. White is the safest choice if it doesn’t say.',
    },
    {
      key: 'colour',
      label: 'Colour',
      control: 'color',
      when: ({ background }) => background === 'custom',
    },
    {
      key: 'minKB',
      label: 'Minimum size',
      control: 'number',
      min: 0,
      max: 100_000,
      unit: 'KB',
      optional: true,
    },
    {
      key: 'maxKB',
      label: 'Maximum size',
      control: 'number',
      min: 1,
      max: 100_000,
      unit: 'KB',
      optional: true,
    },
  ],
  run: async ([file], { background, colour: custom, minKB, maxKB }, { onProgress, signal }) => {
    const outcome = await changeBackgroundOf(
      file!,
      {
        subject: 'person',
        fill: toColour(background === 'white' ? '#ffffff' : custom),
        output: {
          format: 'jpg',
          quality: 95,
          target: maxKB ? { maxKB, minKB: minKB ?? undefined } : undefined,
          maxMegapixels: imageLimits().maxMegapixels,
        },
      },
      signal,
      onProgress,
    );
    return [
      {
        blob: new Blob([outcome.bytes], { type: MIME[outcome.format] }),
        fileName: `${stem(file!)}-background.${outcome.format}`,
        details: [`${outcome.width} × ${outcome.height}`, outcome.format.toUpperCase()],
        target:
          maxKB && outcome.fit
            ? {
                met: outcome.fit === 'met',
                label: minKB ? `between ${minKB} and ${maxKB} KB` : `under ${maxKB} KB`,
              }
            : undefined,
        notes: notesFor(outcome),
      },
    ];
  },
});
