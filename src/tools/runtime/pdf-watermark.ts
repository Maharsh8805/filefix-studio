import { watermarkPdf } from '@/engines/pdf/client';
import { drawWatermark } from '@/engines/pdf/watermark-image';
import { maxPdfMB, pageCount, pdfBlob, stem } from './pdf-shared';
import { defineRuntime, type ToolResult } from './types';
import { z } from './zod';

const schema = z.object({
  text: z.string().trim().min(1, 'Enter some words.').max(80, 'Use 80 characters or fewer.'),
  size: z.enum(['small', 'medium', 'large']),
  strength: z.number().min(5).max(100),
  colour: z.string().regex(/^#[0-9a-f]{6}$/i),
  slanted: z.boolean(),
  repeat: z.boolean(),
});

export const runtime = defineRuntime<z.infer<typeof schema>>({
  schema,
  defaults: {
    text: 'COPY',
    size: 'medium',
    strength: 25,
    colour: '#c81e1e',
    slanted: true,
    repeat: false,
  },
  maxFileMB: maxPdfMB,
  fields: [
    {
      key: 'text',
      label: 'Words to print',
      control: 'text',
      hint: 'Hindi and other scripts work too.',
    },
    {
      key: 'size',
      label: 'Size',
      control: 'select',
      options: [
        { value: 'small', label: 'Small' },
        { value: 'medium', label: 'Medium' },
        { value: 'large', label: 'Large' },
      ],
    },
    {
      key: 'strength',
      label: 'Strength',
      control: 'range',
      min: 5,
      max: 100,
      hint: 'Lower is fainter, so the page stays easy to read.',
    },
    { key: 'colour', label: 'Colour', control: 'color' },
    { key: 'slanted', label: 'Slanted', control: 'toggle' },
    { key: 'repeat', label: 'Repeat all over the page', control: 'toggle' },
  ],
  run: async (files, { text, colour, ...job }, { onProgress, signal }) => {
    const picture = await drawWatermark(text, colour);
    const results: ToolResult[] = [];
    for (const file of files) {
      const { bytes, pages } = await watermarkPdf(file, picture, job, signal, onProgress);
      results.push({
        blob: pdfBlob(bytes),
        fileName: `${stem(file)}-watermark.pdf`,
        details: [pageCount(pages)],
        notes: [],
      });
    }
    return results;
  },
});
