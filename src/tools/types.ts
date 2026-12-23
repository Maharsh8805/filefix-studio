import type { ModeId } from '@/config/site';

export type FileFixCategory = 'image' | 'video' | 'audio' | 'pdf';
export type ToolCategory = FileFixCategory | 'optimize' | 'formready';
export type Engine = 'image' | 'video' | 'audio' | 'pdf' | 'ai' | 'vision';

export type SeoCopy = {
  /** Without the brand suffix, which buildMetadata adds. */
  title: string;
  h1: string;
  description: string;
  keywords: string[];
};

export type ToolVariant = {
  slug: string;
  presetSettings: Record<string, unknown>;
  seo: SeoCopy;
};

/**
 * Tool metadata. It is safe to import anywhere, including navigation and the sitemap.
 * Settings schemas and run() live in ToolRuntime so they load only when a tool is used.
 */
export type ToolDefinition = {
  id: string;
  name: string;
  mode: ModeId;
  category: ToolCategory;
  slug: string;
  engine: Engine;
  /** MIME types and extensions. */
  accepts: string[];
  multiple: boolean;
  seo: SeoCopy;
  variants?: ToolVariant[];
  /** Tool ids: three from the same mode and one from the other. */
  related: string[];
  /** Hidden tools are built only in preview mode. */
  status: 'live' | 'beta' | 'hidden';
};
