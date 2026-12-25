import { numberPdfPages } from '@/engines/pdf/client';
import { maxPdfMB, pageCount, pdfBlob, stem } from './pdf-shared';
import { defineRuntime, type ToolResult } from './types';
import { z } from './zod';

const SIZES = { small: 9, medium: 11, large: 14 };

const schema = z.object({
  style: z.enum(['plain', 'page', 'of', 'page-of']),
  place: z.enum([
    'bottom-middle',
    'bottom-right',
    'bottom-left',
    'top-middle',
    'top-right',
    'top-left',
  ]),
  first: z.number('Enter a number.').int('Use a whole number.').min(0).max(99_999),
  size: z.enum(['small', 'medium', 'large']),
  skipFirst: z.boolean(),
});

export const runtime = defineRuntime<z.infer<typeof schema>>({
  schema,
  defaults: { style: 'plain', place: 'bottom-middle', first: 1, size: 'medium', skipFirst: false },
  maxFileMB: maxPdfMB,
  fields: [
    {
      key: 'style',
      label: 'Numbers look like',
      control: 'select',
      options: [
        { value: 'plain', label: '3' },
        { value: 'page', label: 'Page 3' },
        { value: 'of', label: '3 of 12' },
        { value: 'page-of', label: 'Page 3 of 12' },
      ],
    },
    {
      key: 'place',
      label: 'Position',
      control: 'select',
      options: [
        { value: 'bottom-middle', label: 'Bottom middle' },
        { value: 'bottom-right', label: 'Bottom right' },
        { value: 'bottom-left', label: 'Bottom left' },
        { value: 'top-middle', label: 'Top middle' },
        { value: 'top-right', label: 'Top right' },
        { value: 'top-left', label: 'Top left' },
      ],
    },
    { key: 'first', label: 'Start from', control: 'number', min: 0, max: 99_999 },
    {
      key: 'size',
      label: 'Text size',
      control: 'select',
      options: [
        { value: 'small', label: 'Small' },
        { value: 'medium', label: 'Medium' },
        { value: 'large', label: 'Large' },
      ],
    },
    {
      key: 'skipFirst',
      label: 'Leave the first page without a number',
      control: 'toggle',
      hint: 'For a cover. Counting then starts on the second page.',
    },
  ],
  run: async (files, { size, ...job }, { onProgress, signal }) => {
    const results: ToolResult[] = [];
    for (const file of files) {
      const numbers = { ...job, size: SIZES[size] };
      const { bytes, pages } = await numberPdfPages(file, numbers, signal, onProgress);
      results.push({
        blob: pdfBlob(bytes),
        fileName: `${stem(file)}-numbered.pdf`,
        details: [pageCount(pages)],
        notes: [],
      });
    }
    return results;
  },
});
