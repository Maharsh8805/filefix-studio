import type { ModeId } from '@/config/site';
import { hindiPages, hindiPath } from '@/content/hi';
import { CATEGORIES, CATEGORY_IDS, toolPath, visibleTools } from '@/tools/registry';
import type { ToolDefinition } from '@/tools/types';

export type NavLink = { label: string; href: string };

export const TOOLS_PATH = '/tools';
export const PRESETS_PATH = '/formready/presets';

const FORMREADY_MENU = [
  { id: 'formready-photo-size', label: 'Photo' },
  { id: 'formready-signature', label: 'Signature' },
  { id: 'formready-pdf-size', label: 'PDF' },
  { id: 'formready-checker', label: 'Checker' },
];

/** Links appear only once they lead somewhere. */
export function getNavLinks(
  mode: ModeId,
  tools: readonly ToolDefinition[] = visibleTools,
): NavLink[] {
  if (mode === 'filefix') {
    const links = CATEGORY_IDS.filter((id) => tools.some((tool) => tool.category === id));
    return [
      ...links.map((id) => ({ label: CATEGORIES[id].name, href: `/${id}` })),
      { label: 'Optimizer', href: '/optimize' },
    ];
  }
  const links = FORMREADY_MENU.flatMap(({ id, label }) => {
    const tool = tools.find((candidate) => candidate.id === id);
    return tool ? [{ label, href: toolPath(tool) }] : [];
  });
  return [{ label: 'Presets', href: PRESETS_PATH }, ...links];
}

/** The Hindi menu lists the tools that have a Hindi page. */
export function hindiNavLinks(): NavLink[] {
  return Object.entries(hindiPages).flatMap(([id, page]) => {
    const tool = visibleTools.find((candidate) => candidate.id === id);
    return tool ? [{ label: page.menu, href: hindiPath(toolPath(tool)) }] : [];
  });
}

export const FOOTER_LINKS: NavLink[] = [
  { label: 'All tools', href: TOOLS_PATH },
  { label: 'Guides', href: '/guides' },
  { label: 'About', href: '/about' },
  { label: 'Contact', href: '/contact' },
  { label: 'Privacy', href: '/privacy' },
  { label: 'Terms', href: '/terms' },
  { label: 'Cookies', href: '/cookies' },
];
