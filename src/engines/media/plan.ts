/** Shorter sides to choose from when a video has to lose resolution. */
const SIDES = [2160, 1440, 1080, 720, 480, 360, 240];
/** Bits for each pixel of each frame. Below this, H.264 starts to look blocky. */
const COMFORTABLE = 0.04;
const MIN_VIDEO_BPS = 40_000;
/** Room for the container and for encoders that overshoot. */
const SAFETY = 0.94;

export type VideoSource = {
  duration: number;
  width: number;
  height: number;
  fps: number;
  bytes: number;
  hasAudio: boolean;
};

export type VideoPlan = {
  videoBps: number;
  /** 0 when there is no audio. */
  audioBps: number;
  width: number;
  height: number;
  /** Set only when frames have to be dropped. */
  fps?: number;
  rough: boolean;
};

const even = (value: number) => Math.max(2, 2 * Math.round(value / 2));

/**
 * Shares the bits between picture and sound, then picks the largest picture they can fill well.
 * Returns null if the video is too long for the size to be watchable at all.
 */
export function planVideo(
  source: VideoSource,
  maxBytes: number,
  maxSide = Infinity,
): VideoPlan | null {
  const { duration, width, height, fps } = source;
  const total = (maxBytes * 8 * SAFETY) / duration;
  const audioBps = source.hasAudio
    ? ([128_000, 96_000, 64_000].find((bps) => bps <= total * 0.15) ?? 48_000)
    : 0;
  // Spending more than the original used would only waste space.
  const videoBps = Math.min(total - audioBps, (source.bytes * 8) / duration);
  if (videoBps < MIN_VIDEO_BPS) return null;

  const short = Math.min(width, height);
  const sizeFor = (side: number) => ({
    width: even((width * side) / short),
    height: even((height * side) / short),
  });
  const sides = [short, ...SIDES.filter((side) => side < short)].filter((side) => side <= maxSide);
  if (sides.length === 0) sides.push(Math.min(short, maxSide));
  const options = sides.flatMap((side) => {
    const size = sizeFor(side);
    const rates = fps > 31 ? [fps, 30] : [fps];
    return rates.map((rate) => ({
      ...size,
      fps: rate === fps ? undefined : rate,
      density: videoBps / (size.width * size.height * rate),
    }));
  });
  const chosen = options.find((option) => option.density >= COMFORTABLE) ?? options.at(-1)!;
  const { density, ...picture } = chosen;
  return { videoBps, audioBps, ...picture, rough: density < COMFORTABLE * 0.6 };
}
