import { editVideoFile } from '@/engines/media/client';
import { describeVideo, maxMediaMB } from './media-shared';
import { stem } from './pdf-shared';
import { defineRuntime, type ToolResult } from './types';
import { z } from './zod';

const schema = z.object({
  size: z.enum(['1080', '720', '480', '360', 'custom']),
  side: z
    .int('Enter a whole number.')
    .min(100, 'Enter 100 or more.')
    .max(2160, 'Enter 2160 or less.'),
});

export const runtime = defineRuntime<z.infer<typeof schema>>({
  schema,
  defaults: { size: '720', side: 720 },
  maxFileMB: maxMediaMB,
  fields: [
    {
      key: 'size',
      label: 'New resolution',
      control: 'select',
      options: [
        { value: '1080', label: '1080p (Full HD)' },
        { value: '720', label: '720p (HD)' },
        { value: '480', label: '480p' },
        { value: '360', label: '360p' },
        { value: 'custom', label: 'Custom' },
      ],
      hint: 'The number is the shorter side in pixels. The longer side follows, so nothing is stretched.',
    },
    {
      key: 'side',
      label: 'Shorter side',
      control: 'number',
      min: 100,
      max: 2160,
      unit: 'px',
      when: ({ size }) => size === 'custom',
    },
  ],
  run: async (files, { size, side: custom }, { onProgress, signal }) => {
    const results: ToolResult[] = [];
    const side = size === 'custom' ? custom : Number(size);
    for (const file of files) {
      const outcome = await editVideoFile(file, { format: 'auto', side }, signal, onProgress);
      const before = Math.min(outcome.source.width, outcome.source.height);
      const notes: string[] = [];
      if (before < side - 1) {
        notes.push(
          `The original is only ${before}p. Enlarging it makes the file bigger but can’t add detail.`,
        );
      }
      if (outcome.copied) notes.push('The video already had this resolution, so it was copied.');
      results.push({
        blob: new Blob([outcome.bytes], { type: outcome.mime }),
        fileName: `${stem(file)}-${side}p.${outcome.extension}`,
        details: describeVideo(outcome, outcome.extension),
        notes,
      });
    }
    return results;
  },
});
