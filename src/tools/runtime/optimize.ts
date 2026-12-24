import { IMAGE_LIMITS, PDF_LIMITS, deviceClass } from '@/config/limits';
import { UseSchema, type DestinationUse } from '@/config/destinations/schema';
import { processImage } from '@/engines/image/client';
import type { ResizeJob } from '@/engines/image/types';
import { compressAudioFile, compressVideoFile, editVideoFile } from '@/engines/media/client';
import type { CompressVideoOutcome } from '@/engines/media/types';
import { detectGroup, type FileGroup } from '@/engines/shared/detect';
import { ToolError } from '@/engines/shared/errors';
import { formatBytes, formatLimit, formatTime } from '@/lib/format';
import { MIME, imageLimits, notesFor } from './image-shared';
import { describeVideo, maxMediaMB } from './media-shared';
import { compressToResult } from './pdf-compress';
import { stem } from './pdf-shared';
import { defineRuntime, type RunContext, type ToolResult } from './types';
import { z } from './zod';

const schema = z.object({ uses: z.array(UseSchema).min(1), use: z.string() });

/** Says what was done, such as "Resized to 1080 × 1350, converted to JPG, compressed to 312 KB." */
export function explain(steps: (string | false | undefined)[]): string {
  const text = steps.filter(Boolean).join(', ');
  return text ? `${text[0]!.toUpperCase()}${text.slice(1)}.` : 'Nothing needed changing.';
}

const extensionOf = (name: string) => {
  const extension = name.split('.').pop()?.toLowerCase() ?? '';
  return extension === 'jpeg' ? 'jpg' : extension;
};
const sizeStep = (before: number, after: number) =>
  after < before && `compressed to ${formatBytes(after)}`;
const formatStep = (file: File, extension: string) =>
  extensionOf(file.name) !== extension && `converted to ${extension.toUpperCase()}`;

type Rule<Group extends FileGroup> = NonNullable<DestinationUse[Group]>;

async function optimiseImage(
  file: File,
  rule: Rule<'image'>,
  { signal, onProgress }: RunContext,
): Promise<ToolResult> {
  const { width, height, maxSide } = rule;
  let resize: ResizeJob | undefined;
  if (width && height) resize = { kind: 'frame', fit: 'cover', width, height };
  else if (maxSide) {
    resize = { kind: 'box', width: maxSide, height: maxSide, keepAspect: true, shrinkOnly: true };
  }
  const job = {
    format: rule.format,
    quality: 85,
    resize,
    target: { maxKB: rule.maxKB },
    keepSize: !!width,
    keepIfSmaller: true,
    optimisePng: true,
    maxMegapixels: imageLimits().maxMegapixels,
  };
  const outcome = await processImage(file, job, signal, onProgress);
  const { format, sourceWidth, sourceHeight } = outcome;
  const resized = outcome.width !== sourceWidth || outcome.height !== sourceHeight;
  // Half a pixel of rounding isn't trimming.
  const trimmed =
    !!width && Math.abs(outcome.width / outcome.height / (sourceWidth / sourceHeight) - 1) > 0.01;
  const summary = explain([
    trimmed && 'trimmed the edges to fit the shape',
    resized && `resized to ${outcome.width} × ${outcome.height}`,
    formatStep(file, format),
    sizeStep(file.size, outcome.bytes.byteLength),
  ]);
  return {
    blob: new Blob([outcome.bytes], { type: MIME[format] }),
    fileName: outcome.unchanged ? file.name : `${stem(file)}-optimized.${format}`,
    details: [`${outcome.width} × ${outcome.height}`, format.toUpperCase()],
    target: { met: outcome.fit === 'met', label: `under ${formatLimit(rule.maxKB)}` },
    // The summary already says that an unchanged file is unchanged.
    notes: [summary, ...notesFor({ ...outcome, unchanged: false, shrunk: false })],
  };
}

async function isMp4(file: File): Promise<boolean> {
  const start = new Uint8Array(await file.slice(4, 12).arrayBuffer());
  const text = String.fromCharCode(...start);
  return text.startsWith('ftyp') && text !== 'ftypqt  ';
}

