import { destinationPath, destinations } from '@/config/destinations';
import { guidePath, type Guide } from '@/content/guides';
import type { SearchItem } from '@/lib/tool-search';
import { kindOf } from './kind';
import { toolPath, visibleTools } from './registry';

/** Every tool, ready-made size, optimizer page and guide, for the search box. Built on the server. */
export function searchIndex(guides: Pick<Guide, 'slug' | 'meta'>[]): SearchItem[] {
  return [
    ...visibleTools.flatMap((tool) => [
      {
        name: tool.name,
        href: toolPath(tool),
        words: [tool.seo.h1, ...tool.seo.keywords].join(' ').toLowerCase(),
        kind: kindOf(tool),
      },
      ...(tool.variants ?? []).map((variant) => ({
        name: variant.seo.title,
        href: toolPath(tool, variant),
        words: [tool.name, ...variant.seo.keywords].join(' ').toLowerCase(),
        kind: kindOf(tool),
        extra: true,
      })),
    ]),
    ...destinations.map((destination) => ({
      name: `Get a file ready for ${destination.name}`,
      href: destinationPath(destination),
      words: 'send share upload optimize optimizer',
      kind: '',
      extra: true,
    })),
    ...guides.map(({ slug, meta }) => ({
      name: meta.h1,
      href: guidePath(slug),
      words: 'guide help',
      kind: '',
      extra: true,
    })),
  ];
}
