/**
 * Libraries and data served as separate files. scripts/copy-vendor.mjs copies them from
 * node_modules, and a unit test checks that the versions match. Versions are in the paths so the
 * files can be cached forever.
 */
export const LIBHEIF_VERSION = '1.23.7';
export const LIBHEIF_URL = `/vendor/libheif-${LIBHEIF_VERSION}/libheif-bundle.js`;

/** Character maps, fonts and decoders that PDF.js fetches only when a PDF needs them. */
export const PDFJS_VERSION = '6.5.438';
export const PDFJS_URL = `/vendor/pdfjs-${PDFJS_VERSION}/`;

/** MP3, AAC and FLAC encoders for browsers that have none. */
export const ENCODERS_VERSION = '1.66.8';
export const ENCODERS_URL = `/vendor/encoders-${ENCODERS_VERSION}/`;

/** Runs AI models. The GPU build is for browsers with WebGPU and JSPI. */
export const ORT_VERSION = '1.31.1';
export const ORT_URL = `/vendor/onnxruntime-${ORT_VERSION}/`;

/** Raise this when a file in the models folder changes. */
export const MODELS_VERSION = 1;
const MODELS_URL = `/vendor/models-${MODELS_VERSION}/`;

/** Large files that are kept in the browser after the first download. Sizes are exact. */
export const ENGINE_FILES = {
  cpu: { url: `${ORT_URL}ort-cpu.wasm`, bytes: 14_848_852 },
  gpu: { url: `${ORT_URL}ort-gpu.wasm`, bytes: 17_920_659 },
  people: { url: `${MODELS_URL}people.onnx`, bytes: 12_984_781 },
  objects: { url: `${MODELS_URL}objects.onnx`, bytes: 4_574_861 },
  enlarge: { url: `${MODELS_URL}enlarge.onnx`, bytes: 4_866_396 },
  faces: { url: `${MODELS_URL}faces.onnx`, bytes: 232_589 },
} as const;
export type EngineFile = keyof typeof ENGINE_FILES;
