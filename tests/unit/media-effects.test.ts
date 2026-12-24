// @vitest-environment node
import type { VideoSample } from 'mediabunny';
import { describe, expect, it, vi } from 'vitest';
import { compressAudio, extractAudio } from '@/engines/media/audio';
import { createDenoiser, loadDenoiser } from '@/engines/media/denoise';
import { retime, sizeForSide } from '@/engines/media/edit-video';
import { joinChunks, type Effect } from '@/engines/media/effects';
import { dither, markUnchanged } from '@/engines/media/gif';
import {
  chain,
  createLeveller,
  createMeter,
  createSampler,
  createTone,
  gainFor,
} from '@/engines/media/enhance';
import { createStretcher } from '@/engines/media/stretch';
import { encodeWav } from '@/engines/media/wav';

const RATE = 48_000;
const noReport = () => {};
const sine = (seconds: number, hertz = 440, gain = 0.5) =>
  Float32Array.from(
    { length: seconds * RATE },
    (_, i) => gain * Math.sin((2 * Math.PI * hertz * i) / RATE),
  );
const loudness = (samples: Float32Array) =>
  Math.sqrt(samples.reduce((total, value) => total + value * value, 0) / samples.length);

/** Feeds an effect in uneven pieces, as a decoder would. */
function runEffect(effect: Effect, channels: Float32Array[], chunk = 1111) {
  const pieces: Float32Array[][] = [];
  for (let at = 0; at < channels[0]!.length; at += chunk) {
    pieces.push(effect.push(channels.map((channel) => channel.subarray(at, at + chunk))));
  }
  pieces.push(effect.end());
  return channels.map((_, c) => joinChunks(pieces.map((piece) => piece[c]!)));
}

/** Upward crossings a second, which is the pitch of a pure tone. */
function pitch(samples: Float32Array) {
  let crossings = 0;
  for (let i = 1; i < samples.length; i++) if (samples[i - 1]! < 0 && samples[i]! >= 0) crossings++;
  return (crossings * RATE) / samples.length;
}

describe('speed change', () => {
  it.each([0.25, 0.5, 0.75, 1.25, 1.5, 2, 3, 4])('keeps pitch and loudness at %sx', (speed) => {
    const [left, right] = runEffect(createStretcher(2, RATE, speed), [sine(2), sine(2)]);
    expect(Math.abs(left!.length - (2 * RATE) / speed)).toBeLessThanOrEqual(1);
    expect(right).toEqual(left);
    const middle = left!.subarray(RATE / 10, -RATE / 10);
    expect(pitch(middle)).toBeGreaterThan(434);
    expect(pitch(middle)).toBeLessThan(446);
    expect(loudness(middle)).toBeCloseTo(0.354, 1);
  });

  it('handles a clip shorter than one piece', () => {
    const [out] = runEffect(createStretcher(1, RATE, 2), [sine(0.01)]);
    expect(out).toHaveLength(240);
  });

  it('changes the length of a real file', async () => {
    const file = new File([encodeWav([sine(2)], RATE)], 'tone.wav');
    const result = await extractAudio(file, { format: 'wav', kbps: 192, speed: 2 }, noReport);
    expect(result.duration).toBe(1);
    expect((result.bytes.byteLength - 44) / 2 / RATE).toBeCloseTo(1, 2);
  });

  it('moves frames and never exceeds the original frame rate', () => {
    const frames = (speed: number) => {
      const move = retime(speed, 30);
      return Array.from({ length: 120 }, (_, i) => {
        const sample = {
          timestamp: i / 30,
          duration: 1 / 30,
          setTimestamp(value: number) {
            this.timestamp = value;
          },
          setDuration() {},
        };
        return move(sample as unknown as VideoSample)?.timestamp;
      }).filter((time) => time !== undefined);
    };
    expect(frames(2)).toHaveLength(60);
    expect(frames(1.5)).toHaveLength(80);
    expect(frames(0.5)).toHaveLength(120);
    expect(frames(0.5).at(-1)).toBeCloseTo((119 / 30) * 2);
  });
});

describe('noise removal', async () => {
  // The library refuses to start anywhere but a browser.
  vi.stubGlobal('window', globalThis);
  vi.stubGlobal('document', { currentScript: null });
  const rnnoise = await loadDenoiser();
  vi.unstubAllGlobals();
  let seed = 1;
  const noise = Float32Array.from({ length: RATE * 3 }, () => {
    seed = (seed * 16_807) % 2_147_483_647;
    return (seed / 2_147_483_647 - 0.5) * 0.2;
  });

  it('quietens steady noise and keeps the length', () => {
    const [clean] = runEffect(createDenoiser(rnnoise, 1, 1), [noise]);
    expect(clean).toHaveLength(noise.length);
    expect(loudness(clean!.subarray(RATE))).toBeLessThan(loudness(noise) / 10);
  });

  it('lines the original up when it is mixed back in', () => {
    const [mixed] = runEffect(createDenoiser(rnnoise, 1, 0), [noise]);
    expect(mixed).toEqual(noise);
  });
});