async function optimiseVideo(
  file: File,
  { maxMB, side }: Rule<'video'>,
  { signal, onProgress }: RunContext,
): Promise<ToolResult> {
  const job = { maxBytes: Math.floor(maxMB * 1e6), maxSide: side };
  let outcome: CompressVideoOutcome = await compressVideoFile(file, job, signal, onProgress);
  const source = outcome.video;
  const shorter = source ? Math.min(source.width, source.height) : 0;
  // A small file can still have the wrong format or too many pixels.
  if (outcome.unchanged && (shorter > side || !(await isMp4(file)))) {
    const edit = { format: 'auto', side: shorter > side ? side : undefined } as const;
    const edited = await editVideoFile(file, edit, signal, onProgress);
    outcome = { ...edited, unchanged: false, fit: 'met', rough: false };
    if (edited.bytes.byteLength > job.maxBytes) {
      const larger = new File([edited.bytes], file.name, { type: edited.mime });
      outcome = await compressVideoFile(larger, job, signal, onProgress);
    }
  }
  const { video, unchanged } = outcome;
  const extension = outcome.extension || 'mp4';
  // A compressed file has lost its original dimensions, so only the new ones are named.
  const summary = explain([
    !unchanged && video && `saved at ${video.width} × ${video.height}`,
    !unchanged && formatStep(file, extension),
    sizeStep(file.size, outcome.bytes.byteLength),
  ]);
  return {
    blob: new Blob([outcome.bytes], { type: outcome.mime }),
    fileName: unchanged ? file.name : `${stem(file)}-optimized.${extension}`,
    details: describeVideo(outcome, extension),
    target: { met: outcome.fit === 'met', label: `under ${maxMB} MB` },
    notes: [
      summary,
      ...(outcome.rough
        ? [
            'This is a small size for a video this long, so the picture is rough. Try a shorter clip.',
          ]
        : []),
      ...(extension === 'webm'
        ? ['Your browser can’t make MP4 videos, so this is a WEBM, which some apps don’t accept.']
        : []),
    ],
  };
}

async function optimiseAudio(
  file: File,
  { maxMB, format }: Rule<'audio'>,
  { signal, onProgress }: RunContext,
): Promise<ToolResult> {
  const job = { format, maxBytes: Math.floor(maxMB * 1e6) };
  const outcome = await compressAudioFile(file, job, signal, onProgress);
  const { unchanged, extension } = outcome;
  return {
    blob: new Blob([outcome.bytes], { type: outcome.mime }),
    fileName: unchanged ? file.name : `${stem(file)}-optimized.${extension}`,
    details: [formatTime(outcome.duration), extension.toUpperCase()],
    target: { met: outcome.fit === 'met', label: `under ${maxMB} MB` },
    notes: [explain([formatStep(file, extension), sizeStep(file.size, outcome.bytes.byteLength)])],
  };
}

async function optimisePdf(
  file: File,
  { maxKB }: Rule<'pdf'>,
  context: RunContext,
): Promise<ToolResult> {
  const job = { target: { maxKB }, level: 'balanced', allowRaster: true } as const;
  const { result, outcome } = await compressToResult(file, job, context);
  const unchanged = outcome.method === 'unchanged';
  return {
    ...result,
    fileName: unchanged ? file.name : `${stem(file)}-optimized.pdf`,
    target: { met: outcome.fit === 'met', label: `under ${formatLimit(maxKB)}` },
    notes: [
      explain([sizeStep(file.size, result.blob.size)]),
      ...(unchanged && outcome.fit === 'met' ? [] : result.notes),
    ],
  };
}

export const runtime = defineRuntime<z.infer<typeof schema>>({
  schema,
  /** The page always supplies the real rules. */
  defaults: { uses: [], use: '' },
  maxFileMB: maxMediaMB,
  fields: [
    {
      key: 'use',
      label: 'What is it for?',
      control: 'select',
      options: ({ uses }) => uses.map(({ id, label }) => ({ value: id, label })),
      when: ({ uses }) => uses.length > 1,
    },
  ],
  run: async (files, settings, context) => {
    const rules = settings.uses.find(({ id }) => id === settings.use) ?? settings.uses[0]!;
    const results: ToolResult[] = [];
    for (const file of files) {
      const group = await detectGroup(file);
      if (!group || !rules[group]) throw new ToolError('wrong-type');
      const limits = { image: IMAGE_LIMITS, pdf: PDF_LIMITS, video: null, audio: null }[group];
      if (limits && file.size > limits[deviceClass()].maxFileMB * 1024 * 1024) {
        throw new ToolError('file-too-large');
      }
      if (group === 'image') results.push(await optimiseImage(file, rules.image!, context));
      if (group === 'video') results.push(await optimiseVideo(file, rules.video!, context));
      if (group === 'audio') results.push(await optimiseAudio(file, rules.audio!, context));
      if (group === 'pdf') results.push(await optimisePdf(file, rules.pdf!, context));
    }
    return results;
  },
});
