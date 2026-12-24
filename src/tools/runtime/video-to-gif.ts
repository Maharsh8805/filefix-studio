import { VideoTrimEditor } from '@/components/tool-shell/trim-editor';
import { videoToGifFile } from '@/engines/media/client';
import {
  RANGE_FIELDS,
  RANGE_ORDER,
  describeVideo,
  maxMediaMB,
  rangeInOrder,
  rangeShape,
} from './media-shared';
import { stem } from './pdf-shared';
import { defineRuntime, type ToolResult } from './types';
import { z } from './zod';

const schema = z
  .object({
    ...rangeShape,
    width: z.enum(['240', '320', '480', '640', '800']),
    fps: z.enum(['5', '10', '15', '20', '25']),
  })
  .refine(rangeInOrder, RANGE_ORDER);

export const runtime = defineRuntime<z.infer<typeof schema>>({
  schema,
  defaults: { start: 0, end: null, width: '480', fps: '10' },
  maxFileMB: maxMediaMB,
  Editor: VideoTrimEditor,
  fields: [
    ...RANGE_FIELDS,
    {
      key: 'width',
      label: 'Width',
      control: 'select',
      options: ['240', '320', '480', '640', '800'].map((value) => ({
        value,
        label: `${value} px`,
      })),
      hint: 'A video is never enlarged beyond its own width.',
    },
    {
      key: 'fps',
      label: 'Frames a second',
      control: 'select',
      options: ['5', '10', '15', '20', '25'].map((value) => ({ value, label: value })),
      hint: 'More frames look smoother and make a larger file.',
    },
  ],
  run: async (files, { start, end, width, fps }, { onProgress, signal }) => {
    const results: ToolResult[] = [];
    const job = {
      range: { start, end: end ?? undefined },
      width: Number(width),
      fps: Number(fps),
    };
    for (const file of files) {
      const outcome = await videoToGifFile(file, job, signal, onProgress);
      results.push({
        blob: new Blob([outcome.bytes], { type: outcome.mime }),
        fileName: `${stem(file)}.gif`,
        details: describeVideo(outcome, 'gif'),
        notes:
          outcome.bytes.byteLength > 10e6
            ? ['This is a large GIF. A shorter part or a smaller width will load faster.']
            : [],
      });
    }
    return results;
  },
});
