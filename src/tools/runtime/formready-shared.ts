import { processImage } from '@/engines/image/client';
import { cropAtRatio } from '@/engines/image/crop-rect';
import { toPixels } from '@/engines/image/dimensions';
import { readDpi } from '@/engines/image/dpi';
import { stripHeight } from '@/engines/image/label';
import type { FrameJob, ImageJob } from '@/engines/image/types';
import { checkFile } from '@/lib/requirements';
import { MIME, imageLimits, notesFor } from './image-shared';
import { stem } from './pdf-shared';
import type { Field, RunContext, ToolResult } from './types';
import { z } from './zod';

const optional = (max: number) =>
  z.number().positive('Enter a number above 0.').max(max, 'That number is too large.').nullable();

export const optionalKB = optional(100_000);
export const optionalSide = optional(10_000);
export const RANGE_ERROR = { path: ['minKB'], message: 'The minimum must be below the maximum.' };
export const inOrder = ({ minKB, maxKB }: { minKB: number | null; maxKB: number | null }) =>
  minKB === null || maxKB === null || minKB < maxKB;

const formShape = z.object({
  unit: z.enum(['px', 'cm']),
  width: optionalSide,
  height: optionalSide,
  dpi: z.number('Enter a DPI.').min(30, 'Enter 30 or more.').max(1200, 'Enter 1200 or less.'),
  minKB: optionalKB,
  maxKB: z
    .number('Enter a size.')
    .positive('Enter a number above 0.')
    .max(100_000, 'That size is too large.'),
  format: z.enum(['jpg', 'png']),
  /** From a preset. Changing it is a separate tool, so here it is only a reminder. */
  background: z.enum(['white', 'light', 'any']),
  rotate: z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]),
  flipX: z.boolean(),
  flipY: z.boolean(),
  crop: z
    .object({ x: z.number(), y: z.number(), width: z.number(), height: z.number() })
    .nullable(),
});

export type FormSettings = z.infer<typeof formShape>;

export const checkForm = <T extends z.ZodType<FormSettings>>(schema: T) =>
  schema.refine(inOrder, RANGE_ERROR).refine((s) => (s.width === null) === (s.height === null), {
    path: ['height'],
    message: 'Enter both a width and a height, or leave both empty.',
  });
export { formShape };

export const FORM_DEFAULTS = {
  dpi: 300,
  minKB: null,
  maxKB: 100,
  format: 'jpg',
  background: 'any',
  rotate: 0,
  flipX: false,
  flipY: false,
  crop: null,
} as const;

export const FORM_FIELDS: Field<FormSettings>[] = [
  {
    key: 'unit',
    label: 'Measure in',
    control: 'select',
    options: [
      { value: 'px', label: 'Pixels' },
      { value: 'cm', label: 'Centimetres' },
    ],
  },
  { key: 'dpi', label: 'DPI', control: 'number', min: 30, max: 1200 },
  {
    key: 'width',
    label: 'Width',
    control: 'number',
    min: 0,
    max: 10_000,
    step: 0.1,
    optional: true,
  },
  {
    key: 'height',
    label: 'Height',
    control: 'number',
    min: 0,
    max: 10_000,
    step: 0.1,
    optional: true,
  },
  {
    key: 'minKB',
    label: 'Minimum size',
    control: 'number',
    min: 0,
    max: 100_000,
    unit: 'KB',
    optional: true,
  },
  { key: 'maxKB', label: 'Maximum size', control: 'number', min: 1, max: 100_000, unit: 'KB' },
  {
    key: 'format',
    label: 'Save as',
    control: 'select',
    options: [
      { value: 'jpg', label: 'JPG' },
      { value: 'png', label: 'PNG' },
    ],
  },
];

/** The exact pixels asked for, or null when the form doesn't give any. */
export function framePixels({
  unit,
  width,
  height,
  dpi,
}: Pick<FormSettings, 'unit' | 'width' | 'height' | 'dpi'>) {
  if (!width || !height) return null;
  const pixels = (side: number) => Math.max(1, Math.round(toPixels(side, unit, dpi)));
  return { width: pixels(width), height: pixels(height) };
}

/** The part of the frame left for the picture when writing goes below it. */
export function pictureFrame(settings: Parameters<typeof framePixels>[0], lines = 0) {
  const frame = framePixels(settings);
  if (!frame || lines === 0) return frame;
  const height = Math.max(1, frame.height - stripHeight(frame.height, lines));
  return { width: frame.width, height };
}

/** Prepares one picture and checks the finished file against everything that was asked for. */
export async function runFormImage(
  file: File,
  settings: FormSettings,
  fit: FrameJob['fit'],
  suffix: string,
  { onProgress, signal }: RunContext,
  extra: Pick<ImageJob, 'signature' | 'label'> = {},
): Promise<ToolResult> {
  const { rotate, flipX, flipY, dpi, format, minKB, maxKB, background } = settings;
  const frame = framePixels(settings);
  const picture = pictureFrame(settings, extra.label?.lines.length);
  // The editor shows a centred crop when the shape has changed, and "cover" makes the same one.
  const ratio = fit === 'cover' && picture ? picture.width / picture.height : null;
  const outcome = await processImage(
    file,
    {
      ...extra,
      rotate,
      flipX,
      flipY,
      crop: cropAtRatio(settings.crop, ratio) ?? undefined,
      label:
        extra.label && frame && picture
          ? { ...extra.label, height: frame.height - picture.height }
          : extra.label,
      resize: picture ? { kind: 'frame', fit, ...picture } : undefined,
      keepSize: frame !== null,
      dpi,
      format,
      quality: 95,
      target: { maxKB, minKB: minKB ?? undefined },
      maxMegapixels: imageLimits().maxMegapixels,
    },
    signal,
    onProgress,
  );
  const { width, height } = outcome;
  const notes = notesFor({ ...outcome, fit: outcome.fit === 'too-big' ? undefined : outcome.fit });
  if (outcome.fit === 'too-big') {
    notes.push(
      frame
        ? 'At these dimensions the file can’t go any smaller and still be readable. Check the KB limit and the dimensions on the form.'
        : 'This is the smallest usable version. Try a larger maximum.',
    );
  }
  if (outcome.tinyLabel) {
    notes.push(
      'The writing is very small at this size. Check that you can read it before you submit.',
    );
  }
  if (outcome.noInk) notes.push('No writing was found, so the edges weren’t trimmed.');
  return {
    blob: new Blob([outcome.bytes], { type: MIME[outcome.format] }),
    fileName: `${stem(file)}-${suffix}.${outcome.format}`,
    details: [`${width} × ${height}`, outcome.format.toUpperCase()],
    notes,
    checks: checkFile(
      {
        kind: outcome.format,
        bytes: outcome.bytes.byteLength,
        width,
        height,
        dpi: readDpi(new Uint8Array(outcome.bytes), outcome.format),
      },
      { formats: [format], minKB: minKB ?? undefined, maxKB, ...frame, dpi, background },
    ),
  };
}
