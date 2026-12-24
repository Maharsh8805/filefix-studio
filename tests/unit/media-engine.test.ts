// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ENCODERS_VERSION } from '@/config/vendor';
import { clampRange, extractAudio, fadeGain, readPeaks } from '@/engines/media/audio';
import { refuseHugeBuffers } from '@/engines/media/buffers';
import { planVideo } from '@/engines/media/plan';
import { trimVideo } from '@/engines/media/video';
import { encodeWav } from '@/engines/media/wav';
import { formatTime } from '@/lib/format';

const noReport = () => {};
const clip = new File([readFileSync('tests/fixtures/clip.mp4')], 'clip.mp4');

/** Two seconds: a quiet first half and a loud second half. */
function tone(rate = 44_100) {
  const wave = Float32Array.from(
    { length: rate * 2 },
    (_, i) => (i < rate ? 0.2 : 0.8) * Math.sin((2 * Math.PI * 440 * i) / rate),
  );
  return new File([encodeWav([wave, wave], rate)], 'tone.wav');
}

describe('huge buffers', () => {
  const FIREFOX =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:150.0) Gecko/20100101 Firefox/150.0';
  const CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/150.0.0.0 Safari/537.36';

  it('refuses them in Firefox only', () => {
    const firefox = { ArrayBuffer };
    refuseHugeBuffers(firefox, FIREFOX);
    expect(() => new firefox.ArrayBuffer(8, { maxByteLength: 2 ** 32 })).toThrow(RangeError);
    expect(new firefox.ArrayBuffer(8, { maxByteLength: 64 }).resizable).toBe(true);
    expect(new ArrayBuffer(8)).toBeInstanceOf(firefox.ArrayBuffer);

    const chrome = { ArrayBuffer };
    refuseHugeBuffers(chrome, CHROME);
    expect(chrome.ArrayBuffer).toBe(ArrayBuffer);
  });

  it('still writes the same files, and never asks for a huge buffer that would be granted', async () => {
    const convert = async () => ({
      wav: await extractAudio(tone(), { format: 'wav', kbps: 0 }, noReport),
      mp4: await trimVideo(clip, { range: { start: 0, end: 3 }, exact: false }, noReport),
    });
    const normal = await convert();
    const Original = ArrayBuffer;
    const granted: number[] = [];
    // Counts what reaches the real constructor.
    const scope = {
      ArrayBuffer: new Proxy(Original, {
        construct(target, args: [number, { maxByteLength?: number }?]) {
          granted.push(args[1]?.maxByteLength ?? args[0]);
          return Reflect.construct(target, args) as ArrayBuffer;
        },
      }),
    };
    refuseHugeBuffers(scope, FIREFOX);
    globalThis.ArrayBuffer = scope.ArrayBuffer;
    try {
      const limited = await convert();
      expect(new Uint8Array(limited.wav.bytes)).toEqual(new Uint8Array(normal.wav.bytes));
      expect(limited.mp4.bytes.byteLength).toBe(normal.mp4.bytes.byteLength);
    } finally {
      globalThis.ArrayBuffer = Original;
    }
    expect(granted.length).toBeGreaterThan(0);
    expect(Math.max(...granted)).toBeLessThan(50e6);
  });
});

describe('video size planning', () => {
  const source = { width: 1920, height: 1080, fps: 30, bytes: 400e6, hasAudio: true };
  const plan = (megabytes: number, minutes: number, changes = {}, maxSide?: number) =>
    planVideo({ ...source, duration: minutes * 60, ...changes }, megabytes * 1e6, maxSide);

  it('stays inside the size, including sound', () => {
    for (const [size, minutes] of [
      [10, 1],
      [25, 3],
      [100, 30],
    ] as const) {
      const { videoBps, audioBps } = plan(size, minutes)!;
      expect(((videoBps + audioBps) * minutes * 60) / 8).toBeLessThan(size * 0.95e6);
    }
  });

  it('gives the resolutions that the page copy promises', () => {
    expect(plan(10, 1)).toMatchObject({ height: 720, rough: false });
    expect(plan(25, 2)).toMatchObject({ height: 720 });
    expect(plan(50, 5)).toMatchObject({ height: 720 });
    expect(plan(100, 4.5)).toMatchObject({ height: 1080 });
    expect(plan(100, 10)).toMatchObject({ height: 720 });
  });

  it('keeps portrait videos portrait, with even sides', () => {
    const { width, height } = plan(10, 1, { width: 1080, height: 1922 })!;
    expect(width).toBe(720);
    expect(height % 2).toBe(0);
    expect(height / width).toBeCloseTo(1922 / 1080, 2);
  });

  it('halves a high frame rate before lowering the resolution', () => {
    expect(plan(30, 1, { fps: 60 })).toMatchObject({ height: 1080, fps: 30 });
    expect(plan(100, 1, { fps: 60 })!.fps).toBeUndefined();
  });

  it('obeys a resolution limit, never enlarges, and warns or refuses when it is hopeless', () => {
    expect(plan(100, 1, {}, 480)).toMatchObject({ height: 480 });
    expect(plan(100, 1, { width: 320, height: 180 }, 720)).toMatchObject({ height: 180 });
    expect(plan(10, 12)).toMatchObject({ rough: true });
    expect(plan(1, 60)).toBeNull();
    expect(plan(500, 1)!.videoBps).toBeLessThanOrEqual((source.bytes * 8) / 60);
  });
});

