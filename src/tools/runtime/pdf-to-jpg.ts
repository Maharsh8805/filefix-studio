import { pdfToImages } from '@/engines/pdf/client';
import { QUALITY_FIELD } from './image-shared';
import { maxPdfMB, stem } from './pdf-shared';
import { defineRuntime, type ToolResult } from './types';
import { z } from './zod';

const schema = z.object({
  dpi: z.enum(['96', '150', '300']),
  quality: z.number().min(30).max(100),
});

export const runtime = defineRuntime<z.infer<typeof schema>>({
  schema,
  defaults: { dpi: '150', quality: 88 },
  maxFileMB: maxPdfMB,
  fields: [
    {
      key: 'dpi',
      label: 'Image size',
      control: 'select',
      options: [
        { value: '96', label: '96 DPI: screens and email' },
        { value: '150', label: '150 DPI: general use' },
        { value: '300', label: '300 DPI: printing' },
      ],
    },
    QUALITY_FIELD,
  ],
  run: async (files, settings, { onProgress, signal }) => {
    const results: ToolResult[] = [];
    for (const file of files) {
      const dpi = Number(settings.dpi);
      const images = await pdfToImages(file, dpi, settings.quality, signal, onProgress);
      // Leading zeros keep pages in order in a folder.
      const digits = String(images.length).length;
      images.forEach(({ bytes, width, height }, index) => {
        const page = String(index + 1).padStart(digits, '0');
        results.push({
          blob: new Blob([bytes], { type: 'image/jpeg' }),
          fileName: `${stem(file)}-page-${page}.jpg`,
          details: [`${width} × ${height}`, 'JPG'],
          notes: [],
        });
      });
    }
    return results;
  },
});
