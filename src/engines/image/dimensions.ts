import type { ScaleJob } from './types';

export type Size = { width: number; height: number };

const whole = (value: number) => Math.max(1, Math.round(value));

export function targetDimensions(source: Size, job: ScaleJob): Size {
  if (job.kind === 'percent') {
    return {
      width: whole((source.width * job.percent) / 100),
      height: whole((source.height * job.percent) / 100),
    };
  }
  const { width, height, keepAspect, shrinkOnly } = job;
  if (!keepAspect) {
    return { width: whole(width ?? source.width), height: whole(height ?? source.height) };
  }
  const scale = Math.min(
    width ? width / source.width : Infinity,
    height ? height / source.height : Infinity,
  );
  if (!Number.isFinite(scale) || (shrinkOnly && scale >= 1)) return source;
  return { width: whole(source.width * scale), height: whole(source.height * scale) };
}

export function toPixels(length: number, unit: 'px' | 'cm' | 'in', dpi: number): number {
  if (unit === 'px') return length;
  return unit === 'cm' ? (length / 2.54) * dpi : length * dpi;
}