describe('voice enhancement', () => {
  const measure = (...channels: Float32Array[]) => {
    const meter = createMeter(channels.length);
    meter.listen(channels);
    return meter.loudness();
  };

  it('measures loudness as the standard defines it', () => {
    // BS.1770: a full-scale 997 Hz tone in one of two channels is -3.01 LUFS.
    const tone = sine(3, 997, 1);
    expect(measure(tone, new Float32Array(tone.length))).toBeCloseTo(-3.01, 1);
    expect(measure(tone)).toBeCloseTo(0, 1);
    // Silence doesn't count, whether it is in the recording or all of it.
    expect(measure(joinChunks([tone, new Float32Array(RATE * 6)]))).toBeGreaterThan(-0.5);
    expect(measure(new Float32Array(RATE))).toBeNull();
    expect(gainFor(null)).toBe(0);
    expect(gainFor(-65)).toBe(30);
  });

  it('never exceeds the ceiling, keeps the length and keeps the channels together', () => {
    const left = sine(1, 300, 0.05);
    for (let i = 40_000; i < 40_400; i++) left[i] = i % 7 < 3 ? 0.9 : -0.9;
    left[0] = -1;
    left[left.length - 1] = 1;
    const right = left.map((value) => value / 2);
    const [a, b] = runEffect(createLeveller(2, 12), [left, right]);
    expect(a).toHaveLength(left.length);
    expect(a!.reduce((most, value) => Math.max(most, Math.abs(value)), 0)).toBeLessThan(0.8415);
    expect(b![40_200]! * 2).toBeCloseTo(a![40_200]!, 5);
    // Quiet parts away from the peak get the whole increase.
    expect(
      loudness(a!.subarray(30_000, 39_000)) / loudness(left.subarray(30_000, 39_000)),
    ).toBeCloseTo(10 ** (12 / 20), 1);
  });

  it('measures long recordings from windows spread through them', () => {
    const kept = (seconds: number) => {
      const position = Float32Array.from({ length: seconds * 480 }, (_, i) => i);
      // A hundredth of the sound, to keep the test quick: each value stands for 100 samples.
      const sound = new Float32Array(seconds * RATE);
      for (let i = 0; i < sound.length; i++) sound[i] = position[Math.floor(i / 100)]! / 480;
      return runEffect(createSampler(1, seconds), [sound], 48_111)[0]!;
    };
    expect(kept(30)).toHaveLength(30 * RATE);
    const long = kept(240);
    expect(Math.abs(long.length - 120 * RATE)).toBeLessThan(50);
    // Ten seconds from the start, then from twenty seconds in, and so on.
    expect(long[11 * RATE]).toBeCloseTo(21, 1);
    expect(long.at(-1)).toBeCloseTo(230, 1);
  });

  it('removes rumble and lifts speech', () => {
    const change = (hertz: number, clarity: boolean) => {
      const tone = sine(1, hertz);
      const [out] = runEffect(createTone(1, clarity), [tone]);
      return 20 * Math.log10(loudness(out!.subarray(RATE / 2)) / loudness(tone));
    };
    expect(change(30, false)).toBeLessThan(-15);
    expect(change(1000, false)).toBeCloseTo(0, 1);
    expect(change(3500, true)).toBeCloseTo(3, 0);
    expect(change(250, true)).toBeCloseTo(-2, 0);
  });

  it('passes on everything when effects hold sound back', () => {
    const sound = sine(0.5);
    const [out] = runEffect(chain(createLeveller(1, 0), createLeveller(1, 0)), [sound]);
    expect(out).toHaveLength(sound.length);
    expect(out![12_345]).toBeCloseTo(sound[12_345]!, 5);
  });

  it('brings a quiet file to the target without changing its length', async () => {
    const file = new File([encodeWav([sine(3, 997, 0.01)], RATE)], 'quiet.wav');
    const job = { format: 'wav', kbps: 192, enhance: { clarity: false } } as const;
    const { bytes, gain } = await extractAudio(file, job, noReport);
    expect(gain).toBeCloseTo(24, 0);
    const samples = Float32Array.from(new Int16Array(bytes, 44), (value) => value / 32_768);
    expect(samples).toHaveLength(3 * RATE);
    expect(measure(samples)).toBeCloseTo(-16, 0);
  });
});

describe('audio size limits', () => {
  const song = new File([encodeWav([sine(20), sine(20)], RATE)], 'song.wav');
  const limit = (maxBytes: number) =>
    compressAudio(song, { format: 'wav', maxBytes }, noReport).catch((error) => error.code);

  it('returns a file that already fits, and refuses the impossible', async () => {
    expect(await limit(10e6)).toMatchObject({ unchanged: true, fit: 'met' });
    expect(await limit(1000)).toBe('target-too-small');
  });
});

describe('GIF frames', () => {
  it('marks only the pixels that stayed the same', () => {
    expect([...markUnchanged(Uint8Array.of(1, 2, 3), Uint8Array.of(1, 9, 3))]).toEqual([
      255, 2, 255,
    ]);
  });

  it('dithers without shifting the overall brightness', () => {
    const pixels = new Uint8ClampedArray(16 * 4).fill(100);
    dither(pixels, 4);
    const reds = Array.from({ length: 16 }, (_, i) => pixels[i * 4]!);
    expect(new Set(reds).size).toBeGreaterThan(8);
    expect(reds.reduce((total, red) => total + red, 0) / 16).toBeCloseTo(100, 0);
    expect(pixels[3]).toBe(100);
  });
});

it('sizes a video by its shorter side, with even numbers', () => {
  expect(sizeForSide({ width: 1920, height: 1080 }, 720)).toEqual({ width: 1280, height: 720 });
  expect(sizeForSide({ width: 1080, height: 1921 }, 481)).toEqual({ width: 482, height: 856 });
});
