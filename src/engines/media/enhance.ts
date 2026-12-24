import { Tape, joinChunks, type Effect } from './effects';

/** Everything here runs at 48 kHz, like the noise remover. */
const RATE = 48_000;

/** Runs effects one after another. */
export function chain(...effects: Effect[]): Effect {
  return {
    push: (channels) => effects.reduce((sound, effect) => effect.push(sound), channels),
    end() {
      let held: Float32Array[] = [];
      for (const effect of effects) {
        const passed = held.length > 0 ? effect.push(held) : [];
        const rest = effect.end();
        held = rest.map((samples, c) => joinChunks([passed[c] ?? new Float32Array(0), samples]));
      }
      return held;
    },
  };
}

/** Long recordings are measured from this much sound, because removing noise is slow. */
const MEASURED_SECONDS = 120;
const WINDOW = 10 * RATE;

/** How much of a recording is listened to, in seconds. */
export const measuredLength = (seconds: number) => Math.min(seconds, MEASURED_SECONDS);

/** Lets through ten seconds at a time, spread evenly over a recording of this many seconds. */
export function createSampler(channelCount: number, seconds: number): Effect {
  const every = Math.max(1, seconds / MEASURED_SECONDS) * WINDOW;
  let position = 0;
  return {
    push(channels) {
      const kept: Float32Array[][] = channels.map(() => []);
      const { length } = channels[0]!;
      for (let from = 0; from < length;) {
        const into = (position + from) % every;
        const keep = into < WINDOW;
        const step = Math.max(1, Math.ceil((keep ? WINDOW : every) - into));
        const to = Math.min(length, from + step);
        if (keep) channels.forEach((samples, c) => kept[c]!.push(samples.subarray(from, to)));
        from = to;
      }
      position += length;
      return kept.map(joinChunks);
    },
    end: () => Array.from({ length: channelCount }, () => new Float32Array(0)),
  };
}

type Coefficients = { b0: number; b1: number; b2: number; a1: number; a2: number };

function highPass(hertz: number): Coefficients {
  const w = (2 * Math.PI * hertz) / RATE;
  const alpha = Math.sin(w) / Math.SQRT2;
  const a0 = 1 + alpha;
  const edge = (1 + Math.cos(w)) / 2 / a0;
  return { b0: edge, b1: -2 * edge, b2: edge, a1: (-2 * Math.cos(w)) / a0, a2: (1 - alpha) / a0 };
}

/** Raises or lowers the sound around one pitch. */
function bell(hertz: number, decibels: number, q: number): Coefficients {
  const amplitude = 10 ** (decibels / 40);
  const w = (2 * Math.PI * hertz) / RATE;
  const alpha = Math.sin(w) / (2 * q);
  const a0 = 1 + alpha / amplitude;
  const middle = (-2 * Math.cos(w)) / a0;
  return {
    b0: (1 + alpha * amplitude) / a0,
    b1: middle,
    b2: (1 - alpha * amplitude) / a0,
    a1: middle,
    a2: (1 - alpha / amplitude) / a0,
  };
}

/** Filters a block in place, because these run on every sample of long recordings. */
function createFilter({ b0, b1, b2, a1, a2 }: Coefficients) {
  let z1 = 0;
  let z2 = 0;
  return (samples: Float32Array | Float64Array) => {
    for (let i = 0; i < samples.length; i++) {
      const input = samples[i]!;
      const output = b0 * input + z1;
      z1 = b1 * input - a1 * output + z2;
      z2 = b2 * input - a2 * output;
      samples[i] = output;
    }
  };
}

const RUMBLE = highPass(80);
const CLARITY = [RUMBLE, bell(250, -2, 1), bell(3500, 3, 0.8)];

/** Takes out rumble. With clarity, also thins a boomy voice and brings the consonants forward. */
export function createTone(channelCount: number, clarity: boolean): Effect {
  const shapes = clarity ? CLARITY : [RUMBLE];
  const filters = Array.from({ length: channelCount }, () => shapes.map(createFilter));
  return {
    push: (channels) =>
      channels.map((samples, c) => {
        const output = samples.slice();
        for (const filter of filters[c]!) filter(output);
        return output;
      }),
    end: () => Array.from({ length: channelCount }, () => new Float32Array(0)),
  };
}

