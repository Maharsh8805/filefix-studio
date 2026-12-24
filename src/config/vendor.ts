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
