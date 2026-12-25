import { offeredPresets, presets } from '@/config/presets';
import type { PresetDocument } from '@/config/presets/schema';
import { inspectImage } from '@/engines/image/client';
import { countPdfPages } from '@/engines/pdf/client';
import { looksLikePdf } from '@/engines/shared/file-type';
import {
  checkFile,
  kindName,
  needsWork,
  requirementsFor,
  toolFor,
  type FileFacts,
  type ToolSetup,
} from '@/lib/requirements';
import { RANGE_ERROR, inOrder, optionalKB, optionalSide } from './formready-shared';
import { imageLimits } from './image-shared';
import { maxPdfMB, pageCount } from './pdf-shared';
import { defineRuntime } from './types';
import { z } from './zod';

const MANUAL = 'manual';

const schema = z
  .object({
    rules: z.string(),
    type: z.enum(['photo', 'signature', 'pdf-document']),
    format: z.enum(['jpg', 'png', 'either']),
    unit: z.enum(['px', 'cm']),
    width: optionalSide,
    height: optionalSide,
    dpi: z.number().min(30, 'Enter 30 or more.').max(1200, 'Enter 1200 or less.').nullable(),
    minKB: optionalKB,
    maxKB: optionalKB,
  })
  .refine(inOrder, RANGE_ERROR)
  .refine((s) => (s.width === null) === (s.height === null), {
    path: ['height'],
    message: 'Enter both a width and a height, or leave both empty.',
  });

type Settings = z.infer<typeof schema>;
/** Without a maximum there is nothing to compress to, so there is no automatic fix. */
type Rules = Omit<PresetDocument, 'maxKB'> & { maxKB?: number };

function manualRules(settings: Settings): Rules {
  const { type, format, unit } = settings;
  const [width, height] = [settings.width ?? undefined, settings.height ?? undefined];
  const limits = { minKB: settings.minKB ?? undefined, maxKB: settings.maxKB ?? undefined };
  if (type === 'pdf-document') return { type, label: 'PDF', format: ['pdf'], ...limits };
  return {
    type,
    label: type,
    format: format === 'either' ? ['jpg', 'png'] : [format],
    ...limits,
    ...(unit === 'px'
      ? { widthPx: width && Math.round(width), heightPx: height && Math.round(height) }
      : { widthCm: width, heightCm: height }),
    dpi: settings.dpi ?? undefined,
  };
}

function presetRules(value: string) {
  const [id, index] = value.split('/');
  const preset = presets.find((candidate) => candidate.id === id);
  const document = preset?.documents[Number(index)];
  return preset && document ? { preset, document } : null;
}

async function inspect(file: File, signal: AbortSignal) {
  if (looksLikePdf(new Uint8Array(await file.slice(0, 1024).arrayBuffer()))) {
    const pages = await countPdfPages(file, signal);
    const facts: FileFacts = { kind: 'pdf', bytes: file.size };
    return { facts, details: [pageCount(pages), 'PDF'] };
  }
  const image = await inspectImage(file, imageLimits().maxMegapixels, signal);
  const facts: FileFacts = { ...image, bytes: file.size };
  return { facts, details: [`${image.width} × ${image.height}`, kindName(image.kind)] };
}

function findFix(facts: FileFacts, rules: Rules): ToolSetup | undefined {
  const { maxKB } = rules;
  const wantsPdf = rules.type === 'pdf-document';
  if (wantsPdf && facts.kind !== 'pdf') {
    return { toolId: 'formready-images-to-pdf', settings: { maxKB: maxKB ?? null } };
  }
  if (!maxKB || wantsPdf !== (facts.kind === 'pdf')) return undefined;
  // Nothing here can make a PDF larger.
  if (wantsPdf && facts.bytes <= maxKB * 1000) return undefined;
  return toolFor({ ...rules, maxKB });
}

const manual = (settings: Settings) => settings.rules === MANUAL;
const manualImage = (settings: Settings) => manual(settings) && settings.type !== 'pdf-document';

export const runtime = defineRuntime<Settings>({
  schema,
  defaults: {
    rules: MANUAL,
    type: 'photo',
    format: 'jpg',
    unit: 'px',
    width: null,
    height: null,
    dpi: null,
    minKB: null,
    maxKB: null,
  },
  maxFileMB: maxPdfMB,
  reportOnly: true,
  fields: [
    {
      key: 'rules',
      label: 'Requirements',
      control: 'select',
      options: [
        { value: MANUAL, label: 'Enter them myself' },
        ...offeredPresets.flatMap((preset) =>
          preset.documents.map((document, index) => ({
            value: `${preset.id}/${index}`,
            label: `${preset.name}: ${document.label}${preset.verified ? '' : ' (not verified)'}`,
          })),
        ),
      ],
      when: () => offeredPresets.length > 0,
    },
    {
      key: 'type',
      label: 'This file is a',
      control: 'select',
      options: [
        { value: 'photo', label: 'Photo' },
        { value: 'signature', label: 'Signature' },
        { value: 'pdf-document', label: 'PDF document' },
      ],
      when: manual,
    },
    {
      key: 'format',
      label: 'Format',
      control: 'select',
      options: [
        { value: 'jpg', label: 'JPG' },
        { value: 'png', label: 'PNG' },
        { value: 'either', label: 'JPG or PNG' },
      ],
      when: manualImage,
    },
    {
      key: 'unit',
      label: 'Measure in',
      control: 'select',
      options: [
        { value: 'px', label: 'Pixels' },
        { value: 'cm', label: 'Centimetres' },
      ],
      when: manualImage,
    },
    ...(['width', 'height'] as const).map((key) => ({
      key,
      label: key === 'width' ? 'Width' : 'Height',
      control: 'number' as const,
      min: 0,
      max: 10_000,
      step: 0.1,
      optional: true,
      when: manualImage,
    })),
    {
      key: 'dpi',
      label: 'DPI',
      control: 'number',
      min: 30,
      max: 1200,
      optional: true,
      when: manualImage,
    },
    ...(['minKB', 'maxKB'] as const).map((key) => ({
      key,
      label: key === 'minKB' ? 'Minimum size' : 'Maximum size',
      control: 'number' as const,
      min: 0,
      max: 100_000,
      unit: 'KB',
      optional: true,
      when: manual,
    })),
  ],
  run: async (files, settings, { signal, onProgress }) => {
    const chosen = presetRules(settings.rules);
    const rules: Rules = chosen?.document ?? manualRules(settings);
    const [file] = files;
    onProgress(0.3, 'Checking the file');
    const { facts, details } = await inspect(file!, signal);
    const checks = checkFile(facts, requirementsFor({ maxKB: Infinity, ...rules }));
    const fix = needsWork(checks) ? findFix(facts, rules) : undefined;
    const notes: string[] = [];
    if (chosen && !chosen.preset.verified) {
      notes.push('This preset hasn’t been verified. Check the official notice.');
    }
    if (needsWork(checks) && !fix) {
      notes.push(
        rules.maxKB
          ? 'This one can’t be fixed automatically. You may need a different original.'
          : 'Enter a maximum size in the settings to have the file fixed for you.',
      );
    }
    return [{ blob: file!, fileName: file!.name, details, notes, checks, fix }];
  },
});