/** The ear's sensitivity at 48 kHz, from the ITU-R BS.1770 loudness standard. */
const EAR: Coefficients[] = [
  {
    b0: 1.53512485958697,
    b1: -2.69169618940638,
    b2: 1.19839281085285,
    a1: -1.69065929318241,
    a2: 0.73248077421585,
  },
  { b0: 1, b1: -2, b2: 1, a1: -1.99004745483398, a2: 0.99007225036621 },
];
const STEP = RATE / 10;
const toLoudness = (power: number) => -0.691 + 10 * Math.log10(power);
const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

/** Measures loudness as BS.1770 does, ignoring silences. Null means there was only silence. */
export function createMeter(channelCount: number) {
  const filters = Array.from({ length: channelCount }, () => EAR.map(createFilter));
  // One channel plays on both speakers, so it counts twice.
  const weight = channelCount === 1 ? 2 : 1;
  /** The power in each tenth of a second. */
  const steps: number[] = [];
  let sum = 0;
  let count = 0;
  return {
    listen(channels: Float32Array[]) {
      const heard = channels.map((samples, c) => {
        const copy = Float64Array.from(samples);
        for (const filter of filters[c]!) filter(copy);
        return copy;
      });
      for (let i = 0; i < heard[0]!.length; i++) {
        for (const samples of heard) sum += samples[i]! * samples[i]! * weight;
        if (++count === STEP) {
          steps.push(sum / STEP);
          sum = 0;
          count = 0;
        }
      }
    },
    loudness(): number | null {
      const all = steps.length > 0 || count === 0 ? steps : [sum / count];
      const blocks = all.length < 4 ? all : all.slice(3).map((_, i) => mean(all.slice(i, i + 4)));
      const audible = blocks.filter((power) => toLoudness(power) > -70);
      if (audible.length === 0) return null;
      const gate = toLoudness(mean(audible)) - 10;
      return toLoudness(mean(audible.filter((power) => toLoudness(power) > gate)));
    },
  };
}

const TARGET_LOUDNESS = -16;
/** More than this would mostly bring up hiss. */
const MAX_GAIN = 30;

/** Decibels that bring a recording to the usual loudness of podcasts. */
export const gainFor = (loudness: number | null) =>
  loudness === null ? 0 : Math.min(MAX_GAIN, TARGET_LOUDNESS - loudness);

/** Leaves room for the small overshoots that MP3 and AAC add. */
const CEILING = 10 ** (-1.5 / 20);
const LOOK_AHEAD = 240;
const RELEASE = 1 - Math.exp(-1 / (0.1 * RATE));

/** Changes the volume, and turns peaks down smoothly just before they would distort. */
export function createLeveller(channelCount: number, decibels: number): Effect {
  const gain = 10 ** (decibels / 20);
  const input = Array.from({ length: channelCount }, () => new Tape());
  /** Positions whose limits could still be the lowest ahead, with the lowest first. */
  const ahead: { at: number; limit: number }[] = [];
  const recent = new Float64Array(LOOK_AHEAD + 1);
  let seen = 0;
  let done = 0;
  let envelope = 1;
  let total = 0;

  function run(until: number): Float32Array[] {
    const from = done;
    const { end } = input[0]!;
    const sound = input.map((tape) => tape.read(from, end - from));
    const output = input.map(() => new Float32Array(Math.max(0, until - from)));
    for (; done < until; done++) {
      for (const last = Math.min(end, done + LOOK_AHEAD + 1); seen < last; seen++) {
        let peak = 0;
        for (const samples of sound) peak = Math.max(peak, Math.abs(samples[seen - from]!));
        const limit = peak * gain > CEILING ? CEILING / (peak * gain) : 1;
        while (ahead.length > 0 && ahead.at(-1)!.limit >= limit) ahead.pop();
        ahead.push({ at: seen, limit });
      }
      if (ahead[0]!.at < done) ahead.shift();
      envelope = Math.min(ahead[0]!.limit, envelope + (1 - envelope) * RELEASE);
      const slot = done % recent.length;
      total += envelope - recent[slot]!;
      recent[slot] = envelope;
      const level = (gain * total) / Math.min(done + 1, recent.length);
      for (let c = 0; c < sound.length; c++)
        output[c]![done - from] = sound[c]![done - from]! * level;
    }
    for (const tape of input) tape.dropBefore(done);
    return output;
  }

  return {
    push(channels) {
      channels.forEach((samples, c) => input[c]!.push(samples));
      return run(Math.max(done, input[0]!.end - LOOK_AHEAD));
    },
    end: () => run(input[0]!.end),
  };
}
