import type { ComponentType } from 'react';

export type Faq = { question: string; answer: string };

/** Shape of each MDX module: the body plus `export const meta` and `export const faqs`. */
export type ToolContent = {
  default: ComponentType;
  meta: { reviewed: boolean };
  faqs: Faq[];
};

const load = (module: Promise<unknown>) => module as Promise<ToolContent>;

/** Tool id (or `toolId/variantSlug`) to copy. A tool cannot go live without an entry here. */
export const toolContent: Record<string, () => Promise<ToolContent>> = {
  'image-compress': () => load(import('./image-compress.mdx')),
  'image-compress/compress-to-20kb': () => load(import('./image-compress-20kb.mdx')),
  'image-compress/compress-to-50kb': () => load(import('./image-compress-50kb.mdx')),
  'image-compress/compress-to-100kb': () => load(import('./image-compress-100kb.mdx')),
  'image-compress/compress-to-200kb': () => load(import('./image-compress-200kb.mdx')),
  'image-resize': () => load(import('./image-resize.mdx')),
  'image-crop': () => load(import('./image-crop.mdx')),
  'image-convert': () => load(import('./image-convert.mdx')),
  'image-convert/heic-to-jpg': () => load(import('./image-convert-heic.mdx')),
  'image-join': () => load(import('./image-join.mdx')),
  'image-join/join-photo-and-signature': () => load(import('./image-join-photo-signature.mdx')),
  'image-bulk-convert': () => load(import('./image-bulk-convert.mdx')),
  'pdf-compress': () => load(import('./pdf-compress.mdx')),
  'pdf-compress/compress-to-100kb': () => load(import('./pdf-compress-100kb.mdx')),
  'pdf-compress/compress-to-200kb': () => load(import('./pdf-compress-200kb.mdx')),
  'pdf-compress/compress-to-500kb': () => load(import('./pdf-compress-500kb.mdx')),
  'pdf-compress/compress-to-1mb': () => load(import('./pdf-compress-1mb.mdx')),
  'pdf-merge': () => load(import('./pdf-merge.mdx')),
  'pdf-split': () => load(import('./pdf-split.mdx')),
  'pdf-rotate': () => load(import('./pdf-rotate.mdx')),
  'pdf-organise': () => load(import('./pdf-organise.mdx')),
  'pdf-number': () => load(import('./pdf-number.mdx')),
  'pdf-watermark': () => load(import('./pdf-watermark.mdx')),
  'pdf-lock': () => load(import('./pdf-lock.mdx')),
  'pdf-unlock': () => load(import('./pdf-unlock.mdx')),
  'pdf-to-text': () => load(import('./pdf-to-text.mdx')),
  'pdf-to-jpg': () => load(import('./pdf-to-jpg.mdx')),
  'jpg-to-pdf': () => load(import('./jpg-to-pdf.mdx')),
  'formready-name-date': () => load(import('./formready-name-date.mdx')),
  'formready-photo-size': () => load(import('./formready-photo-size.mdx')),
  'formready-signature': () => load(import('./formready-signature.mdx')),
  'formready-exact-kb': () => load(import('./formready-exact-kb.mdx')),
  'formready-pdf-size': () => load(import('./formready-pdf-size.mdx')),
  'formready-images-to-pdf': () => load(import('./formready-images-to-pdf.mdx')),
  'formready-checker': () => load(import('./formready-checker.mdx')),
  'video-to-mp3': () => load(import('./video-to-mp3.mdx')),
  'video-compress': () => load(import('./video-compress.mdx')),
  'video-compress/compress-to-10mb': () => load(import('./video-compress-10mb.mdx')),
  'video-compress/compress-to-25mb': () => load(import('./video-compress-25mb.mdx')),
  'video-compress/compress-to-50mb': () => load(import('./video-compress-50mb.mdx')),
  'video-compress/compress-to-100mb': () => load(import('./video-compress-100mb.mdx')),
  'video-trim': () => load(import('./video-trim.mdx')),
  'audio-trim': () => load(import('./audio-trim.mdx')),
  'audio-convert': () => load(import('./audio-convert.mdx')),
  'video-convert': () => load(import('./video-convert.mdx')),
  'video-resize': () => load(import('./video-resize.mdx')),
  'video-speed': () => load(import('./video-speed.mdx')),
  'video-to-gif': () => load(import('./video-to-gif.mdx')),
  'audio-compress': () => load(import('./audio-compress.mdx')),
  'audio-speed': () => load(import('./audio-speed.mdx')),
  'audio-enhance': () => load(import('./audio-enhance.mdx')),
  'audio-denoise': () => load(import('./audio-denoise.mdx')),
  'image-enlarge': () => load(import('./image-enlarge.mdx')),
  'image-background': () => load(import('./image-background.mdx')),
  'formready-background': () => load(import('./formready-background.mdx')),
  'formready-passport': () => load(import('./formready-passport.mdx')),
  'formready-scan': () => load(import('./formready-scan.mdx')),
};
