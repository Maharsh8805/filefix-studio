import type { PresetDocument } from '@/config/presets/schema';
import { toPixels } from '@/engines/image/dimensions';
import type { FileKind } from '@/engines/shared/file-type';
import { formatBytes } from './format';

/** What a form asks of one file. Missing means the form doesn't say. */
export type Requirements = {
  formats: ('jpg' | 'png' | 'pdf')[];
  minKB?: number;
  maxKB?: number;
  width?: number;
  height?: number;
  /** Width divided by height, used when there is no exact pixel size. */
  ratio?: number;
  /** Pixels of difference allowed. Centimetres rarely convert to whole pixels. */
  tolerance?: number;
  dpi?: number;
  background?: 'white' | 'light' | 'any';
};

export type FileFacts = {
  kind: FileKind;
  bytes: number;
  width?: number;
  height?: number;
  dpi?: number;
  sideways?: boolean;
};

export type Check = {
  label: string;
  found: string;
  wanted: string;
  /** warn: it may be rejected. manual: only a person can judge it. */
  status: 'pass' | 'fail' | 'warn' | 'manual';
  note?: string;
};

const KIND_NAMES: Record<FileKind, string> = {
  jpg: 'JPG',
  png: 'PNG',
  webp: 'WEBP',
  avif: 'AVIF',
  heic: 'HEIC',
  gif: 'GIF',
  bmp: 'BMP',
  pdf: 'PDF',
};

export const kindName = (kind: FileKind) => KIND_NAMES[kind];

export function describeSize({ minKB, maxKB }: { minKB?: number | null; maxKB?: number | null }) {
  if (minKB && maxKB) return `${minKB} to ${maxKB} KB`;
  if (maxKB) return `Up to ${maxKB} KB`;
  return minKB ? `At least ${minKB} KB` : 'Any';
}

/**
 * Forms count 1 KB as either 1,000 or 1,024 bytes. A size that passes only one way is a warning.
 */
function checkSize(bytes: number, { minKB = 0, maxKB = Infinity }: Requirements): Check {
  const passes = (unit: number) => bytes >= minKB * unit && bytes <= maxKB * unit;
  const [strict, loose] = [passes(1000), passes(1024)];
  const status = strict && loose ? 'pass' : strict || loose ? 'warn' : 'fail';
  return {
    label: 'File size',
    found: formatBytes(bytes),
    wanted: describeSize({ minKB, maxKB: maxKB === Infinity ? undefined : maxKB }),
    status,
    note:
      status === 'warn'
        ? 'This is right on the limit. Websites count KB in two ways, and some would reject it.'
        : undefined,
  };
}

export function checkFile(facts: FileFacts, wanted: Requirements): Check[] {
  const checks: Check[] = [
    {
      label: 'Format',
      found: kindName(facts.kind),
      wanted: wanted.formats.map(kindName).join(' or '),
      status: (wanted.formats as FileKind[]).includes(facts.kind) ? 'pass' : 'fail',
    },
  ];
  if (wanted.minKB || wanted.maxKB) checks.push(checkSize(facts.bytes, wanted));

  const { width, height } = facts;
  if (!width || !height) return checks;
  const { tolerance = 0 } = wanted;
  const sameSize =
    (!wanted.width || Math.abs(width - wanted.width) <= tolerance) &&
    (!wanted.height || Math.abs(height - wanted.height) <= tolerance);
  if (wanted.width || wanted.height) {
    checks.push({
      label: 'Dimensions',
      found: `${width} × ${height} px`,
      wanted: `${wanted.width ?? 'any'} × ${wanted.height ?? 'any'} px`,
      status: sameSize ? 'pass' : 'fail',
    });
  }
  const ratio =
    wanted.width && wanted.height ? wanted.width / wanted.height : (wanted.ratio ?? undefined);
  if (ratio) {
    // Rounding to whole pixels moves the ratio slightly, and more so for tiny images.
    const matches = sameSize && wanted.width ? true : Math.abs(width / height / ratio - 1) < 0.015;
    checks.push({
      label: 'Shape',
      found: `${(width / height).toFixed(2)} : 1`,
      wanted: `${ratio.toFixed(2)} : 1`,
      status: matches ? 'pass' : 'fail',
      note: matches ? undefined : 'It needs cropping. Resizing alone would stretch it.',
    });
  }
  if (wanted.dpi) {
    checks.push({
      label: 'DPI',
      found: facts.dpi ? String(facts.dpi) : 'Not recorded',
      wanted: String(wanted.dpi),
      status: !facts.dpi ? 'warn' : Math.abs(facts.dpi - wanted.dpi) <= 1 ? 'pass' : 'fail',
    });
  }
  if (facts.sideways) {
    checks.push({
      label: 'Rotation',
      found: 'Stored sideways',
      wanted: 'Upright',
      status: 'warn',
      note: 'It looks right here, but some websites would show it turned.',
    });
  }
  if (wanted.background === 'white' || wanted.background === 'light') {
    checks.push({
      label: 'Background',
      found: 'Check by eye',
      wanted: wanted.background === 'white' ? 'White' : 'Light',
      status: 'manual',
    });
  }
  return checks;
}

export const needsWork = (checks: Check[]) =>
  checks.some(({ status }) => status === 'fail' || status === 'warn');

const PRINT_DPI = 300;

export function requirementsFor(document: PresetDocument): Requirements {
  const { minKB, maxKB, widthPx, heightPx, widthCm, heightCm, dpi, background } = document;
  const formats = document.format.map((format) => (format === 'jpeg' ? 'jpg' : format));
  const base = { formats: [...new Set(formats)], minKB, maxKB, dpi, background };
  if (widthPx && heightPx) return { ...base, width: widthPx, height: heightPx };
  if (!widthCm || !heightCm) return base;
  // Without a DPI, centimetres fix the shape but not the pixels.
  if (!dpi) return { ...base, ratio: widthCm / heightCm };
  const pixels = (cm: number) => Math.round(toPixels(cm, 'cm', dpi));
  return { ...base, width: pixels(widthCm), height: pixels(heightCm), tolerance: 1 };
}

export function describeDimensions(document: PresetDocument): string | null {
  const { widthPx, heightPx, widthCm, heightCm, dpi } = document;
  const parts = [
    widthPx && heightPx && `${widthPx} × ${heightPx} px`,
    widthCm && heightCm && `${widthCm} × ${heightCm} cm`,
    dpi && `${dpi} DPI`,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : null;
}

export type ToolSetup = { toolId: string; settings: Record<string, unknown> };

/** The tool that prepares this document, with the requirements filled in. */
export function toolFor(document: PresetDocument): ToolSetup {
  const { minKB = null, maxKB, widthPx, heightPx, widthCm, heightCm } = document;
  if (document.type === 'pdf-document') {
    return { toolId: 'formready-pdf-size', settings: { limit: 'custom', maxKB, minKB } };
  }
  const inCm = !widthPx && !!widthCm;
  return {
    toolId: document.type === 'photo' ? 'formready-photo-size' : 'formready-signature',
    settings: {
      unit: inCm ? 'cm' : 'px',
      width: (inCm ? widthCm : widthPx) ?? null,
      height: (inCm ? heightCm : heightPx) ?? null,
      dpi: document.dpi ?? PRINT_DPI,
      minKB,
      maxKB,
      format: document.format.some((format) => format !== 'png') ? 'jpg' : 'png',
      background: document.background ?? 'any',
    },
  };
}
