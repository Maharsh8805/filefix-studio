import { compressVideoFile } from '@/engines/media/client';
import { formatTime } from '@/lib/format';
import { maxMediaMB } from './media-shared';
import { stem } from './pdf-shared';
import { defineRuntime, type ToolResult } from './types';
import { z } from './zod';

const schema = z.object({
  targetMB: z
    .number('Enter a size.')
    .min(0.1, 'Enter 0.1 or more.')
    .max(1000, 'Enter 1000 or less.'),
  maxSide: z.enum(['auto', '1080', '720', '480', '360']),
});

export const runtime = defineRuntime<z.infer<typeof schema>>({
  schema,
  defaults: { targetMB: 25, maxSide: 'auto' },
  maxFileMB: maxMediaMB,
  fields: [
    {
      key: 'targetMB',
      label: 'Maximum size',
      control: 'number',
      min: 0.1,
      max: 1000,
      step: 0.1,
      unit: 'MB',
    },
    {
      key: 'maxSide',
      label: 'Largest resolution',
      control: 'select',
      options: [
        { value: 'auto', label: 'Automatic' },
        { value: '1080', label: '1080p' },
        { value: '720', label: '720p' },
        { value: '480', label: '480p' },
        { value: '360', label: '360p' },
      ],
      hint: 'Automatic keeps the resolution unless the video would look blocky at that size.',
    },
  ],
  run: async (files, { targetMB, maxSide }, { onProgress, signal }) => {
    const results: ToolResult[] = [];
    // Counting 1 MB as 1,000,000 bytes also satisfies websites that count 1,048,576.
    const job = {
      maxBytes: Math.floor(targetMB * 1e6),
      maxSide: maxSide === 'auto' ? undefined : Number(maxSide),
    };
    for (const file of files) {
      const outcome = await compressVideoFile(file, job, signal, onProgress);
      const { video, unchanged, fit, rough, duration } = outcome;
      const extension = outcome.extension || file.name.split('.').pop() || 'mp4';
      const notes: string[] = [];
      if (unchanged) notes.push('Your original already fits, so it’s unchanged.');
      if (rough) {
        notes.push(
          'This is a small size for a video this long, so expect a rough picture. A shorter clip or a larger size will look better.',
        );
      }
      if (fit === 'too-big')
        notes.push('This is as close as we could get. Try a lower resolution.');
      results.push({
        blob: new Blob([outcome.bytes], { type: outcome.mime }),
        fileName: unchanged ? file.name : `${stem(file)}-compressed.${extension}`,
        details: [
          formatTime(duration),
          ...(video ? [`${video.width} × ${video.height}`] : []),
          extension.toUpperCase(),
        ],
        target: { met: fit === 'met', label: `under ${targetMB} MB` },
        notes,
      });
    }
    return results;
  },
});
