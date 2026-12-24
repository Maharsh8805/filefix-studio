import { GIFEncoder, applyPalette, quantize } from 'gifenc';
import { CanvasSink } from 'mediabunny';
import { ToolError } from '../shared/errors';
import type { ReportStage } from '../shared/worker-client';
import { clampRange } from './audio';
import type { GifJob, MediaOutcome } from './types';
import { openVideo } from './video';

/** Pixels in all frames together. Beyond this a GIF runs to hundreds of megabytes. */
const MAX_PIXELS = 250e6;
const PALETTE_FRAMES = 12;
const PALETTE_PIXELS = 400_000;
/** The last palette entry means "same as the frame before". */
const UNCHANGED = 255;

/** A fixed pattern hides the bands that 255 colours leave, without flickering between frames. */
const PATTERN = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(
  (value) => ((value + 0.5) / 16 - 0.5) * 14,
);

export function dither(pixels: Uint8ClampedArray, width: number) {
  for (let i = 0; i < pixels.length; i += 4) {
    const at = i / 4;
    const nudge = PATTERN[((Math.floor(at / width) & 3) << 2) | ((at % width) & 3)]!;
    pixels[i]! += nudge;
    pixels[i + 1]! += nudge;
    pixels[i + 2]! += nudge;
  }
}

/** Marks pixels that match the frame before, which compress to almost nothing. */
export function markUnchanged(frame: Uint8Array, previous: Uint8Array): Uint8Array {
  return frame.map((colour, i) => (colour === previous[i] ? UNCHANGED : colour));
}

function readPixels(canvas: HTMLCanvasElement | OffscreenCanvas): Uint8ClampedArray {
  const context = canvas.getContext('2d') as OffscreenCanvasRenderingContext2D | null;
  if (!context) throw new ToolError('unsupported-browser');
  return context.getImageData(0, 0, canvas.width, canvas.height).data;
}

export async function videoToGif(
  file: Blob,
  job: GifJob,
  report: ReportStage,
): Promise<MediaOutcome> {
  report(0.01, 'Opening video');
  const { input, info, track } = await openVideo(file);
  try {
    const { start, end } = clampRange(job.range, info.duration);
    const width = Math.min(job.width, info.video.width);
    const height = Math.max(1, Math.round((info.video.height * width) / info.video.width));
    const count = Math.max(1, Math.round((end - start) * job.fps));
    if (count * width * height > MAX_PIXELS) throw new ToolError('gif-too-long');
    if (!(await track.canDecode())) throw new ToolError('unsupported-codec');

    const sink = new CanvasSink(track, { width, height, fit: 'fill', poolSize: 2 });
    const timeOf = (frame: number) => start + frame / job.fps;

    // One set of colours for the whole GIF, chosen from frames spread across it.
    report(0.02, 'Choosing colours');
    const looks = Math.min(count, PALETTE_FRAMES);
    const step = Math.max(1, Math.round((looks * width * height) / PALETTE_PIXELS));
    const seen: number[] = [];
    const moments = Array.from({ length: looks }, (_, i) =>
      timeOf(Math.floor(((i + 0.5) * count) / looks)),
    );
    for await (const wrapped of sink.canvasesAtTimestamps(moments)) {
      if (!wrapped) continue;
      const colours = new Uint32Array(readPixels(wrapped.canvas).buffer);
      for (let i = 0; i < colours.length; i += step) seen.push(colours[i]!);
    }
    if (seen.length === 0) throw new ToolError('corrupt-file');
    const colours = quantize(new Uint8Array(Uint32Array.from(seen).buffer), UNCHANGED);
    const palette = Array.from({ length: 256 }, (_, i) => colours[i] ?? [0, 0, 0]);

    const gif = GIFEncoder();
    let previous: Uint8Array | undefined;
    let done = 0;
    const times = Array.from({ length: count }, (_, i) => timeOf(i));
    for await (const wrapped of sink.canvasesAtTimestamps(times)) {
      // GIF counts time in hundredths of a second, so round the moments rather than the gaps.
      const ticks = (frame: number) => Math.round((frame / job.fps) * 100);
      const delay = (ticks(done + 1) - ticks(done)) * 10;
      done++;
      let index = previous;
      if (wrapped) {
        const pixels = readPixels(wrapped.canvas);
        dither(pixels, width);
        index = applyPalette(new Uint8Array(pixels.buffer), colours);
      }
      if (!index) continue;
      gif.writeFrame(previous ? markUnchanged(index, previous) : index, width, height, {
        palette: previous ? undefined : palette,
        transparent: previous !== undefined,
        transparentIndex: UNCHANGED,
        dispose: 1,
        delay,
      });
      previous = index;
      report(0.05 + 0.95 * (done / count), 'Making GIF');
    }
    gif.finish();
    return {
      bytes: gif.bytes().buffer,
      mime: 'image/gif',
      extension: 'gif',
      duration: count / job.fps,
      video: { width, height },
      hasAudio: false,
    };
  } finally {
    input.dispose();
  }
}
