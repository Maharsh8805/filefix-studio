import { IS_PREVIEW } from '@/config/site';
import { definitions } from './definitions';
import type { FileFixCategory, SeoCopy, ToolDefinition, ToolVariant } from './types';

export const allTools: readonly ToolDefinition[] = definitions;

export function selectVisible(
  tools: readonly ToolDefinition[],
  preview: boolean,
): readonly ToolDefinition[] {
  return preview ? tools : tools.filter((tool) => tool.status !== 'hidden');
}

/** Every page, menu, link and sitemap entry reads this list. */
export const visibleTools = selectVisible(allTools, IS_PREVIEW);

export const CATEGORIES: Record<
  FileFixCategory,
  { name: string; summary: string; seo: Omit<SeoCopy, 'keywords'> }
> = {
  image: {
    name: 'Images',
    summary: 'Compress to an exact size, resize, crop and convert photos.',
    seo: {
      title: 'Free Image Tools',
      h1: 'Free image tools',
      description:
        'Compress, resize, crop and convert images in your browser. Hit an exact KB size without uploading a file.',
    },
  },
  video: {
    name: 'Video',
    summary: 'Shrink clips to a size limit, trim them or save the audio.',
    seo: {
      title: 'Free Video Tools',
      h1: 'Free video tools',
      description:
        'Compress, trim and extract audio from videos in your browser. No sign-up, and your video is never uploaded.',
    },
  },
  audio: {
    name: 'Audio',
    summary: 'Trim recordings, make ringtones and change formats.',
    seo: {
      title: 'Free Audio Tools',
      h1: 'Free audio tools',
      description:
        'Trim audio, make ringtones and convert between formats in your browser. No sign-up and no uploads.',
    },
  },
  pdf: {
    name: 'PDF',
    summary: 'Compress, merge and convert PDFs to and from images.',
    seo: {
      title: 'Free PDF Tools',
      h1: 'Free PDF tools',
      description:
        'Compress, merge and convert PDF files in your browser. Your documents stay on your device.',
    },
  },
};

export const CATEGORY_IDS = Object.keys(CATEGORIES) as FileFixCategory[];

export function isCategory(value: string): value is FileFixCategory {
  return Object.hasOwn(CATEGORIES, value);
}

export function getTool(id: string): ToolDefinition | undefined {
  return visibleTools.find((tool) => tool.id === id);
}

export function toolsInCategory(category: ToolDefinition['category']): ToolDefinition[] {
  return visibleTools.filter((tool) => tool.category === category);
}

export function toolPath(tool: ToolDefinition, variant?: ToolVariant): string {
  return `/${tool.category}/${variant?.slug ?? tool.slug}`;
}

export type ToolPageEntry = { tool: ToolDefinition; variant?: ToolVariant; path: string };

/** One entry per tool page, including variants. */
export function toolPages(tools: readonly ToolDefinition[] = visibleTools): ToolPageEntry[] {
  return tools.flatMap((tool) => [
    { tool, path: toolPath(tool) },
    ...(tool.variants ?? []).map((variant) => ({ tool, variant, path: toolPath(tool, variant) })),
  ]);
}

export function findToolPage(category: string, segment: string): ToolPageEntry | undefined {
  return toolPages().find((page) => page.path === `/${category}/${segment}`);
}
