// Next.js 16.5 names prefetch files by replacing "/" with ".", which misses "\" on Windows. It then
// writes __next.a/b.txt where the browser asks for __next.a.b.txt. This moves them to the right
// name. Linux builds are already correct, so there it finds nothing to do.
import { readdirSync, renameSync, rmSync } from 'node:fs';
import { basename, dirname, join, relative, sep } from 'node:path';

const root = join(import.meta.dirname, '..', 'out');
const segmentDirs = readdirSync(root, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isDirectory() && entry.name.startsWith('__next.'))
  .map((entry) => join(entry.parentPath, entry.name));

for (const dir of segmentDirs) {
  for (const entry of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const file = join(entry.parentPath, entry.name);
    const flatName = [basename(dir), ...relative(dir, file).split(sep)].join('.');
    renameSync(file, join(dirname(dir), flatName));
  }
  rmSync(dir, { recursive: true });
}
if (segmentDirs.length > 0) console.log(`Renamed prefetch files in ${segmentDirs.length} folders.`);
