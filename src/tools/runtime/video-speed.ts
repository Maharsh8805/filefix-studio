import { editVideoFile } from '@/engines/media/client';
import { SPEED_FIELD, describeVideo, maxMediaMB, speed } from './media-shared';
import { stem } from './pdf-shared';
import { defineRuntime, type ToolResult } from './types';
import { z } from './zod';

const schema = z.object({ speed, sound: z.enum(['keep', 'remove']) });

export const runtime = defineRuntime<z.infer<typeof schema>>({
  schema,
  defaults: { speed: '1.5', sound: 'keep' },
  maxFileMB: maxMediaMB,
  fields: [
    SPEED_FIELD,
    {
      key: 'sound',
      label: 'Sound',
      control: 'select',
      options: [
        { value: 'keep', label: 'Keep, at the same pitch' },
        { value: 'remove', label: 'Remove' },
      ],
    },
  ],
  run: async (files, settings, { onProgress, signal }) => {
    const results: ToolResult[] = [];
    const job = {
      format: 'auto',
      speed: Number(settings.speed),
      mute: settings.sound === 'remove',
    } as const;
    for (const file of files) {
      const outcome = await editVideoFile(file, job, signal, onProgress);
      results.push({
        blob: new Blob([outcome.bytes], { type: outcome.mime }),
        fileName: `${stem(file)}-${settings.speed}x.${outcome.extension}`,
        details: describeVideo(outcome, outcome.extension),
        notes: [],
      });
    }
    return results;
  },
});