describe('ranges, fades and times', () => {
  it('fits a range to the real length', () => {
    expect(clampRange(undefined, 9)).toEqual({ start: 0, end: 9 });
    expect(clampRange({ start: 2, end: 99 }, 9)).toEqual({ start: 2, end: 9 });
    expect(() => clampRange({ start: 9 }, 9)).toThrow('empty-range');
  });

  it('fades at both ends, even when the fades overlap', () => {
    expect(fadeGain(0, 10, 2, 2)).toBe(0);
    expect(fadeGain(1, 10, 2, 2)).toBe(0.5);
    expect(fadeGain(5, 10, 2, 2)).toBe(1);
    expect(fadeGain(9, 10, 2, 2)).toBe(0.5);
    expect(fadeGain(1, 2, 4, 4)).toBe(0.25);
    expect(fadeGain(0, 10, 0, 0)).toBe(1);
  });

  it('formats times without rounding up to 60 seconds', () => {
    expect([0, 62.54, 59.96, 3600].map(formatTime)).toEqual([
      '0:00.0',
      '1:02.5',
      '1:00.0',
      '60:00.0',
    ]);
  });
});

/** WAV and stream copies need no browser codecs, so the real engine can run here. */
describe('media engine', () => {
  it('draws peaks that follow the loudness', async () => {
    const { peaks, duration } = await readPeaks(tone(), 10);
    expect(duration).toBeCloseTo(2, 2);
    expect(peaks[2]).toBeCloseTo(0.2, 1);
    expect(peaks[7]).toBeCloseTo(0.8, 1);
  });

  it('trims and fades, measuring the fade from the start of the clip', async () => {
    const job = {
      format: 'wav',
      kbps: 192,
      range: { start: 1, end: 2 },
      fadeIn: 0.5,
      fadeOut: 0.2,
    };
    const result = await extractAudio(tone(), { ...job, format: 'wav' }, noReport);
    const { peaks, duration } = await readPeaks(new Blob([result.bytes]), 20);
    expect(duration).toBeCloseTo(1, 2);
    expect(peaks[0]).toBeLessThan(0.12);
    expect(peaks[4]).toBeGreaterThan(0.3);
    expect(peaks[4]).toBeLessThan(0.5);
    expect(peaks[12]).toBeCloseTo(0.8, 1);
    expect(peaks[19]).toBeLessThan(0.25);
  });

  it('starts a fast MP4 cut on time, and reports the part hidden before it', async () => {
    // The clip has a keyframe every two seconds.
    const result = await trimVideo(clip, { range: { start: 3, end: 5 }, exact: false }, noReport);
    expect(result).toMatchObject({
      extension: 'mp4',
      hasAudio: true,
      video: { width: 640, height: 360 },
      leadHidden: true,
    });
    expect(result.lead).toBeCloseTo(1, 1);
    expect(result.duration).toBeGreaterThan(1.9);
    expect(result.duration).toBeLessThan(2.2);
  });

  it('reports a fast WEBM cut that has to start early', async () => {
    const webm = new File([readFileSync('tests/fixtures/keys.webm')], 'keys.webm');
    const result = await trimVideo(webm, { range: { start: 3, end: 4 }, exact: false }, noReport);
    expect(result).toMatchObject({ extension: 'webm', leadHidden: false });
    expect(result.lead).toBeCloseTo(1, 1);
    expect(result.duration).toBeCloseTo(2, 1);
  });

  it('explains files it cannot use', async () => {
    const job = { format: 'wav', kbps: 192 } as const;
    const fails = (file: Blob, code: string) =>
      expect(extractAudio(file, job, noReport)).rejects.toMatchObject({ code });
    await fails(new Blob([]), 'empty-file');
    await fails(new Blob(['not media at all, just text']), 'wrong-type');
    await fails(new Blob([readFileSync('tests/fixtures/silent.webm')]), 'no-audio');
    await expect(
      trimVideo(tone(), { range: { start: 0 }, exact: false }, noReport),
    ).rejects.toMatchObject({ code: 'no-video' });
  });

  it('uses the same version of every media package', () => {
    for (const name of [
      'mediabunny',
      ...['mp3', 'aac', 'flac'].map((c) => `@mediabunny/${c}-encoder`),
    ]) {
      const { version } = JSON.parse(readFileSync(`node_modules/${name}/package.json`, 'utf8'));
      expect(version, name).toBe(ENCODERS_VERSION);
    }
  });
});
