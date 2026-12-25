import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { BlobSource, ALL_FORMATS, Input } from 'mediabunny';
import { encodeWav } from '../../src/engines/media/wav';
import { READY, choose, download, start } from './helpers';

const CLIP = 'tests/fixtures/clip.mp4';

/**
 * The WebKit test build has no codecs on Windows, and Linux ones on Linux. Neither matches Safari, which
 * has had its own video codecs since 16.4.
 */
const needsCodecs = () =>
  test.skip(
    ({ browserName }) => browserName === 'webkit',
    'This build doesn’t have Safari’s codecs',
  );

function toneFile(name: string, seconds: number, rate = 44_100, gain = 0.5) {
  const wave = Float32Array.from(
    { length: seconds * rate },
    (_, i) => gain * Math.sin((2 * Math.PI * 440 * i) / rate),
  );
  const buffer = Buffer.from(encodeWav([wave, wave], rate));
  return { name, mimeType: 'audio/wav', buffer };
}

/** Reads a finished file with a parser, so a wrong header or length can't pass. */
async function probe(bytes: Buffer) {
  const input = new Input({
    source: new BlobSource(new Blob([new Uint8Array(bytes)])),
    formats: ALL_FORMATS,
  });
  const video = await input.getPrimaryVideoTrack();
  const audio = await input.getPrimaryAudioTrack();
  return {
    format: (await input.getFormat()).name,
    duration: await input.computeDuration(),
    video: video && { codec: await video.getCodec(), height: await video.getDisplayHeight() },
    audio: audio && { codec: await audio.getCodec(), channels: await audio.getNumberOfChannels() },
  };
}

test('converts WAV to MP3 in every browser, without sending it anywhere', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  const requests: string[] = [];
  page.on('request', (request) => requests.push(`${request.method()} ${request.url()}`));
  await choose(page, '/audio/convert', toneFile('tone.wav', 3));
  await start(page, READY);
  const file = await download(page, 'Download tone.mp3');
  const info = await probe(file.bytes);
  expect(info).toMatchObject({ audio: { codec: 'mp3', channels: 2 }, video: null });
  expect(info.duration).toBeGreaterThan(2.9);
  expect(info.duration).toBeLessThan(3.2);
  // 192 kbps for 3 seconds is 72 KB.
  expect(file.bytes.length).toBeGreaterThan(60_000);
  expect(file.bytes.length).toBeLessThan(85_000);
  const local = /^(GET|HEAD) (blob:)?http:\/\/127\.0\.0\.1:/;
  expect(requests.filter((request) => !local.test(request))).toEqual([]);
  expect(errors).toEqual([]);
});

for (const [label, extension, codec] of [
  ['M4A (AAC)', 'm4a', 'aac'],
  ['FLAC (no quality loss)', 'flac', 'flac'],
] as const) {
  test(`converts to ${extension} in every browser`, async ({ page }) => {
    await choose(page, '/audio/convert', toneFile('tone.wav', 2));
    await page.getByLabel('Save as').selectOption(label);
    await start(page, READY);
    const { bytes } = await download(page, `Download tone.${extension}`);
    expect((await probe(bytes)).audio?.codec).toBe(codec);
  });
}

test('reports a bad file in a batch and finishes the rest', async ({ page }) => {
  await choose(page, '/audio/convert', [
    toneFile('good.wav', 1),
    { name: 'bad.mp3', mimeType: 'audio/mpeg', buffer: Buffer.from('this is not music') },
    { name: 'empty.wav', mimeType: 'audio/wav', buffer: Buffer.alloc(0) },
  ]);
  await start(page, '1 of 3 files are ready');
  await expect(page.getByText('can’t open that type of file')).toBeVisible();
  await expect(page.getByText('This file is empty')).toBeVisible();
});

test('trims audio by dragging the waveform', async ({ page }) => {
  await choose(page, '/audio/trim', toneFile('song.wav', 10));
  await expect(page.getByText('Selected: 0:00.0 to 0:10.0')).toBeVisible();
  const timeline = page.getByTestId('timeline');
  await timeline.scrollIntoViewIfNeeded();
  const box = (await timeline.boundingBox())!;
  for (const [handle, from, to] of [
    ['trim-start', 0, 0.2],
    ['trim-end', 1, 0.7],
  ] as const) {
    await expect(page.getByTestId(handle)).toBeVisible();
    await page.mouse.move(box.x + box.width * from, box.y + 40);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * to, box.y + 40, { steps: 6 });
    await page.mouse.up();
  }
  await expect(page.getByLabel('Start time (seconds)')).toHaveValue('2');
  await expect(page.getByLabel('End time (seconds)')).toHaveValue('7');
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);

  await page.getByLabel('Fade out').fill('1');
  await page.getByLabel('Save as').selectOption('iPhone ringtone (M4R)');
  await start(page, READY);
  const { bytes } = await download(page, 'Download song-trimmed.m4r');
  const info = await probe(bytes);
  expect(info.audio?.codec).toBe('aac');
  expect(info.duration).toBeGreaterThan(4.9);
  expect(info.duration).toBeLessThan(5.2);
});

