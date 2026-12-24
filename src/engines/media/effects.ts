import { AudioSample } from 'mediabunny';

/** Changes sound as it streams past. The output can be a different length from the input. */
export type Effect = {
  push(channels: Float32Array[]): Float32Array[];
  /** Returns whatever is still held back. */
  end(): Float32Array[];
};

/** A list of samples that grows at one end and is dropped from the other. */
export class Tape {
  private data = new Float32Array(1 << 16);
  /** Position of the first sample still held. */
  start = 0;
  end = 0;

  push(samples: Float32Array) {
    const held = this.end - this.start;
    if (held + samples.length > this.data.length) {
      const larger = new Float32Array(Math.max(this.data.length * 2, held + samples.length));
      larger.set(this.data.subarray(0, held));
      this.data = larger;
    }
    this.data.set(samples, held);
    this.end += samples.length;
  }

  read(from: number, length: number): Float32Array {
    return this.data.subarray(from - this.start, from - this.start + length);
  }

  /** Forgets everything before a position. */
  dropBefore(position: number) {
    const cut = Math.min(position, this.end) - this.start;
    if (cut <= 0) return;
    this.data.copyWithin(0, cut, this.end - this.start);
    this.start += cut;
  }
}

export function joinChunks(chunks: Float32Array[]): Float32Array {
  const joined = new Float32Array(chunks.reduce((total, chunk) => total + chunk.length, 0));
  let at = 0;
  for (const chunk of chunks) {
    joined.set(chunk, at);
    at += chunk.length;
  }
  return joined;
}

export function readChannels(sample: AudioSample): Float32Array[] {
  return Array.from({ length: sample.numberOfChannels }, (_, planeIndex) => {
    const plane = new Float32Array(sample.numberOfFrames);
    sample.copyTo(plane, { planeIndex, format: 'f32-planar' });
    return plane;
  });
}

function toSample(channels: Float32Array[], sampleRate: number, timestamp: number): AudioSample {
  return new AudioSample({
    data: joinChunks(channels) as Float32Array<ArrayBuffer>,
    format: 'f32-planar',
    numberOfChannels: channels.length,
    sampleRate,
    timestamp,
  });
}

/** Runs an effect inside a conversion. `length` is how long the source lasts, in seconds. */
export function effectProcessor(effect: Effect, length: number) {
  let first: number | undefined;
  let written = 0;
  return (sample: AudioSample): AudioSample[] => {
    first ??= sample.timestamp;
    const { sampleRate } = sample;
    const blocks = [effect.push(readChannels(sample))];
    // Nothing says which sample is the last, but the last one reaches the end of the source.
    if (sample.timestamp + sample.numberOfFrames / sampleRate >= length - 0.002) {
      blocks.push(effect.end());
    }
    return blocks
      .filter(([left]) => left && left.length > 0)
      .map((block) => {
        const output = toSample(block, sampleRate, first! + written / sampleRate);
        written += block[0]!.length;
        return output;
      });
  };
}
