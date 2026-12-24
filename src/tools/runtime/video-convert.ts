import { editVideoFile } from '@/engines/media/client';
import { describeVideo, maxMediaMB } from './media-shared';
import { stem } from './pdf-shared';
import { defineRuntime, type ToolResult } from './types';
import { z } from './zod';

const schema = z.object({ format: z.enum(['mp4', 'webm']) });

export const runtime = defineRuntime<z.infer<typeof schema>>({
  schema,
  defaults: { format: 'mp4' },
  maxFileMB: maxMediaMB,
  fields: [
    {
      key: 'format',
      label: 'Save as',
      control: 'select',
      options: [
        { value: 'mp4', label: 'MP4 (plays almost everywhere)' },
        { value: 'webm', label: 'WEBM (for websites)' },
      ],
    },
  ],
  run: async (files, { format }, { onProgress, signal }) => {
    const results: ToolResult[] = [];
    for (const file of files) {
      const outcome = await editVideoFile(file, { format }, signal, onProgress);
      results.push({
        blob: new Blob([outcome.bytes], { type: outcome.mime }),
        fileName: `${stem(file)}.${outcome.extension}`,
        details: describeVideo(outcome, outcome.extension),
        notes: outcome.copied
          ? ['The picture was copied across without re-encoding, so its quality is unchanged.']
          : [],
      });
    }
    return results;
  },
});
