export type DeviceClass = 'low' | 'mid' | 'high';

export const IMAGE_LIMITS: Record<DeviceClass, { maxFileMB: number; maxMegapixels: number }> = {
  low: { maxFileMB: 25, maxMegapixels: 25 },
  mid: { maxFileMB: 50, maxMegapixels: 50 },
  high: { maxFileMB: 100, maxMegapixels: 100 },
};

export const PDF_LIMITS: Record<DeviceClass, { maxFileMB: number }> = {
  low: { maxFileMB: 25 },
  mid: { maxFileMB: 50 },
  high: { maxFileMB: 150 },
};

/** The source is read in pieces, so it's mainly the result that has to fit in memory. */
export const MEDIA_LIMITS: Record<DeviceClass, { maxFileMB: number }> = {
  low: { maxFileMB: 200 },
  mid: { maxFileMB: 500 },
  high: { maxFileMB: 1000 },
};

/** Safari and Firefox don't report memory, so they are judged by whether they look like a phone. */
export function classifyDevice(memoryGB: number | undefined, touchFirst: boolean): DeviceClass {
  if (memoryGB === undefined) return touchFirst ? 'mid' : 'high';
  if (memoryGB <= 2) return 'low';
  return memoryGB < 8 || touchFirst ? 'mid' : 'high';
}

export function deviceClass(): DeviceClass {
  const { deviceMemory } = navigator as Navigator & { deviceMemory?: number };
  return classifyDevice(deviceMemory, matchMedia('(pointer: coarse)').matches);
}
