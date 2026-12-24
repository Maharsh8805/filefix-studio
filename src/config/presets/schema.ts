import { z } from '@/tools/runtime/zod';

const positive = z.number().positive();

const DocumentSchema = z
  .strictObject({
    type: z.enum(['photo', 'signature', 'thumb-impression', 'pdf-document']),
    label: z.string().min(1),
    format: z.array(z.enum(['jpg', 'jpeg', 'png', 'pdf'])).min(1),
    minKB: positive.optional(),
    maxKB: positive,
    widthPx: positive.int().optional(),
    heightPx: positive.int().optional(),
    widthCm: positive.optional(),
    heightCm: positive.optional(),
    dpi: positive.optional(),
    background: z.enum(['white', 'light', 'any']).optional(),
    notes: z.string().optional(),
  })
  .refine((d) => d.minKB === undefined || d.minKB < d.maxKB, 'minKB must be below maxKB')
  .refine((d) => !d.widthPx === !d.heightPx, 'Give both widthPx and heightPx, or neither')
  .refine((d) => !d.widthCm === !d.heightCm, 'Give both widthCm and heightCm, or neither')
  .refine(
    (d) => (d.type === 'pdf-document') === d.format.includes('pdf'),
    'Only pdf-document uses the pdf format, and it must',
  );

export const PresetSchema = z
  .strictObject({
    id: z.string().regex(/^[a-z0-9-]+$/),
    name: z.string().min(1),
    category: z.enum(['exam', 'job', 'university', 'passport-id', 'general']),
    country: z.string().default('IN'),
    documents: z.array(DocumentSchema).min(1),
    /** The official notice. */
    sourceUrl: z.url({ protocol: /^https?$/ }),
    lastVerified: z.iso.date(),
    /** False means placeholder values, shown with a warning and kept out of search. */
    verified: z.boolean(),
  })
  .refine(
    (preset) => !preset.verified || !new URL(preset.sourceUrl).hostname.endsWith('example.com'),
    'A verified preset needs its official source',
  );

export type Preset = z.infer<typeof PresetSchema>;
export type PresetDocument = Preset['documents'][number];
