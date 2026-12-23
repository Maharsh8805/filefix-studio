import type { MetadataRoute } from 'next';
import { IS_PREVIEW } from '@/config/site';
import { legalPages } from '@/content/legal';
import { absoluteUrl } from '@/lib/metadata';
import { CATEGORY_IDS, toolPages, toolsInCategory } from '@/tools/registry';

export const dynamic = 'force-static';

/** Only indexable pages belong here, so a preview build (all noindex) has an empty sitemap. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (IS_PREVIEW) return [];
  const legal = await Promise.all(Object.values(legalPages).map((load) => load()));
  return [
    '/',
    '/formready',
    ...CATEGORY_IDS.filter((id) => toolsInCategory(id).length > 0).map((id) => `/${id}`),
    ...toolPages().map((page) => page.path),
    ...legal.filter(({ meta }) => meta.reviewed).map(({ meta }) => meta.path),
  ].map((path) => ({ url: absoluteUrl(path) }));
}
