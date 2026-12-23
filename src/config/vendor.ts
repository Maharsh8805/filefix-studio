/**
 * Libraries served as separate files. scripts/copy-vendor.mjs copies them from node_modules, and a
 * unit test checks that the version matches. The version is in the path so it can be cached forever.
 */
export const LIBHEIF_VERSION = '1.23.7';
export const LIBHEIF_URL = `/vendor/libheif-${LIBHEIF_VERSION}/libheif-bundle.js`;
