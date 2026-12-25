import type { Metadata } from 'next';
import { IS_PREVIEW, MODES, SITE_NAME, SITE_URL, modeForPath } from '@/config/site';

export const MAX_TITLE = 60;
export const MAX_DESCRIPTION = 155;

export function absoluteUrl(path: string): string {
  return path === '/' ? `${SITE_URL}/` : `${SITE_URL}${path}`;
}

export function fullTitle(title: string, path: string): string {
  return `${title} | ${MODES[modeForPath(path)].name}`;
}

/** Each kind of file has its own picture for shared links. */
function sharePicture(path: string): string {
  const kind = path.split('/')[1] ?? '';
  return ['image', 'video', 'audio', 'pdf'].includes(kind) ? kind : modeForPath(path);
}

export type PageSeo = {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  noindex?: boolean;
  /** Use the title as given, without the brand suffix. */
  absoluteTitle?: boolean;
  /** Language code to path, for hreflang once translations exist. */
  languages?: Record<string, string>;
};

export function buildMetadata(page: PageSeo): Metadata {
  const title = page.absoluteTitle ? page.title : fullTitle(page.title, page.path);
  const { description } = page;
  const url = absoluteUrl(page.path);
  const image = {
    url: absoluteUrl(`/og/${sharePicture(page.path)}.png`),
    width: 1200,
    height: 630,
    alt: MODES[modeForPath(page.path)].tagline,
  };
  const languages =
    page.languages &&
    Object.fromEntries(
      Object.entries(page.languages).map(([code, path]) => [code, absoluteUrl(path)]),
    );

  return {
    title: { absolute: title },
    description,
    keywords: page.keywords,
    alternates: { canonical: url, languages },
    openGraph: { type: 'website', siteName: SITE_NAME, title, description, url, images: [image] },
    twitter: { card: 'summary_large_image', title, description, images: [image.url] },
    robots: page.noindex || IS_PREVIEW ? { index: false, follow: true } : undefined,
  };
}
