import type { ToolRuntime } from './types';

/** Tool id to lazily loaded runtime. A tool cannot go live without an entry here. */
export const toolRuntimes: Record<string, () => Promise<ToolRuntime>> = {
  'image-compress': () => import('./image-compress').then((m) => m.runtime),
  'image-resize': () => import('./image-resize').then((m) => m.runtime),
  'image-crop': () => import('./image-crop').then((m) => m.runtime),
  'image-convert': () => import('./image-convert').then((m) => m.runtime),
  'image-bulk-convert': () => import('./image-convert').then((m) => m.runtime),
  'pdf-compress': () => import('./pdf-compress').then((m) => m.runtime),
  'pdf-merge': () => import('./pdf-merge').then((m) => m.runtime),
  'pdf-to-jpg': () => import('./pdf-to-jpg').then((m) => m.runtime),
  'pdf-split': () => import('./pdf-split').then((m) => m.runtime),
  'pdf-rotate': () => import('./pdf-arrange').then((m) => m.rotate),
  'pdf-organise': () => import('./pdf-arrange').then((m) => m.organise),
  'video-to-mp3': () => import('./video-to-mp3').then((m) => m.runtime),
  'video-compress': () => import('./video-compress').then((m) => m.runtime),
  'video-trim': () => import('./video-trim').then((m) => m.runtime),
  'audio-trim': () => import('./audio-trim').then((m) => m.runtime),
  'audio-convert': () => import('./audio-convert').then((m) => m.runtime),
  'formready-photo-size': () => import('./formready-photo-size').then((m) => m.runtime),
  'formready-signature': () => import('./formready-signature').then((m) => m.runtime),
  'formready-exact-kb': () => import('./formready-exact-kb').then((m) => m.runtime),
  'formready-pdf-size': () => import('./formready-pdf-size').then((m) => m.runtime),
  'formready-images-to-pdf': () => import('./formready-images-to-pdf').then((m) => m.runtime),
  'formready-checker': () => import('./formready-checker').then((m) => m.runtime),
  'jpg-to-pdf': () => import('./jpg-to-pdf').then((m) => m.runtime),
};
