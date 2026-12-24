// Copies libraries that must stay separate files (see src/config/vendor.ts) into public/vendor.
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const modules = join(root, 'node_modules');
const vendor = join(root, 'public/vendor');
const versionOf = (name) =>
  JSON.parse(readFileSync(join(modules, name, 'package.json'), 'utf8')).version;

rmSync(vendor, { recursive: true, force: true });

// Renamed to .js because not every host serves .mjs with a type that browsers accept.
const libheif = join(vendor, `libheif-${versionOf('libheif-js')}`);
mkdirSync(libheif, { recursive: true });
cpSync(
  join(modules, 'libheif-js/libheif-wasm/libheif-bundle.mjs'),
  join(libheif, 'libheif-bundle.js'),
);
cpSync(join(modules, 'libheif-js/libheif-wasm/LICENSE'), join(libheif, 'LICENSE'));

const pdfjsSource = join(modules, 'pdfjs-dist');
const pdfjs = join(vendor, `pdfjs-${versionOf('pdfjs-dist')}`);
for (const folder of ['cmaps', 'iccs']) {
  cpSync(join(pdfjsSource, folder), join(pdfjs, folder), { recursive: true });
}
// QuickJS runs scripts inside PDFs, which we never do.
mkdirSync(join(pdfjs, 'wasm'), { recursive: true });
for (const file of readdirSync(join(pdfjsSource, 'wasm')).filter((f) => !/quickjs/i.test(f))) {
  cpSync(join(pdfjsSource, 'wasm', file), join(pdfjs, 'wasm', file));
}

// PDF.js ships Liberation Sans under GPL 2, which this project doesn't allow. Arimo has the same
// letter widths and an open licence, so it is served under the file names PDF.js asks for.
mkdirSync(join(pdfjs, 'fonts'), { recursive: true });
for (const file of readdirSync(join(pdfjsSource, 'standard_fonts'))) {
  if (/foxit/i.test(file))
    cpSync(join(pdfjsSource, 'standard_fonts', file), join(pdfjs, 'fonts', file));
}
const arimo = join(modules, '@expo-google-fonts/arimo');
for (const [from, to] of [
  ['400Regular', 'Regular'],
  ['400Regular_Italic', 'Italic'],
  ['700Bold', 'Bold'],
  ['700Bold_Italic', 'BoldItalic'],
]) {
  cpSync(join(arimo, from, `Arimo_${from}.ttf`), join(pdfjs, 'fonts', `LiberationSans-${to}.ttf`));
}
cpSync(join(arimo, 'LICENSE_FONT'), join(pdfjs, 'fonts/LICENSE_ARIMO'));

// MP3 (LAME) and AAC (from FFmpeg) are LGPL, so they stay unmodified, separate files.
const encoders = join(vendor, `encoders-${versionOf('@mediabunny/mp3-encoder')}`);
mkdirSync(encoders, { recursive: true });
for (const codec of ['mp3', 'aac', 'flac']) {
  const source = join(modules, `@mediabunny/${codec}-encoder`);
  const file = `mediabunny-${codec}-encoder.min.js`;
  cpSync(join(source, 'dist/bundles', file), join(encoders, file));
  cpSync(join(source, 'LICENSE'), join(encoders, `licenses/${codec}/LICENSE`));
  cpSync(join(source, 'licenses'), join(encoders, `licenses/${codec}`), { recursive: true });
}

// Bundling ONNX Runtime would copy all four of its builds into the site, and two of them are larger
// than Cloudflare Pages allows. Only these two are served.
const ortSource = join(modules, 'onnxruntime-web');
const ort = join(vendor, `onnxruntime-${versionOf('onnxruntime-web')}`);
mkdirSync(ort, { recursive: true });
for (const [from, to] of [
  ['ort.wasm.bundle.min.mjs', 'ort-cpu.js'],
  ['ort-wasm-simd-threaded.wasm', 'ort-cpu.wasm'],
  ['ort.jspi.bundle.min.mjs', 'ort-gpu.js'],
  ['ort-wasm-simd-threaded.jspi.wasm', 'ort-gpu.wasm'],
]) {
  cpSync(join(ortSource, 'dist', from), join(ort, to));
}
cpSync(join(root, 'models/LICENSE-onnxruntime.txt'), join(ort, 'LICENSE'));

const modelsVersion = /MODELS_VERSION = (\d+)/.exec(
  readFileSync(join(root, 'src/config/vendor.ts'), 'utf8'),
)[1];
cpSync(join(root, 'models'), join(vendor, `models-${modelsVersion}`), { recursive: true });
