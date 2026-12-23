import type { ToolResult } from '@/tools/runtime/types';
import { uniqueNames } from './format';

export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  // Safari needs the URL to outlive the click.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export async function downloadZip(results: ToolResult[], fileName: string) {
  const { zip } = await import('fflate');
  const names = uniqueNames(results.map((result) => result.fileName));
  const entries = await Promise.all(
    results.map(
      async ({ blob }, i) => [names[i]!, new Uint8Array(await blob.arrayBuffer())] as const,
    ),
  );
  // Level 0: these files are already compressed.
  const data = await new Promise<Uint8Array<ArrayBuffer>>((resolve, reject) =>
    zip(Object.fromEntries(entries), { level: 0 }, (error, output) =>
      error ? reject(error) : resolve(output as Uint8Array<ArrayBuffer>),
    ),
  );
  downloadBlob(new Blob([data], { type: 'application/zip' }), fileName);
}
