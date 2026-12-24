import * as Mediabunny from 'mediabunny';
import { ENCODERS_URL } from '@/config/vendor';
import { ToolError } from '../shared/errors';

type Encoder = 'mp3' | 'aac' | 'flac';
type Scope = {
  Mediabunny?: typeof Mediabunny;
  module?: { exports: Record<string, () => void> };
};

const loaded = new Map<Encoder, Promise<void>>();
let queue: Promise<unknown> = Promise.resolve();

/**
 * MP3 and AAC encoders contain LGPL code, so each is served as an unmodified, replaceable file and
 * never bundled. The files are plain scripts that expect these two globals.
 */
async function loadEncoder(encoder: Encoder): Promise<void> {
  const scope = globalThis as unknown as Scope;
  scope.Mediabunny = Mediabunny;
  scope.module = { exports: {} };
  try {
    const url = new URL(
      `${ENCODERS_URL}mediabunny-${encoder}-encoder.min.js`,
      self.location.origin,
    );
    await import(/* turbopackIgnore: true */ url.href);
    Object.values(scope.module.exports).forEach((register) => register());
  } catch {
    throw new ToolError('download-failed');
  } finally {
    delete scope.module;
  }
}

type Settings = { sampleRate: number; numberOfChannels: number; bitrate?: number };

/**
 * Loads our MP3 and FLAC encoders in every browser, because the only built-in ones we have seen, in WebKit
 * on Linux, cut the end off or never finish. AAC is downloaded only if the browser can't handle these exact
 * settings itself. Checking the codec alone isn't enough: on Windows, Chrome's AAC encoder accepts only a
 * few bitrates.
 */
export async function ensureEncoder(
  codec: Mediabunny.AudioCodec,
  { bitrate, ...settings }: Settings,
): Promise<void> {
  if (codec !== 'mp3' && codec !== 'aac' && codec !== 'flac') return;
  if (!loaded.has(codec)) {
    const quality = bitrate ? new Mediabunny.Quality({ bitrate }) : undefined;
    if (codec === 'aac' && (await Mediabunny.canEncodeAudio(codec, { ...settings, quality }))) {
      return;
    }
    // One at a time, because they share a global.
    const loading = queue.then(() => loadEncoder(codec));
    queue = loading.catch(() => loaded.delete(codec));
    loaded.set(codec, loading);
  }
  return loaded.get(codec);
}
