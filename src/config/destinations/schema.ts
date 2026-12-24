import { z } from '@/tools/runtime/zod';

const positive = z.number().positive();
const pixels = positive.int();

const ImageRule = z
  .strictObject({
    /** Exact dimensions. The edges are trimmed when the shape differs. */
    width: pixels.optional(),
    height: pixels.optional(),
    /** Longest side allowed. Smaller pictures keep their size. */
    maxSide: pixels.optional(),
    /** auto: JPG, or WEBP when the picture has transparent areas. */
    format: z.enum(['jpg', 'png', 'webp', 'auto']),
    maxKB: positive,
  })
  .refine((rule) => !rule.width === !rule.height, 'Give both width and height, or neither')
  .refine((rule) => !rule.width || !rule.maxSide, 'Give exact dimensions or maxSide, not both');

/** `side` is the shorter side of the picture, as in "720p". */
const VideoRule = z.strictObject({ maxMB: positive, side: pixels });
const AudioRule = z.strictObject({ maxMB: positive, format: z.enum(['mp3', 'm4a']) });
const PdfRule = z.strictObject({ maxKB: positive });

export const UseSchema = z
  .strictObject({
    id: z.string().regex(/^[a-z0-9-]+$/),
    label: z.string().min(1),
    image: ImageRule.optional(),
    video: VideoRule.optional(),
    audio: AudioRule.optional(),
    pdf: PdfRule.optional(),
  })
  .refine((use) => use.image || use.video || use.audio || use.pdf, 'Give at least one file type');

export const DestinationSchema = z
  .strictObject({
    id: z.string().regex(/^[a-z0-9-]+$/),
    name: z.string().min(1),
    summary: z.string().min(1),
    seo: z.strictObject({
      title: z.string().min(1),
      h1: z.string().min(1),
      description: z.string().min(1),
    }),
    uses: z.array(UseSchema).min(1),
    /** The platform's own page about its limits. */
    sourceUrl: z.url({ protocol: /^https$/ }),
    /** When the values were last compared with the source. Missing until someone has. */
    lastVerified: z.iso.date().optional(),
    /** False means placeholder values, shown with a warning and kept out of search. */
    verified: z.boolean(),
  })
  .refine((d) => !d.verified || d.lastVerified, 'A verified destination needs lastVerified')
  .refine(
    (d) => new Set(d.uses.map((use) => use.id)).size === d.uses.length,
    'Each use needs its own id',
  );

export type DestinationUse = z.infer<typeof UseSchema>;
export type Destination = z.infer<typeof DestinationSchema>;
