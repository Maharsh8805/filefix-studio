import { readPdfText } from '@/engines/pdf/client';
import { maxPdfMB, pageCount, stem } from './pdf-shared';
import { defineRuntime, type ToolResult } from './types';
import { z } from './zod';

const schema = z.object({ numbers: z.boolean() });

export const runtime = defineRuntime<z.infer<typeof schema>>({
  schema,
  defaults: { numbers: false },
  maxFileMB: maxPdfMB,
  fields: [{ key: 'numbers', label: 'Write the page number above each page', control: 'toggle' }],
  run: async (files, { numbers }, { onProgress, signal }) => {
    const results: ToolResult[] = [];
    for (const file of files) {
      const pages = await readPdfText(file, signal, onProgress);
      const empty = pages.filter((page) => !page).length;
      const text = pages
        .map((page, index) => (numbers ? `--- Page ${index + 1} ---\n${page}` : page))
        .filter(Boolean)
        .join('\n\n');
      results.push({
        blob: new Blob([text], { type: 'text/plain' }),
        fileName: `${stem(file)}.txt`,
        details: [pageCount(pages.length), 'TXT'],
        notes: empty
          ? [`${pageCount(empty)} had no text. Scanned pages are pictures, so they can’t be read.`]
          : [],
      });
    }
    return results;
  },
});
