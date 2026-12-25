import { IMAGE_LIMITS, deviceClass } from '@/config/limits';
import { processImage } from '@/engines/image/client';
import type { ImageJob, ImageOutcome } from '@/engines/image/types';
import type { RunContext, ToolResult } from './types';

export const MIME = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', avif: 'image/avif' };

export const imageLimits = () => IMAGE_LIMITS[deviceClass()];
export const maxFileMB = () => imageLimits().maxFileMB;

export const QUALITY_FIELD = {
  key: 'quality',
  label: 'Quality',
  control: 'range',
  min: 30,
  max: 100,
} as const;

export function notesFor(outcome: ImageOutcome): string[] {
  const notes: string[] = [];
  const { width, height } = outcome;
  if (outcome.unchanged)
    notes.push('Your original was already the better file, so it’s unchanged.');
  if (outcome.shrunk)
    notes.push(`Reduced to ${width} × ${height} pixels to reach the target size.`);
  if (outcome.flattened)
    notes.push('Transparent areas are now white, because JPG has no transparency.');
  if (outcome.enlarged) {
    notes.push('The selected area was smaller than this, so it was enlarged and may look soft.');
  }
  if (outcome.padded) {
    notes.push(
      'The picture alone was below the minimum, so blank data was added. It looks the same.',
    );
  }
  if (outcome.fit === 'too-small') {
    notes.push('This is the largest version this format allows. Try a lower minimum.');
  }
  if (outcome.fit === 'too-big') {
    notes.push('This is the smallest usable version. Try a larger target, or choose JPG or WEBP.');
  }
  return notes;
}

export const imageResult = (
  outcome: ImageOutcome,
  name: string,
  targetLabel?: string,
): ToolResult => ({
  blob: new Blob([outcome.bytes], { type: MIME[outcome.format] }),
  fileName: `${name}.${outcome.format}`,
  details: [`${outcome.width} × ${outcome.height}`, outcome.format.toUpperCase()],
  target:
    outcome.fit && targetLabel ? { met: outcome.fit === 'met', label: targetLabel } : undefined,
  notes: notesFor(outcome),
});

export async function runImageJob(
  files: File[],
  job: Omit<ImageJob, 'maxMegapixels'>,
  suffix: string,
  { onProgress, signal }: RunContext,
  targetLabel?: string,
): Promise<ToolResult[]> {
  const { maxMegapixels } = imageLimits();
  const results: ToolResult[] = [];
  for (const file of files) {
    const outcome = await processImage(file, { ...job, maxMegapixels }, signal, onProgress);
    const name = file.name.replace(/\.[^.]+$/, '') || 'image';
    results.push(imageResult(outcome, `${name}${suffix}`, targetLabel));
  }
  return results;
}
