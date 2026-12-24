import { VideoTrimEditor } from '@/components/tool-shell/trim-editor';
import { trimVideoFile } from '@/engines/media/client';
import { formatTime } from '@/lib/format';
import { RANGE_FIELDS, RANGE_ORDER, maxMediaMB, rangeInOrder, rangeShape } from './media-shared';
import { stem } from './pdf-shared';
import { defineRuntime, type ToolResult } from './types';
import { z } from './zod';

function explainLead(lead: number, hidden: boolean): string[] {
  if (lead <= 0.2) return [];
  const seconds = `${lead.toFixed(1)} seconds`;
  return [
    hidden
      ? `The file still contains ${seconds} from before your start. Players skip that part, but some editing apps can show it. To remove it, use the exact cut.`
      : `This clip starts ${seconds} early, because a copy has to begin at a keyframe. To start on time, use the exact cut.`,
  ];
}

const schema = z
  .object({ ...rangeShape, cut: z.enum(['fast', 'exact']) })
  .refine(rangeInOrder, RANGE_ORDER);

export const runtime = defineRuntime<z.infer<typeof schema>>({
  schema,
  defaults: { start: 0, end: null, cut: 'fast' },
  maxFileMB: maxMediaMB,
  Editor: VideoTrimEditor,
  fields: [
    ...RANGE_FIELDS,
    {
      key: 'cut',
      label: 'Cut',
      control: 'select',
      options: [
        { value: 'fast', label: 'Fast: original quality' },
        { value: 'exact', label: 'Exact: slower' },
      ],
      hint: 'A fast cut can leave a few seconds from before your start in the file. Use the exact cut to remove something private.',
    },
  ],
  run: async (files, { start, end, cut }, { onProgress, signal }) => {
    const results: ToolResult[] = [];
    for (const file of files) {
      const job = { range: { start, end: end ?? undefined }, exact: cut === 'exact' };
      const result = await trimVideoFile(file, job, signal, onProgress);
      const { bytes, mime, extension, duration, video } = result;
      results.push({
        blob: new Blob([bytes], { type: mime }),
        fileName: `${stem(file)}-trimmed.${extension}`,
        details: [
          formatTime(duration),
          ...(video ? [`${video.width} × ${video.height}`] : []),
          extension.toUpperCase(),
        ],
        notes: explainLead(result.lead, result.leadHidden),
      });
    }
    return results;
  },
});