test('cuts a video quickly by copying it, and says what stays in the file', async ({ page }) => {
  await choose(page, '/video/trim', CLIP);
  await page.getByLabel('Start time (seconds)').fill('3');
  await page.getByLabel('End time (seconds)').fill('5');
  await start(page, READY);
  await expect(
    page.getByText('The file still contains 1.0 seconds from before your start'),
  ).toBeVisible();
  const info = await probe((await download(page, 'Download clip-trimmed.mp4')).bytes);
  expect(info).toMatchObject({ video: { codec: 'avc', height: 360 }, audio: { codec: 'aac' } });
});

test('nothing moves under the pointer once the settings appear', async ({ page }) => {
  // Opens the video late, as a slow phone would.
  await page.addInitScript(() => {
    const own = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'src')!;
    Object.defineProperty(HTMLMediaElement.prototype, 'src', {
      ...own,
      set(value: string) {
        setTimeout(() => own.set!.call(this, value), 700);
      },
    });
  });
  await choose(page, '/video/trim', CLIP);
  const button = page.getByRole('button', { name: 'Start', exact: true });
  await expect(page.getByText('Opening video…')).toBeVisible();
  await expect(button).toBeHidden();
  await expect(button).toBeVisible();
  const place = () => button.evaluate((element) => element.getBoundingClientRect().top + scrollY);
  const first = await place();
  await page.waitForTimeout(600);
  expect(await place()).toBe(first);
});

test('explains wrong times beside the field', async ({ page }) => {
  await choose(page, '/video/trim', CLIP);
  await page.getByLabel('Start time (seconds)').fill('5');
  await page.getByLabel('End time (seconds)').fill('2');
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page.getByText('The end must be after the start.')).toBeVisible();
});

