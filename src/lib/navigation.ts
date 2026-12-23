import type { ModeId } from '@/config/site';
import { CATEGORIES, CATEGORY_IDS, toolPath, visibleTools } from '@/tools/registry';
import type { ToolDefinition } from '@/tools/types';

export type NavLink = { label: string; href: string };

const FORMREADY_MENU = [
  { id: 'formready-photo-size', label: 'Photo' },
  { id: 'formready-signature', label: 'Signature' },
  { id: 'formready-pdf-size', label: 'PDF' },
  { id: 'formready-checker', label: 'Checker' },
];

/** Links appear only once they lead somewhere. Presets join in M3 and Optimizer in M6. */
export function getNavLinks(
  mode: ModeId,
  tools: readonly ToolDefinition[] = visibleTools,
): NavLink[] {
  if (mode === 'filefix') {
    return CATEGORY_IDS.filter((id) => tools.some((tool) => tool.category === id)).map((id) => ({
      label: CATEGORIES[id].name,
      href: `/${id}`,
    }));
  }
  return FORMREADY_MENU.flatMap(({ id, label }) => {
    const tool = tools.find((candidate) => candidate.id === id);
    return tool ? [{ label, href: toolPath(tool) }] : [];
  });
}

export const FOOTER_LINKS: NavLink[] = [
  { label: 'About', href: '/about' },
  { label: 'Contact', href: '/contact' },
  { label: 'Privacy', href: '/privacy' },
  { label: 'Terms', href: '/terms' },
  { label: 'Cookies', href: '/cookies' },
  { label: 'Open source', href: '/about/open-source' },
];
