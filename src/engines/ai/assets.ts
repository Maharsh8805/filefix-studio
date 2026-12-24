import { ENGINE_FILES, type EngineFile } from '@/config/vendor';
import { ToolError } from '../shared/errors';
import type { ReportStage } from '../shared/worker-client';

const CACHE = 'filefix-engines';

/** Private windows and some settings block the cache. Then the file is simply downloaded again. */
async function openCache(): Promise<Cache | null> {
  try {
    return await caches.open(CACHE);
  } catch {
    return null;
  }
}

/** Removes files left by earlier versions of the site. */
async function removeOld(cache: Cache) {
  const current = new Set<string>(Object.values(ENGINE_FILES).map(({ url }) => url));
  for (const request of await cache.keys()) {
    if (!current.has(new URL(request.url).pathname)) await cache.delete(request);
  }
}

const megabytes = (bytes: number) => Math.max(1, Math.round(bytes / 1e6));

/**
 * Loads the files a job needs, from the cache if they were used before. The first time, it says how
 * large the download is and how far it has got.
 */
export async function loadFiles(names: EngineFile[], report: ReportStage): Promise<Uint8Array[]> {
  const cache = await openCache();
  const files = names.map((name) => ENGINE_FILES[name]);
  const saved = await Promise.all(
    files.map(async ({ url, bytes }) => {
      const data = await cache
        ?.match(url)
        .then((response) => response?.arrayBuffer())
        .catch(() => undefined);
      return data?.byteLength === bytes ? new Uint8Array(data) : null;
    }),
  );
  const missing = files.filter((_, i) => !saved[i]);
  const total = missing.reduce((sum, { bytes }) => sum + bytes, 0);
  const stage = `Downloading engine (≈${megabytes(total)} MB, first time only)`;
  let received = 0;

  const download = async ({ url, bytes }: (typeof files)[number]) => {
    const response = await fetch(new URL(url, self.location.origin));
    if (!response.ok || !response.body) throw new Error('missing');
    const data = new Uint8Array(bytes);
    const reader = response.body.getReader();
    let at = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      data.set(value, at);
      at += value.length;
      received += value.length;
      report(received / total, stage);
    }
    if (at !== bytes) throw new Error('incomplete');
    await cache?.put(url, new Response(data)).catch(() => {});
    return data;
  };

  try {
    const loaded = await Promise.all(files.map((file, i) => saved[i] ?? download(file)));
    if (cache && missing.length > 0) await removeOld(cache).catch(() => {});
    return loaded;
  } catch {
    throw new ToolError('download-failed');
  }
}
