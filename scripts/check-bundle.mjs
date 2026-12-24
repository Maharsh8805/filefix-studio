// Fails if any page's initial JavaScript is over the 150 KB gzip budget (CLAUDE.md section 10).
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const BUDGET_KB = 150;
const root = join(import.meta.dirname, '..', process.argv[2] ?? 'out');
const sizes = new Map();

function sizeOf(src) {
  if (!sizes.has(src)) sizes.set(src, gzipSync(readFileSync(join(root, src))).length);
  return sizes.get(src);
}

if (!existsSync(root)) throw new Error('No out/ folder. Run pnpm build first.');

let failed = false;
for (const page of readdirSync(root, { recursive: true }).filter((f) => f.endsWith('.html'))) {
  const html = readFileSync(join(root, page), 'utf8');
  const scripts = [...html.matchAll(/<script\b[^>]*>/g)]
    .map(([tag]) => tag)
    .filter((tag) => !/nomodule/i.test(tag))
    .flatMap((tag) => tag.match(/src="(\/[^"?]+)/)?.[1] ?? []);
  const kb = [...new Set(scripts)].reduce((sum, src) => sum + sizeOf(src), 0) / 1024;
  const over = kb > BUDGET_KB;
  failed ||= over;
  console.log(`${over ? 'OVER' : 'ok  '} ${kb.toFixed(1).padStart(6)} KB  ${page}`);
}
process.exit(failed ? 1 : 0);
