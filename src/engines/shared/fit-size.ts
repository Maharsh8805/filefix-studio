export type SizeRange = { minBytes: number; maxBytes: number };

/**
 * Forms disagree on whether 1 KB is 1,000 or 1,024 bytes. Using the stricter reading at each end
 * gives a file that passes either way.
 */
export function rangeFromKB(maxKB: number, minKB = 0): SizeRange {
  const maxBytes = Math.floor(maxKB * 1000);
  // In a very narrow range the two readings cross, so the maximum wins.
  return { minBytes: Math.min(Math.ceil(minKB * 1024), maxBytes), maxBytes };
}

export type FitOptions = {
  range: SizeRange;
  minQuality: number;
  maxQuality: number;
  /** Smallest scale allowed, so an impossible target can't shrink an image to nothing. */
  minScale: number;
  /** Quality has no effect on lossless formats, so only the dimensions change. */
  lossless?: boolean;
  encode: (scale: number, quality: number) => Promise<ArrayBuffer>;
  onAttempt?: (attempt: number) => void;
  maxSteps?: number;
  /** Stop searching once a result uses this much of the allowance. */
  closeEnough?: number;
};

export type FitResult = {
  bytes: ArrayBuffer;
  quality: number;
  scale: number;
  outcome: 'met' | 'too-big' | 'too-small';
};

/**
 * Finds the best-looking encoding that fits the range: a binary search on quality, reducing the
 * dimensions only when the lowest acceptable quality is still too big.
 */
export async function fitToSize(options: FitOptions): Promise<FitResult> {
  const { range, minQuality, maxQuality, minScale, lossless = false } = options;
  const { maxSteps = 8, closeEnough = 0.97 } = options;
  let attempts = 0;
  const attempt = async (scale: number, quality: number) => {
    options.onAttempt?.(++attempts);
    return { bytes: await options.encode(scale, quality), quality, scale };
  };
  const outcome = (bytes: ArrayBuffer): FitResult['outcome'] => {
    if (bytes.byteLength > range.maxBytes) return 'too-big';
    return bytes.byteLength < range.minBytes ? 'too-small' : 'met';
  };

  let scale = 1;
  let best = await attempt(scale, lossless ? maxQuality : minQuality);
  while (best.bytes.byteLength > range.maxBytes) {
    if (scale <= minScale) return { ...best, outcome: 'too-big' };
    // Size falls roughly with area, so jump close to the answer, always by at least 10%.
    const estimate = Math.sqrt(range.maxBytes / best.bytes.byteLength);
    scale = Math.max(minScale, scale * Math.min(0.9, estimate));
    best = await attempt(scale, lossless ? maxQuality : minQuality);
  }
  if (lossless) return { ...best, outcome: outcome(best.bytes) };

  const top = await attempt(scale, maxQuality);
  if (top.bytes.byteLength <= range.maxBytes) return { ...top, outcome: outcome(top.bytes) };

  let low = minQuality;
  let high = maxQuality;
  for (let step = 0; step < maxSteps && high - low > 1; step++) {
    if (best.bytes.byteLength >= range.maxBytes * closeEnough) break;
    const middle = Math.round((low + high) / 2);
    const candidate = await attempt(scale, middle);
    if (candidate.bytes.byteLength <= range.maxBytes) {
      low = middle;
      if (candidate.bytes.byteLength >= best.bytes.byteLength) best = candidate;
    } else {
      high = middle;
    }
  }
  return { ...best, outcome: outcome(best.bytes) };
}
