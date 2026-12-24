import { enlargeFile } from '@/engines/ai/client';
import { MIME, imageLimits, maxFileMB } from './image-shared';
import { stem } from './pdf-shared';
import { defineRuntime, type ToolResult } from './types';
import { z } from './zod';

const schema = z.object({ scale: z.enum(['2', '4']) });

export const runtime = defineRuntime<z.infer<typeof schema>>({
  schema,
  defaults: { scale: '2' },
  maxFileMB,
  fields: [
    {
      key: 'scale',
      label: 'Enlarge',
      control: 'select',
      options: [
        { value: '2', label: '2× (twice as wide and tall)' },
        { value: '4', label: '4× (four times as wide and tall)' },
      ],
      hint: 'Without a graphics card your browser can use, this can take a minute or more.',
    },
  ],
  run: async (files, { scale }, { onProgress, signal }) => {
    const results: ToolResult[] = [];
    for (const file of files) {
      const job = {
        scale: scale === '2' ? 2 : 4,
        output: {
          format: 'original',
          quality: 92,
          maxMegapixels: imageLimits().maxMegapixels,
        },
      } as const;
      const outcome = await enlargeFile(file, job, signal, onProgress);
      results.push({
        blob: new Blob([outcome.bytes], { type: MIME[outcome.format] }),
        fileName: `${stem(file)}-${scale}x.${outcome.format}`,
        details: [
          `${outcome.sourceWidth} × ${outcome.sourceHeight} to ${outcome.width} × ${outcome.height}`,
          outcome.format.toUpperCase(),
        ],
        notes: [],
      });
    }
    return results;
  },
});
