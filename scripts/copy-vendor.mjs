// Copies libraries that must stay separate files (see src/config/vendor.ts) into public/vendor.
import { cpSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const source = join(root, 'node_modules/libheif-js');
const { version } = JSON.parse(readFileSync(join(source, 'package.json'), 'utf8'));
const vendor = join(root, 'public/vendor');
const target = join(vendor, `libheif-${version}`);

rmSync(vendor, { recursive: true, force: true });
mkdirSync(target, { recursive: true });
// Renamed to .js because not every host serves .mjs with a type that browsers accept.
cpSync(join(source, 'libheif-wasm/libheif-bundle.mjs'), join(target, 'libheif-bundle.js'));
cpSync(join(source, 'libheif-wasm/LICENSE'), join(target, 'LICENSE'));
