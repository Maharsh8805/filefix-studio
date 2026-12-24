import type { ToolContent } from '../tools';

const load = (module: Promise<unknown>) => module as Promise<ToolContent>;

/** Destination id to page copy. */
export const optimizeContent: Record<string, () => Promise<ToolContent>> = {
  whatsapp: () => load(import('./whatsapp.mdx')),
  instagram: () => load(import('./instagram.mdx')),
  email: () => load(import('./email.mdx')),
  website: () => load(import('./website.mdx')),
  discord: () => load(import('./discord.mdx')),
};
