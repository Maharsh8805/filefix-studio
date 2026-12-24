// AdSense supports only a strict CSP with a new nonce for each request, which a static site can't have,
// and says that a list of allowed domains will break. So when ads are on, this swaps in a policy
// that allows any https origin. See docs/ADS-AND-ANALYTICS.md.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' blob: https:",
  "style-src 'self' 'unsafe-inline' https:",
  "img-src 'self' blob: data: https:",
  "media-src 'self' blob: https:",
  "font-src 'self' data: https:",
  "connect-src 'self' blob: https:",
  "worker-src 'self' blob:",
  'frame-src https:',
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join('; ');

if (process.env.NEXT_PUBLIC_ADS_ENABLED === '1') {
  const file = join(import.meta.dirname, '..', 'out', '_headers');
  const before = readFileSync(file, 'utf8');
  const after = before.replace(/Content-Security-Policy: .*/, `Content-Security-Policy: ${POLICY}`);
  if (after === before) throw new Error('No Content-Security-Policy found in out/_headers');
  writeFileSync(file, after);
  console.log('Applied the Content-Security-Policy for ads.');
}
