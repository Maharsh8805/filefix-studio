import { changeBackgroundOf } from '@/engines/ai/client';
import { colour, toColour } from './ai-shared';
import { MIME, imageLimits, maxFileMB, notesFor } from './image-shared';
import { stem } from './pdf-shared';
import { defineRuntime, type ToolResult } from './types';
import { z } from './zod';

const schema = z.object({
  subject: z.enum(['person', 'object']),
  background: z.enum(['none', 'white', 'custom']),
  colour,
});

export const runtime = defineRuntime<z.infer<typeof schema>>({
  schema,
  defaults: { subject: 'person', background: 'none', colour: '#2563eb' },
  maxFileMB,
  fields: [
    {
      key: 'subject',
      label: 'What’s in the photo?',
      control: 'select',
      options: [
        { value: 'person', label: 'A person or people' },
        { value: 'object', label: 'An object, animal or product' },
      ],
      hint: 'Each choice uses a different model, so picking the right one matters.',
    },
    {
      key: 'background',
      label: 'New background',
      control: 'select',
      options: [
        { value: 'none', label: 'Transparent (PNG)' },
        { value: 'white', label: 'White (JPG)' },
        { value: 'custom', label: 'Another colour (JPG)' },
      ],
    },
    {
      key: 'colour',
      label: 'Colour',
      control: 'color',
      when: ({ background }) => background === 'custom',
    },
  ],
  run: async (files, settings, { onProgress, signal }) => {
    const { subject, background } = settings;
    const results: ToolResult[] = [];
    const fill =
      background === 'none' ? null : toColour(background === 'white' ? '#ffffff' : settings.colour);
    for (const file of files) {
      const output = {
        format: fill ? 'jpg' : 'png',
        quality: 95,
        maxMegapixels: imageLimits().maxMegapixels,
      } as const;
      const job = { subject, fill, output };
      const outcome = await changeBackgroundOf(file, job, signal, onProgress);
      results.push({
        blob: new Blob([outcome.bytes], { type: MIME[outcome.format] }),
        fileName: `${stem(file)}-${fill ? 'background' : 'cutout'}.${outcome.format}`,
        details: [`${outcome.width} × ${outcome.height}`, outcome.format.toUpperCase()],
        notes: notesFor(outcome),
      });
    }
    return results;
  },
});
