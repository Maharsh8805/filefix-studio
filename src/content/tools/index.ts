import type { ComponentType } from 'react';

export type Faq = { question: string; answer: string };

/** Shape of each MDX module: the body plus `export const meta` and `export const faqs`. */
export type ToolContent = {
  default: ComponentType;
  meta: { reviewed: boolean };
  faqs: Faq[];
};

/** Tool id (or `toolId/variantSlug`) to copy. A tool cannot go live without an entry here. */
export const toolContent: Record<string, () => Promise<ToolContent>> = {};
