import { imagesToPdfFile } from '@/engines/pdf/client';
import { imageLimits, maxFileMB } from './image-shared';
import { pageCount, pdfBlob, stem } from './pdf-shared';
import { defineRuntime, type Field, type RunContext, type ToolResult } from './types';
import { z } from './zod';

const MARGINS = { none: 0, small: 10, normal: 20 };

export const layoutSchema = z.object({
  size: z.enum(['a4', 'letter', 'fit']),
  orientation: z.enum(['auto', 'portrait', 'landscape']),
  margin: z.enum(['none', 'small', 'normal']),
});

type Layout = z.infer<typeof layoutSchema>;

export const LAYOUT_FIELDS: Field<Layout>[] = [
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
];

export async function imagesToResult(
  files: File[],
  { size, orientation, margin }: Layout,
  { onProgress, signal }: RunContext,
): Promise<ToolResult> {
  const layout = { size, orientation, marginMm: MARGINS[margin] };
  const { maxMegapixels } = imageLimits();
  const { bytes, pages } = await imagesToPdfFile(files, layout, maxMegapixels, signal, onProgress);
  return {
    blob: pdfBlob(bytes),
    fileName: `${stem(files[0])}.pdf`,
    details: [pageCount(pages), 'PDF'],
    notes: [],
  };
}

export const runtime = defineRuntime<Layout>({
  schema: layoutSchema,
  defaults: { size: 'a4', orientation: 'auto', margin: 'small' },
  maxFileMB,
  together: { minFiles: 1, label: 'Pages follow this order' },
  fields: LAYOUT_FIELDS,
  run: async (files, layout, context) => [await imagesToResult(files, layout, context)],
});
