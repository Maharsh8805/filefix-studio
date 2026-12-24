import type { MetadataRoute } from 'next';
import { IS_PREVIEW } from '@/config/site';
import { presetPath, presets } from '@/config/presets';
import { GUIDES_PATH, guidePath, guideSlugs } from '@/content/guides';
import { legalPages } from '@/content/legal';
import { absoluteUrl } from '@/lib/metadata';
import { PRESETS_PATH } from '@/lib/navigation';
import { CATEGORY_IDS, toolPages, toolsInCategory } from '@/tools/registry';

export const dynamic = 'force-static';

/** Only indexable pages belong here, so a preview build (all noindex) has an empty sitemap. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (IS_PREVIEW) return [];
  const legal = await Promise.all(Object.values(legalPages).map((load) => load()));
  const verified = presets.filter((preset) => preset.verified);
  return [
    '/',
    '/formready',
    ...CATEGORY_IDS.filter((id) => toolsInCategory(id).length > 0).map((id) => `/${id}`),
    ...toolPages().map((page) => page.path),
    GUIDES_PATH,
    ...guideSlugs.map(guidePath),
    ...(verified.length > 0 ? [PRESETS_PATH] : []),
    ...verified.map(presetPath),
    ...legal.filter(({ meta }) => meta.reviewed).map(({ meta }) => meta.path),
  ].map((path) => ({ url: absoluteUrl(path) }));
}