test.describe('with browser codecs', () => {
  needsCodecs();

  test('cuts a video exactly', async ({ page }) => {
    await choose(page, '/video/trim', CLIP);
    await page.getByLabel('Start time (seconds)').fill('3');
    await page.getByLabel('End time (seconds)').fill('5');
    await page.getByLabel('Cut').selectOption('Exact: slower');
    await start(page, READY);
    const info = await probe((await download(page, 'Download clip-trimmed.mp4')).bytes);
    expect(info.duration).toBeGreaterThan(1.9);
    expect(info.duration).toBeLessThan(2.15);
    expect(info).toMatchObject({ video: { codec: 'avc' }, audio: { codec: 'aac' } });
  });

  test('takes the sound out of a video', async ({ page }) => {
    await choose(page, '/video/to-mp3', CLIP);
    await start(page, READY);
    const info = await probe((await download(page, 'Download clip.mp3')).bytes);
    expect(info).toMatchObject({ video: null, audio: { codec: 'mp3' } });
    expect(info.duration).toBeGreaterThan(5.9);
  });

  test('says when a video has no sound', async ({ page }) => {
    await choose(page, '/video/to-mp3', 'tests/fixtures/silent.webm');
    await start(page, 'This file couldn’t be processed');
    await expect(page.getByText('This file has no sound in it.')).toBeVisible();
  });

  test('compresses a video under a target size and keeps its sound', async ({ page }) => {
    await choose(page, '/video/compress', CLIP);
    await page.getByLabel('Maximum size').fill('0.3');
    await start(page, READY);
    await expect(page.getByText('Yes, under 0.3 MB')).toBeVisible();
    const { bytes } = await download(page, 'Download clip-compressed.mp4');
    expect(bytes.length).toBeLessThanOrEqual(300_000);
    expect(bytes.length).toBeGreaterThan(120_000);
    const info = await probe(bytes);
    expect(info).toMatchObject({ video: { codec: 'avc' }, audio: { codec: 'aac' } });
    expect(info.duration).toBeGreaterThan(5.9);
  });

  test('converts a video to WEBM', async ({ page }) => {
    // Firefox makes VP9 video in software, at about half the speed it plays.
    test.setTimeout(100_000);
    await choose(page, '/video/convert', CLIP);
    await page.getByLabel('Save as').selectOption('WEBM (for websites)');
    await start(page, READY, 75_000);
    const { bytes } = await download(page, 'Download clip.webm');
    expect(await probe(bytes)).toMatchObject({
      format: 'WebM',
      video: { codec: 'vp9', height: 360 },
      audio: { codec: 'opus' },
    });
  });

  test('resizes a video', async ({ page }) => {
    await choose(page, '/video/resize', CLIP);
    await page.getByLabel('New resolution').selectOption('Custom');
    await page.getByLabel('Shorter side').fill('180');
    await start(page, READY);
    const info = await probe((await download(page, 'Download clip-180p.mp4')).bytes);
    expect(info).toMatchObject({ video: { codec: 'avc', height: 180 }, audio: { codec: 'aac' } });
    expect(info.duration).toBeGreaterThan(5.9);
  });

  for (const [speed, seconds] of [
    ['2', 3],
    ['0.5', 12],
  ] as const) {
    test(`plays a video at ${speed}x with its sound`, async ({ page }) => {
      await choose(page, '/video/speed', CLIP);
      await page.getByLabel('Speed').selectOption(speed);
      await start(page, READY);
      const { bytes } = await download(page, `Download clip-${speed}x.mp4`);
      const info = await probe(bytes);
      expect(info).toMatchObject({ video: { codec: 'avc' }, audio: { codec: 'aac' } });
      expect(Math.abs(info.duration - seconds)).toBeLessThan(0.2);
      const input = new Input({
        source: new BlobSource(new Blob([new Uint8Array(bytes)])),
        formats: ALL_FORMATS,
      });
      for (const track of await input.getTracks()) {
        expect(Math.abs((await track.computeDuration()) - seconds)).toBeLessThan(0.2);
      }
    });
  }

  test('makes a looping GIF that plays at the right speed', async ({ page }) => {
    await choose(page, '/video/to-gif', CLIP);
    await page.getByLabel('Start time (seconds)').fill('1');
    await page.getByLabel('End time (seconds)').fill('3');
    await page.getByLabel('Width').selectOption('320 px');
    await page.getByLabel('Frames a second').selectOption('15');
    await start(page, READY);
    const { bytes } = await download(page, 'Download clip.gif');
    expect(bytes.subarray(0, 6).toString()).toBe('GIF89a');
    const frames = await page.evaluate(
      async (data) => {
        if (!('ImageDecoder' in window)) return null;
        const decoder = new ImageDecoder({ type: 'image/gif', data: Uint8Array.from(data) });
        await decoder.tracks.ready;
        await decoder.completed;
        const track = decoder.tracks.selectedTrack!;
        let length = 0;
        let width = 0;
        for (let i = 0; i < track.frameCount; i++) {
          const { image } = await decoder.decode({ frameIndex: i });
          length += image.duration!;
          width = image.displayWidth;
          image.close();
        }
        return { count: track.frameCount, length, width, loops: track.repetitionCount };
      },
      [...bytes],
    );
    if (frames) {
      expect(frames).toEqual({ count: 30, length: 2_000_000, width: 320, loops: Infinity });
    }
  });

  test('converts to OGG', async ({ page }) => {
    await choose(page, '/audio/convert', toneFile('tone.wav', 2));
    await page.getByLabel('Save as').selectOption('OGG (Opus)');
    await start(page, READY);
    const { bytes } = await download(page, 'Download tone.ogg');
    expect((await probe(bytes)).audio?.codec).toBe('opus');
  });

  test('can be cancelled and started again', async ({ page }) => {
    await choose(page, '/audio/convert', toneFile('long.wav', 120));
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();
    await page.getByLabel('Quality').selectOption('96 kbps');
    await start(page, READY);
  });

  test('still reads sound when workers have no audio decoder, as in older Safari', async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== 'chromium', 'Only Chromium lets a test change worker scripts');
    await page.route('**/_next/static/**/*.js', async (route) => {
      const response = await route.fetch();
      const patch = "if(typeof window==='undefined'){self.AudioDecoder=undefined}\n";
      await route.fulfill({ response, body: patch + (await response.text()) });
    });
    await choose(page, '/video/to-mp3', CLIP);
    await start(page, READY);
    const info = await probe((await download(page, 'Download clip.mp3')).bytes);
    expect(info.duration).toBeGreaterThan(5.9);
  });
});

