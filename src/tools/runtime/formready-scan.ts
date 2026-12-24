import { ScanEditor } from '@/components/formready/scan-editor';
import { processImage } from '@/engines/image/client';
import type { Quad } from '@/engines/image/page-corners';
import { optionalKB } from './formready-shared';
import { MIME, imageLimits, maxFileMB, notesFor } from './image-shared';
import { imagesToResult } from './jpg-to-pdf';
import { compressToResult } from './pdf-compress';
import { stem } from './pdf-shared';
import { defineRuntime } from './types';
import { z } from './zod';

const point = z.object({ x: z.number(), y: z.number() });
const schema = z.object({
  corners: z.tuple([point, point, point, point]).nullable(),
  look: z.enum(['clean', 'grey', 'colour', 'original']),
  shape: z.enum(['auto', 'a4', 'letter']),
  format: z.enum(['pdf', 'jpg']),
  maxKB: optionalKB,
});
type Settings = z.infer<typeof schema> & { corners: Quad | null };

export const runtime = defineRuntime<Settings>({
  schema,
  defaults: { corners: null, look: 'clean', shape: 'auto', format: 'pdf', maxKB: null },
  maxFileMB,
  Editor: ScanEditor,
  fields: [
    {
      key: 'look',
      label: 'Clean-up',
      control: 'select',
      options: [
        { value: 'clean', label: 'White paper, dark text' },
        { value: 'grey', label: 'The same in black and white' },
        { value: 'colour', label: 'Natural colours, even light' },
        { value: 'original', label: 'Only straighten it' },
      ],
      hint: 'Choose natural colours for certificates and cards with photos.',
    },
    {
      key: 'shape',
      label: 'Page shape',
      control: 'select',
      options: [
        { value: 'auto', label: 'Work it out' },
        { value: 'a4', label: 'A4' },
        { value: 'letter', label: 'US Letter' },
      ],
    },
    {
      key: 'format',
      label: 'Save as',
      control: 'select',
      options: [
        { value: 'pdf', label: 'PDF' },
        { value: 'jpg', label: 'JPG' },
      ],
    },
    {
      key: 'maxKB',
      label: 'Maximum size',
      control: 'number',
      min: 1,
      max: 100_000,
      unit: 'KB',
      optional: true,
    },
  ],
  run: async ([file], { corners, look, shape, format, maxKB }, context) => {
    const { onProgress, signal } = context;
    const name = `${stem(file!)}-scan`;
    const target = maxKB ?? undefined;
    const outcome = await processImage(
      file!,
      {
        scan: { corners, look, shape },
        format: 'jpg',
        quality: 88,
        target: format === 'jpg' && target ? { maxKB: target } : undefined,
        maxMegapixels: imageLimits().maxMegapixels,
      },
      signal,
      onProgress,
    );
    const notes = notesFor(outcome);
    if (outcome.noPage) {
      notes.push('No page edge was found, so the whole picture was used. You can set the corners.');
    }
    const blob = new Blob([outcome.bytes], { type: MIME.jpg });
    const label = `under ${maxKB} KB`;
    if (format === 'jpg') {
      return [
        {
          blob,
          fileName: `${name}.jpg`,
          details: [`${outcome.width} × ${outcome.height}`, 'JPG'],
          target: outcome.fit && { met: outcome.fit === 'met', label },
          notes,
        },
      ];
    }
    const page = new File([blob], `${name}.jpg`, { type: MIME.jpg });
    const layout = { size: shape === 'auto' ? 'fit' : shape, orientation: 'auto', margin: 'none' };
    const pdf = await imagesToResult(
      [page],
      layout as Parameters<typeof imagesToResult>[1],
      context,
    );
    if (!target) return [{ ...pdf, notes }];
    const { result, outcome: fitted } = await compressToResult(
      new File([pdf.blob], pdf.fileName, { type: 'application/pdf' }),
      { target: { maxKB: target }, level: 'balanced', allowRaster: true },
      context,
    );
    return [
      {
        ...result,
        fileName: pdf.fileName,
        notes,
        target: { met: fitted.fit !== 'too-big', label },
      },
    ];
  },
});
