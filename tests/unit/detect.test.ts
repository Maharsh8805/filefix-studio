// @vitest-environment node
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { detectGroup } from '@/engines/shared/detect';

const bytes = (...parts: (string | number[])[]) =>
  Buffer.concat(
    parts.map((part) => (typeof part === 'string' ? Buffer.from(part) : Buffer.from(part))),
  );
const box = (type: string, brand = '') => bytes([0, 0, 0, 16], type, brand, [0, 0, 0, 0]);
const pad = Buffer.alloc(80);

it.each([
  ['photo.txt', bytes([0xff, 0xd8, 0xff, 0xe0]), 'image'],
  ['photo.heic', box('ftyp', 'heic'), 'image'],
  ['form.pdf', bytes('%PDF-1.7'), 'pdf'],
  ['late.pdf', bytes('some junk first %PDF-1.4'), 'pdf'],
  ['clip.mp4', readFileSync('tests/fixtures/clip.mp4'), 'video'],
  ['clip.webm', readFileSync('tests/fixtures/silent.webm'), 'video'],
  ['old.mov', box('moov'), 'video'],
  ['song.m4a', box('ftyp', 'M4A '), 'audio'],
  ['recording.m4a', box('ftyp', 'isom'), 'audio'],
  ['song.mp3', bytes('ID3'), 'audio'],
  ['raw.mp3', bytes([0xff, 0xfb]), 'audio'],
  ['song.flac', bytes('fLaC'), 'audio'],
  ['sound.wav', bytes('RIFF', [0, 0, 0, 0], 'WAVE'), 'audio'],
  ['fun.gif', bytes('GIF89a'), null],
  ['notes.mp4', bytes('just some text'), null],
  ['empty.jpg', Buffer.alloc(0), null],
])('recognises %s by its contents', async (name, start, group) => {
  const content = start.length > 0 ? Buffer.concat([start, pad]) : start;
  expect(await detectGroup(new File([content], name))).toBe(group);
});
