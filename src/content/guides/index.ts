import type { ComponentType } from 'react';
import type { Faq } from '@/content/tools';

export type GuideMeta = {
  /** Without the brand suffix. */
  title: string;
  h1: string;
  description: string;
  /** Tool ids, the most useful first. Their pages link back here. */
  tools: string[];
  reviewed: boolean;
};
export type Guide = { slug: string; meta: GuideMeta; faqs: Faq[]; default: ComponentType };

const guideFiles: Record<string, () => Promise<unknown>> = {
  'reduce-photo-size-to-20kb': () => import('./reduce-photo-size-to-20kb.mdx'),
  'resize-signature-for-online-forms': () => import('./resize-signature-for-online-forms.mdx'),
  'make-pdf-under-200kb': () => import('./make-pdf-under-200kb.mdx'),
  'compress-video-for-whatsapp': () => import('./compress-video-for-whatsapp.mdx'),
  'heic-to-jpg-on-windows': () => import('./heic-to-jpg-on-windows.mdx'),
};

export const GUIDES_PATH = '/guides';
export const guidePath = (slug: string) => `${GUIDES_PATH}/${slug}`;
export const guideSlugs = Object.keys(guideFiles);

export async function loadGuide(slug: string): Promise<Guide | undefined> {
  const file = (await guideFiles[slug]?.()) as Omit<Guide, 'slug'> | undefined;
  return file && { slug, meta: file.meta, faqs: file.faqs, default: file.default };
}

export async function allGuides(): Promise<Guide[]> {
  return (await Promise.all(guideSlugs.map(loadGuide))).filter((guide) => guide !== undefined);
}
