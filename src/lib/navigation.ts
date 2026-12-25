import { offeredPresets } from '@/config/presets';
import { CONTACT_EMAIL, type ModeId } from '@/config/site';
import { formParts } from '@/tools/form-parts';
import type { Kind } from '@/tools/kind';
import { CATEGORIES, CATEGORY_IDS, visibleTools } from '@/tools/registry';
import type { ToolDefinition } from '@/tools/types';

export type NavLink = { label: string; href: string };

/** A group of tools in the header. A group of one is shown as a plain link. */
export type Menu = {
  id: string;
  label: string;
  kind: Kind;
  tools: ToolDefinition[];
  /** The page that lists them all. */
  all: NavLink;
};

export const TOOLS_PATH = '/tools';
export const PRESETS_PATH = '/formready/presets';
/** For someone with a form to fill in: the presets, or the checker while there are none. */
export const FORM_START = offeredPresets.length > 0 ? PRESETS_PATH : '/formready/checker';

/** One menu for each kind of file, whichever mode the visitor is in. */
export function categoryMenus(tools: readonly ToolDefinition[] = visibleTools): Menu[] {
  return CATEGORY_IDS.map((id) => ({
    id,
    label: CATEGORIES[id].name,
    kind: id,
    tools: tools.filter((tool) => tool.category === id),
    all: { label: `All ${CATEGORIES[id].noun} tools`, href: `/${id}` },
  })).filter((menu) => menu.tools.length > 0);
}

/** Menus appear only once they lead somewhere. */
export function getMenus(mode: ModeId, tools: readonly ToolDefinition[] = visibleTools): Menu[] {
  if (mode === 'filefix') return categoryMenus(tools);
  return formParts(tools)
    .filter((part) => part.tools.length > 0)
    .map((part) => ({
      id: part.id,
      label: part.label,
      kind: 'form',
      tools: part.tools,
      all: { label: 'All form tools', href: '/formready' },
    }));
}

/** Pages beside the tool menus. */
export function getNavLinks(mode: ModeId): NavLink[] {
  if (mode === 'filefix') {
    return [
      { label: 'Optimizer', href: '/optimize' },
      { label: 'Guides', href: '/guides' },
    ];
  }
  return [
    ...(offeredPresets.length > 0 ? [{ label: 'Presets', href: PRESETS_PATH }] : []),
    { label: 'Guides', href: '/guides' },
  ];
}

/** Contact is left out until there is an address to give. */
export const SITE_LINKS: NavLink[] = [
  { label: 'All tools', href: TOOLS_PATH },
  { label: 'Guides', href: '/guides' },
  { label: 'About', href: '/about' },
  ...(CONTACT_EMAIL ? [{ label: 'Contact', href: '/contact' }] : []),
  { label: 'Privacy', href: '/privacy' },
  { label: 'Terms', href: '/terms' },
  { label: 'Cookies', href: '/cookies' },
];
