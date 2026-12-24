import { mergePdfFiles } from '@/engines/pdf/client';
import { maxPdfMB, pageCount, pdfBlob, stem } from './pdf-shared';
import { defineRuntime } from './types';
import { z } from './zod';

export const runtime = defineRuntime({
  schema: z.object({}),
  defaults: {},
  maxFileMB: maxPdfMB,
  fields: [],
  together: { minFiles: 2, label: 'Files are joined in this order' },
  run: async (files, _settings, { onProgress, signal }) => {
    const { bytes, pages } = await mergePdfFiles(files, signal, onProgress);
    return [
      {
        blob: pdfBlob(bytes),
        fileName: `${stem(files[0])}-merged.pdf`,
        details: [pageCount(pages), `from ${files.length} files`],
        notes: [],
      },
    ];
  },
});
