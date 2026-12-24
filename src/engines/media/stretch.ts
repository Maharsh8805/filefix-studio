import { Tape, joinChunks, type Effect } from './effects';

/** Seconds of each overlapping piece, and how far to look either side for a good join. */
const HOP = 0.02;
const SEARCH = 0.01;

/**
 * Plays sound faster or slower at the same pitch (WSOLA). Short pieces are taken from the source at
 * the new pace and cross-faded. Each piece is nudged to where its wave lines up with the last one.
 */
export function createStretcher(channelCount: number, sampleRate: number, speed: number): Effect {
  const hop = Math.round(sampleRate * HOP);
  const search = Math.round(sampleRate * SEARCH);
  const tapes = Array.from({ length: channelCount }, () => new Tape());
  /** All channels mixed, for finding joins, so that left and right stay together. */
  const mix = new Tape();
  const fadeIn = Float32Array.from(
    { length: hop },
    (_, i) => 0.5 - 0.5 * Math.cos((Math.PI * (i + 0.5)) / hop),
  );
  const tails = tapes.map(() => new Float32Array(hop));
  let mixTail = new Float32Array(hop);
  let piece = 0;
  let received = 0;
  let written = 0;

  function likeness(candidate: Float32Array, step: number): number {
    let product = 0;
    let energy = 1e-9;
    for (let i = 0; i < hop; i += step) {
      const value = candidate[i]!;
      product += value * mixTail[i]!;
      energy += value * value;
    }
    return product / Math.sqrt(energy);
  }

  function bestStart(target: number): number {
    let best = target;
    let score = -Infinity;
    const scan = (from: number, to: number, stride: number, step: number) => {
      for (let at = Math.max(mix.start, from); at <= to; at += stride) {
        const found = likeness(mix.read(at, hop), step);
        if (found > score) [score, best] = [found, at];
      }
    };
    scan(target - search, target + search, 4, 4);
    score = -Infinity;
    const middle = best;
    scan(middle - 3, middle + 3, 1, 2);
    return best;
  }

  function run(finished: boolean): Float32Array[] {
    const output: Float32Array[][] = tapes.map(() => []);
    for (;;) {
      const target = Math.round(piece * hop * speed);
      if (finished ? target >= received : target + search + 2 * hop > mix.end) break;
      const from = piece === 0 ? 0 : bestStart(target);
      tapes.forEach((tape, c) => {
        const source = tape.read(from, 2 * hop);
        const block = source.slice(0, hop);
        if (piece > 0) {
          const tail = tails[c]!;
          for (let i = 0; i < hop; i++) block[i] = tail[i]! + (block[i]! - tail[i]!) * fadeIn[i]!;
        }
        tails[c] = source.slice(hop);
        output[c]!.push(block);
      });
      mixTail = mix.read(from + hop, hop).slice();
      piece++;
      const oldest = Math.round(piece * hop * speed) - search;
      for (const tape of [...tapes, mix]) tape.dropBefore(oldest);
    }
    const blocks = output.map(joinChunks);
    written += blocks[0]!.length;
    if (!finished) return blocks;
    const extra = written - Math.round(received / speed);
    return extra > 0
      ? blocks.map((block) => block.subarray(0, Math.max(0, block.length - extra)))
      : blocks;
  }

  function add(channels: Float32Array[]) {
    const mixed = new Float32Array(channels[0]!.length);
    tapes.forEach((tape, c) => {
      const samples = channels[c] ?? channels[0]!;
      tape.push(samples);
      for (let i = 0; i < mixed.length; i++) mixed[i]! += samples[i]!;
    });
    mix.push(mixed);
  }

  return {
    push(channels) {
      received += channels[0]!.length;
      add(channels);
      return run(false);
    },
    end() {
      const silence = new Float32Array(Math.ceil(hop * (4 + 2 * speed)) + 2 * search);
      add(tapes.map(() => silence));
      return run(true);
    },
  };
}
