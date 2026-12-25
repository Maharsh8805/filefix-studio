import type { MetadataRoute } from 'next';
import { IS_PREVIEW } from '@/config/site';
import { OPTIMIZE_PATH, destinationPath, destinations } from '@/config/destinations';
import { presetPath, presets } from '@/config/presets';
import { GUIDES_PATH, guidePath, guideSlugs } from '@/content/guides';
import { HINDI_HOME } from '@/content/hi';
import { legalPages } from '@/content/legal';
import { absoluteUrl } from '@/lib/metadata';
import { PRESETS_PATH, TOOLS_PATH, hindiNavLinks } from '@/lib/navigation';
import { CATEGORY_IDS, toolPages, toolsInCategory } from '@/tools/registry';

export const dynamic = 'force-static';

/** Only indexable pages belong here, so a preview build (all noindex) has an empty sitemap. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (IS_PREVIEW) return [];
  const legal = await Promise.all(Object.values(legalPages).map((load) => load()));
  const optimize = destinations.filter((destination) => destination.verified);
  const verified = presets.filter((preset) => preset.verified);
  return [
    '/',
    '/formready',
    TOOLS_PATH,
    ...CATEGORY_IDS.filter((id) => toolsInCategory(id).length > 0).map((id) => `/${id}`),
    ...toolPages().map((page) => page.path),
    HINDI_HOME.path,
    ...hindiNavLinks().map(({ href }) => href),
    GUIDES_PATH,
    ...guideSlugs.map(guidePath),
    ...(verified.length > 0 ? [PRESETS_PATH] : []),
    ...verified.map(presetPath),
    ...(optimize.length > 0 ? [OPTIMIZE_PATH] : []),
    ...optimize.map(destinationPath),
    ...legal.filter(({ meta }) => meta.reviewed).map(({ meta }) => meta.path),
  ].map((path) => ({ url: absoluteUrl(path) }));
}
