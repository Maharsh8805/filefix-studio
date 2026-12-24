import { checkFile } from '@/lib/requirements';
import { optionalKB } from './formready-shared';
import { compressToResult } from './pdf-compress';
import { maxPdfMB } from './pdf-shared';
import { defineRuntime, type ToolResult } from './types';
import { z } from './zod';

const schema = z.object({
  limit: z.enum(['100', '200', '500', '1000', 'custom']),
  maxKB: z
    .number('Enter a size.')
    .positive('Enter a number above 0.')
    .max(100_000, 'That size is too large.'),
  /** Set only by presets. Few forms have a minimum for PDFs, so it's checked but not adjusted. */
  minKB: optionalKB,
  allowRaster: z.boolean(),
});

export const runtime = defineRuntime<z.infer<typeof schema>>({
  schema,
  defaults: { limit: '500', maxKB: 300, minKB: null, allowRaster: true },
  maxFileMB: maxPdfMB,
  fields: [
    {
      key: 'limit',
      label: 'The form accepts up to',
      control: 'select',
      options: [
        { value: '100', label: '100 KB' },
        { value: '200', label: '200 KB' },
        { value: '500', label: '500 KB' },
        { value: '1000', label: '1 MB' },
        { value: 'custom', label: 'Another size' },
      ],
    },
    {
      key: 'maxKB',
      label: 'Maximum size',
      control: 'number',
      min: 1,
      max: 100_000,
      unit: 'KB',
      when: (settings) => settings.limit === 'custom',
    },
    {
      key: 'allowRaster',
      label: 'Turn pages into pictures if needed',
      control: 'toggle',
      hint: 'A last resort for small limits. Text in the new copy can’t be selected.',
    },
  ],
  run: async (files, { limit, minKB, allowRaster, ...settings }, context) => {
    const maxKB = limit === 'custom' ? settings.maxKB : Number(limit);
    const results: ToolResult[] = [];
    for (const file of files) {
      const job = { target: { maxKB }, level: 'balanced', allowRaster } as const;
      const { result } = await compressToResult(file, job, context);
      const checks = checkFile(
        { kind: 'pdf', bytes: result.blob.size },
        { formats: ['pdf'], minKB: minKB ?? undefined, maxKB },
      );
      results.push({ ...result, checks });
    }
    return results;
  },
});
