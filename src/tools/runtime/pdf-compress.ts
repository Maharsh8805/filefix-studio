import { compressPdfFile } from '@/engines/pdf/client';
import type { CompressJob, CompressOutcome } from '@/engines/pdf/types';
import { maxPdfMB, pageCount, pdfBlob, stem } from './pdf-shared';
import { defineRuntime, type RunContext, type ToolResult } from './types';
import { z } from './zod';

const schema = z.object({
  mode: z.enum(['size', 'level']),
  target: z
    .number('Enter a size.')
    .min(1, 'Enter 1 or more.')
    .max(100_000, 'That size is too large.'),
  unit: z.enum(['KB', 'MB']),
  level: z.enum(['light', 'balanced', 'strong']),
  allowRaster: z.boolean(),
});

const bySize = (settings: { mode: string }) => settings.mode === 'size';

export async function compressToResult(
  file: File,
  job: CompressJob,
  { onProgress, signal }: RunContext,
): Promise<{ result: ToolResult; outcome: CompressOutcome }> {
  const outcome = await compressPdfFile(file, job, signal, onProgress);
  const result = {
    blob: pdfBlob(outcome.bytes),
    fileName: `${stem(file)}-compressed.pdf`,
    details: [pageCount(outcome.pages), 'PDF'],
    notes: notesFor(outcome, job.allowRaster),
  };
  return { result, outcome };
}

function notesFor(outcome: CompressOutcome, allowRaster: boolean): string[] {
  const notes: string[] = [];
  if (outcome.method === 'unchanged') {
    notes.push('Your original is already as small as this tool can make it, so it’s unchanged.');
  }
  if (outcome.method === 'lossless') {
    notes.push('Only unused data was removed, so every page looks exactly the same.');
  }
  if (outcome.method === 'raster') {
    notes.push(
      'To get this small, each page became a picture. Text can’t be selected or searched, and links and form fields no longer work.',
    );
  }
  if (outcome.fit === 'too-big') {
    notes.push(
      allowRaster
        ? 'This is the smallest version that is still readable. Try a larger target, or split the document.'
        : 'To go smaller, turn on “Turn pages into pictures if needed”.',
    );
  }
  if (outcome.signed && outcome.method !== 'unchanged') {
    notes.push('This document was digitally signed. The signature isn’t valid on the new copy.');
  }
  return notes;
}

export const runtime = defineRuntime<z.infer<typeof schema>>({
  schema,
  defaults: { mode: 'size', target: 500, unit: 'KB', level: 'balanced', allowRaster: true },
  maxFileMB: maxPdfMB,
  fields: [
    {
      key: 'mode',
      label: 'Compress by',
      control: 'select',
      options: [
        { value: 'size', label: 'Target size' },
        { value: 'level', label: 'Compression level' },
      ],
    },
    {
      key: 'target',
      label: 'Maximum size',
      control: 'number',
      min: 1,
      max: 100_000,
      when: bySize,
    },
    {
      key: 'unit',
      label: 'Unit',
      control: 'select',
      options: [
        { value: 'KB', label: 'KB' },
        { value: 'MB', label: 'MB' },
      ],
      when: bySize,
    },
    {
      key: 'level',
      label: 'Level',
      control: 'select',
      options: [
        { value: 'light', label: 'Light: best quality' },
        { value: 'balanced', label: 'Balanced' },
        { value: 'strong', label: 'Strong: smallest file' },
      ],
      hint: 'Pictures are compressed. Text stays sharp and selectable.',
      when: (settings) => settings.mode === 'level',
    },
    {
      key: 'allowRaster',
      label: 'Turn pages into pictures if needed',
      control: 'toggle',
      hint: 'A last resort for small targets. Text in the new copy can’t be selected.',
      when: bySize,
    },
  ],
  run: async (files, settings, context) => {
    const results: ToolResult[] = [];
    const { target, unit, level, allowRaster } = settings;
    const maxKB = unit === 'MB' ? target * 1000 : target;
    for (const file of files) {
      const job = { target: bySize(settings) ? { maxKB } : undefined, level, allowRaster };
      const { result, outcome } = await compressToResult(file, job, context);
      results.push({
        ...result,
        target: outcome.fit && { met: outcome.fit === 'met', label: `under ${target} ${unit}` },
      });
    }
    return results;
  },
});
