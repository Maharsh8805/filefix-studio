import { compressAudioFile } from '@/engines/media/client';
import { formatTime } from '@/lib/format';
import { formatField, maxMediaMB } from './media-shared';
import { stem } from './pdf-shared';
import { defineRuntime, type ToolResult } from './types';
import { z } from './zod';

const FORMATS = ['mp3', 'm4a'] as const;
const schema = z.object({
  targetMB: z
    .number('Enter a size.')
    .min(0.05, 'Enter 0.05 or more.')
    .max(500, 'Enter 500 or less.'),
  format: z.enum(FORMATS),
});

export const runtime = defineRuntime<z.infer<typeof schema>>({
  schema,
  defaults: { targetMB: 5, format: 'mp3' },
  maxFileMB: maxMediaMB,
  fields: [
    {
      key: 'targetMB',
      label: 'Maximum size',
      control: 'number',
      min: 0.05,
      max: 500,
      step: 0.05,
      unit: 'MB',
    },
    formatField(FORMATS),
  ],
  run: async (files, { targetMB, format }, { onProgress, signal }) => {
    const results: ToolResult[] = [];
    for (const file of files) {
      const job = { format, maxBytes: Math.floor(targetMB * 1e6) };
      const outcome = await compressAudioFile(file, job, signal, onProgress);
      const { unchanged, fit, kbps, extension } = outcome;
      const notes: string[] = [];
      if (unchanged) notes.push('Your original already fits, so it’s unchanged.');
      else if (kbps < 56) {
        notes.push(
          'To fit, this was saved in mono at a low bitrate. That’s fine for speech, but music will sound dull.',
        );
      }
      if (fit === 'too-big') notes.push('This is as close as we could get. Try trimming it first.');
      results.push({
        blob: new Blob([outcome.bytes], { type: outcome.mime }),
        fileName: unchanged ? file.name : `${stem(file)}-compressed.${extension}`,
        details: [
          formatTime(outcome.duration),
          ...(unchanged ? [] : [`${kbps} kbps`]),
          extension.toUpperCase(),
        ],
        target: { met: fit === 'met', label: `under ${targetMB} MB` },
        notes,
      });
    }
    return results;
  },
});
