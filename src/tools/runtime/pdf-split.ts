import { splitPdfFile } from '@/engines/pdf/client';
import { maxPdfMB, pageCount, pdfBlob, stem } from './pdf-shared';
import { defineRuntime, type ToolResult } from './types';
import { z } from './zod';

const WRITTEN = /^\s*\d+(\s*-\s*\d+)?(\s*,\s*\d+(\s*-\s*\d+)?)*\s*,?\s*$/;

const schema = z
  .object({
    by: z.enum(['extract', 'ranges', 'every']),
    pages: z.string(),
    size: z.number('Enter a number.').int('Use a whole number.').min(1).max(1000),
  })
  .refine(({ by, pages }) => by === 'every' || WRITTEN.test(pages), {
    path: ['pages'],
    message: 'Write pages like this: 1-3, 5',
  });

export const runtime = defineRuntime<z.infer<typeof schema>>({
  schema,
  defaults: { by: 'extract', pages: '1', size: 1 },
  maxFileMB: maxPdfMB,
  fields: [
    {
      key: 'by',
      label: 'Split into',
      control: 'select',
      options: [
        { value: 'extract', label: 'One file with the pages I choose' },
        { value: 'ranges', label: 'A separate file for each range' },
        { value: 'every', label: 'Files of equal length' },
      ],
    },
    {
      key: 'pages',
      label: 'Pages',
      control: 'text',
      hint: 'For example: 1-3, 5, 8-10',
      when: ({ by }) => by !== 'every',
    },
    {
      key: 'size',
      label: 'Pages in each file',
      control: 'number',
      min: 1,
      max: 1000,
      when: ({ by }) => by === 'every',
    },
  ],
  run: async (files, { by, pages, size }, { onProgress, signal }) => {
    const results: ToolResult[] = [];
    for (const file of files) {
      const rule = by === 'every' ? { by, size } : { by, pages };
      const parts = await splitPdfFile(file, rule, signal, onProgress);
      for (const part of parts) {
        const range = part.from === part.to ? `page-${part.from}` : `pages-${part.from}-${part.to}`;
        results.push({
          blob: pdfBlob(part.bytes),
          fileName: `${stem(file)}-${by === 'extract' ? 'extract' : range}.pdf`,
          details: [pageCount(part.pages)],
          notes: [],
        });
      }
    }
    return results;
  },
});
