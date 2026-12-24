import type { Rnnoise } from '@shiguredo/rnnoise-wasm';
import { ToolError } from '../shared/errors';
import { Tape, joinChunks, type Effect } from './effects';

/** RNNoise works on exactly this many samples at a time, at 48 kHz, and answers two blocks late. */
const BLOCK = 480;
const DELAY = 960;
/** It expects 16-bit loudness. */
const SCALE = 32_768;

let library: Promise<Rnnoise> | undefined;

export function loadDenoiser(): Promise<Rnnoise> {
  library ??= (async () => {
    const { Rnnoise } = await import('@shiguredo/rnnoise-wasm');
    return Rnnoise.load();
  })().catch(() => {
    library = undefined;
    throw new ToolError('download-failed');
  });
  return library;
}

/** Strength runs from 0 to 1. Anything below 1 leaves some of the original sound in. */
export function createDenoiser(rnnoise: Rnnoise, channelCount: number, strength: number): Effect {
  const channels = Array.from({ length: channelCount }, () => ({
    state: rnnoise.createDenoiseState(),
    input: new Tape(),
    processed: 0,
  }));
  let received = 0;

  function run(channel: (typeof channels)[number], limit: number): Float32Array {
    const { state, input } = channel;
    const output: Float32Array[] = [];
    while (channel.processed + BLOCK <= input.end) {
      const block = input.read(channel.processed, BLOCK).map((value) => value * SCALE);
      state.processFrame(block);
      // The answer belongs to an earlier part of the recording.
      const from = channel.processed - DELAY;
      channel.processed += BLOCK;
      if (from < 0) continue;
      const original = input.read(from, BLOCK);
      const length = Math.min(BLOCK, limit - from);
      if (length <= 0) break;
      const clean = new Float32Array(length);
      for (let i = 0; i < length; i++) {
        clean[i] = (block[i]! / SCALE) * strength + original[i]! * (1 - strength);
      }
      output.push(clean);
      input.dropBefore(from + BLOCK);
    }
    return joinChunks(output);
  }

  return {
    push(planes) {
      received += planes[0]!.length;
      return channels.map((channel, c) => {
        channel.input.push(planes[c] ?? planes[0]!);
        return run(channel, Infinity);
      });
    },
    end() {
      const silence = new Float32Array(DELAY + BLOCK);
      const rest = channels.map((channel) => {
        channel.input.push(silence);
        const samples = run(channel, received);
        channel.state.destroy();
        return samples;
      });
      return rest;
    },
  };
}
