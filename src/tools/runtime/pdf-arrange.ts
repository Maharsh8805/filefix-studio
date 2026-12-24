import { OrganiseGrid, PageGrid } from '@/components/tool-shell/page-grid';
import { arrangePdfFile } from '@/engines/pdf/client';
import { maxPdfMB, pageCount, pdfBlob, stem } from './pdf-shared';
import { defineRuntime, type ToolResult } from './types';
import { z } from './zod';

const schema = z.object({
  pages: z
    .array(z.object({ index: z.number().int().min(0), turn: z.number() }))
    .min(1)
    .nullable(),
});

const arranger = (suffix: string, Editor: typeof PageGrid) =>
  defineRuntime<z.infer<typeof schema>>({
    schema,
    defaults: { pages: null },
    maxFileMB: maxPdfMB,
    fields: [],
    Editor,
    run: async (files, { pages: plan }, { onProgress, signal }) => {
      const results: ToolResult[] = [];
      for (const file of files) {
        const { bytes, pages } = await arrangePdfFile(file, plan, signal, onProgress);
        const changed = plan?.some(({ index, turn }, at) => index !== at || turn !== 0);
        results.push({
          blob: pdfBlob(bytes),
          fileName: `${stem(file)}-${suffix}.pdf`,
          details: [pageCount(pages)],
          notes: changed ? [] : ['You didn’t change any pages, so they are the same as before.'],
        });
      }
      return results;
    },
  });

export const rotate = arranger('rotated', PageGrid);
export const organise = arranger('organised', OrganiseGrid);