for (const [label, extension] of [
  ['MP3', 'mp3'],
  ['FLAC (no quality loss)', 'flac'],
] as const) {
  test(`doesn’t trust a browser’s own ${extension} encoder`, async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Only Chromium lets a test change worker scripts');
    // Some Linux browsers say they can do this, then cut the end off or never finish.
    await page.route('**/_next/static/**/*.js', async (route) => {
      const response = await route.fetch();
      const patch = `if(typeof window==='undefined'&&self.AudioEncoder){
        self.AudioEncoder.isConfigSupported=async(config)=>({supported:true,config})}\n`;
      await route.fulfill({ response, body: patch + (await response.text()) });
    });
    await choose(page, '/audio/convert', toneFile('tone.wav', 2));
    await page.getByLabel('Save as').selectOption(label);
    await start(page, READY);
    const { bytes } = await download(page, `Download tone.${extension}`);
    expect((await probe(bytes)).duration).toBeGreaterThan(1.99);
  });
}

test('moves an MP4 across without re-encoding, in every browser', async ({ page }) => {
  await choose(page, '/video/convert', CLIP);
  await start(page, READY);
  await expect(page.getByText('copied across without re-encoding')).toBeVisible();
  const info = await probe((await download(page, 'Download clip.mp4')).bytes);
  expect(info).toMatchObject({ video: { codec: 'avc' }, audio: { codec: 'aac' } });
});

test('compresses audio under a size limit in every browser', async ({ page }) => {
  await choose(page, '/audio/compress', toneFile('song.wav', 20));
  await page.getByLabel('Maximum size').fill('0.25');
  await start(page, READY);
  await expect(page.getByText('Yes, under 0.25 MB')).toBeVisible();
  const { bytes } = await download(page, 'Download song-compressed.mp3');
  expect(bytes.length).toBeLessThanOrEqual(250_000);
  expect(bytes.length).toBeGreaterThan(200_000);
  expect((await probe(bytes)).audio?.codec).toBe('mp3');
});

test('changes audio speed in every browser', async ({ page }) => {
  await choose(page, '/audio/speed', toneFile('talk.wav', 6));
  await page.getByLabel('Speed').selectOption('1.5');
  await start(page, READY);
  const { bytes } = await download(page, 'Download talk-1.5x.mp3');
  expect(Math.abs((await probe(bytes)).duration - 4)).toBeLessThan(0.15);
});

test('removes background noise in every browser', async ({ page }) => {
  const rate = 44_100;
  const hiss = Float32Array.from({ length: rate * 4 }, () => (Math.random() - 0.5) * 0.2);
  const buffer = Buffer.from(encodeWav([hiss], rate));
  await choose(page, '/audio/remove-noise', { name: 'hiss.wav', mimeType: 'audio/wav', buffer });
  await page.getByLabel('Save as').selectOption('WAV (no quality loss, large)');
  await start(page, READY);
  const { bytes } = await download(page, 'Download hiss-clean.wav');
  const power = (file: Buffer) => {
    const samples = new Int16Array(new Uint8Array(file.subarray(-200_000)).buffer);
    return Math.sqrt(samples.reduce((total, value) => total + value * value, 0) / samples.length);
  };
  expect(power(bytes)).toBeLessThan(power(buffer) / 10);
  expect(Math.abs((await probe(bytes)).duration - 4)).toBeLessThan(0.03);
});

test('makes a quiet recording louder in every browser', async ({ page }) => {
  await choose(page, '/audio/enhance-voice', toneFile('quiet.wav', 3, 44_100, 0.02));
  await page.getByLabel('Noise removal').selectOption('Off');
  await page.getByLabel('Save as').selectOption('WAV (no quality loss, large)');
  await start(page, READY);
  await expect(page.getByText(/The voice is now 1\d dB louder\./)).toBeVisible();
  const { bytes } = await download(page, 'Download quiet-enhanced.wav');
  expect(Math.abs((await probe(bytes)).duration - 3)).toBeLessThan(0.03);
});

test('leaves a video alone when it already fits', async ({ page }) => {
  await choose(page, '/video/compress-to-10mb', CLIP);
  await expect(page.getByLabel('Maximum size')).toHaveValue('10');
  await start(page, READY);
  await expect(page.getByText('already fits, so it’s unchanged')).toBeVisible();
});

test('says so when the browser has no codecs', async ({ page }) => {
  await choose(page, '/video/to-mp3', CLIP);
  test.skip(await page.evaluate(() => 'AudioDecoder' in window), 'This browser has codecs');
  await start(page, 'This file couldn’t be processed');
  await expect(page.getByText('can’t read the format used inside this file')).toBeVisible();
});
