import { checkFile } from '@/lib/requirements';
import { optionalKB } from './formready-shared';
import { maxFileMB } from './image-shared';
import { LAYOUT_FIELDS, imagesToResult, layoutSchema } from './jpg-to-pdf';
import { compressToResult } from './pdf-compress';
import { defineRuntime, type Field } from './types';
import type { z } from './zod';

const schema = layoutSchema.extend({ maxKB: optionalKB });
type Settings = z.infer<typeof schema>;

export const runtime = defineRuntime<Settings>({
  schema,
  defaults: { size: 'a4', orientation: 'auto', margin: 'small', maxKB: null },
  maxFileMB,
  together: { minFiles: 1, label: 'Pages follow this order' },
  fields: [
    ...(LAYOUT_FIELDS as unknown as Field<Settings>[]),
    {
      key: 'maxKB',
      label: 'Maximum size',
      control: 'number',
      min: 1,
      max: 100_000,
      unit: 'KB',
      optional: true,
      hint: 'If the form has a limit, the PDF is compressed to fit it.',
    },
  ],
  run: async (files, { maxKB, ...layout }, context) => {
    const { onProgress } = context;
    const half = (from: number) => (ratio: number, stage: string) =>
      onProgress(from + ratio / 2, stage);
    const made = await imagesToResult(files, layout, {
      ...context,
      onProgress: maxKB ? half(0) : onProgress,
    });
    if (!maxKB) return [made];
    const pdf = new File([made.blob], made.fileName, { type: 'application/pdf' });
    // The pages are already pictures, so redrawing them loses nothing.
    const job = { target: { maxKB }, level: 'balanced', allowRaster: true } as const;
    const { result, outcome } = await compressToResult(pdf, job, {
      ...context,
      onProgress: half(0.5),
    });
    const notes =
      outcome.fit === 'too-big'
        ? ['This is the smallest version that is still readable. Try fewer pages.']
        : [];
    const checks = checkFile({ kind: 'pdf', bytes: result.blob.size }, { formats: ['pdf'], maxKB });
    return [{ ...result, fileName: made.fileName, notes, checks }];
  },
});
