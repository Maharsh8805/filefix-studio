// Serves out/ the way Cloudflare Pages does: clean URLs, 404.html, compression and public/_headers.
// Testing through it means a header mistake (such as a bad CSP) fails locally, not after deploy.
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { gzipSync } from 'node:zlib';

const root = join(import.meta.dirname, '..', process.argv[3] ?? 'out');
const port = Number(process.argv[2] ?? 3000);
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8',
  '.wasm': 'application/wasm',
};

function parseHeaders(text) {
  const rules = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim() || line.startsWith('#')) continue;
    if (/^\s/.test(line)) {
      const colon = line.indexOf(':');
      rules.at(-1).headers.push([line.slice(0, colon).trim(), line.slice(colon + 1).trim()]);
    } else {
      rules.push({ pattern: line.trim(), headers: [] });
    }
  }
  // Rules for a full https:// host only apply on Cloudflare.
  return rules.filter((rule) => rule.pattern.startsWith('/'));
}

const matches = (pattern, path) =>
  pattern.endsWith('*') ? path.startsWith(pattern.slice(0, -1)) : path === pattern;

const rules = parseHeaders(await readFile(join(root, '_headers'), 'utf8'));

async function find(path) {
  const base = normalize(join(root, path));
  if (base !== root && !base.startsWith(root + sep) && base !== root + sep) return null;
  for (const file of [base, `${base}.html`, join(base, 'index.html')]) {
    try {
      return { file, body: await readFile(file) };
    } catch {
      // Try the next candidate.
    }
  }
  return null;
}

createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (path.length > 1 && path.endsWith('/')) {
      res.writeHead(308, { Location: path.replace(/\/+$/, '').replace(/^\/*/, '/') }).end();
      return;
    }
    const hit = await find(path);
    const { file, body } = hit ?? (await find('/404'));
    for (const rule of rules.filter((r) => matches(r.pattern, path))) {
      for (const [name, value] of rule.headers) res.setHeader(name, value);
    }
    const type = TYPES[extname(file)] ?? 'application/octet-stream';
    res.setHeader('Content-Type', type);
    const compress = /text|json|xml|wasm/.test(type) && /gzip/.test(req.headers['accept-encoding']);
    if (compress) res.setHeader('Content-Encoding', 'gzip');
    res.writeHead(hit ? 200 : 404).end(compress ? gzipSync(body) : body);
  } catch {
    res.writeHead(400).end('Bad request');
  }
}).listen(port, '127.0.0.1', () =>
  console.log(`Serving ${process.argv[3] ?? 'out'}/ at http://127.0.0.1:${port}`),
);
