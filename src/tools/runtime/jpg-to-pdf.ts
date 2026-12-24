import { imagesToPdfFile } from '@/engines/pdf/client';
import { imageLimits, maxFileMB } from './image-shared';
import { pageCount, pdfBlob, stem } from './pdf-shared';
import { defineRuntime } from './types';
import { z } from './zod';

const MARGINS = { none: 0, small: 10, normal: 20 };

const schema = z.object({
  size: z.enum(['a4', 'letter', 'fit']),
  orientation: z.enum(['auto', 'portrait', 'landscape']),
  margin: z.enum(['none', 'small', 'normal']),
});

export const runtime = defineRuntime<z.infer<typeof schema>>({
  schema,
  defaults: { size: 'a4', orientation: 'auto', margin: 'small' },
  maxFileMB,
  together: { minFiles: 1, label: 'Pages follow this order' },
  fields: [
    {
      key: 'size',
      label: 'Page size',
      control: 'select',
      options: [
        { value: 'a4', label: 'A4' },
        { value: 'letter', label: 'US Letter' },
        { value: 'fit', label: 'Same as each image' },
      ],
    },
    {
      key: 'orientation',
      label: 'Orientation',
      control: 'select',
      options: [
        { value: 'auto', label: 'Match each image' },
        { value: 'portrait', label: 'Portrait' },
        { value: 'landscape', label: 'Landscape' },
      ],
      when: (settings) => settings.size !== 'fit',
    },
    {
      key: 'margin',
      label: 'Margin',
      control: 'select',
      options: [
        { value: 'none', label: 'None' },
        { value: 'small', label: 'Small (10 mm)' },
        { value: 'normal', label: 'Normal (20 mm)' },
      ],
    },
  ],
  run: async (files, { size, orientation, margin }, { onProgress, signal }) => {
    const layout = { size, orientation, marginMm: MARGINS[margin] };
    const { maxMegapixels } = imageLimits();
    const { bytes, pages } = await imagesToPdfFile(
      files,
      layout,
      maxMegapixels,
      signal,
      onProgress,
    );
    return [
      {
        blob: pdfBlob(bytes),
        fileName: `${stem(files[0])}.pdf`,
        details: [pageCount(pages), 'PDF'],
        notes: [],
      },
    ];
  },
});
