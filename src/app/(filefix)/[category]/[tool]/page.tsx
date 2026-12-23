import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ToolPage } from '@/components/tool-shell/tool-page';
import { buildMetadata } from '@/lib/metadata';
import { findToolPage, toolPages } from '@/tools/registry';
import { EMPTY_SEGMENT, orPlaceholder } from '@/tools/static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return orPlaceholder(
    toolPages()
      .filter(({ tool }) => tool.mode === 'filefix')
      .map(({ tool, variant }) => ({
        category: tool.category as string,
        tool: variant?.slug ?? tool.slug,
      })),
    { category: EMPTY_SEGMENT, tool: EMPTY_SEGMENT },
  );
}

export async function generateMetadata({
  params,
}: PageProps<'/[category]/[tool]'>): Promise<Metadata> {
  const { category, tool } = await params;
  const entry = findToolPage(category, tool);
  if (!entry) return {};
  return buildMetadata({ ...(entry.variant ?? entry.tool).seo, path: entry.path });
}

export default async function FileFixToolPage({ params }: PageProps<'/[category]/[tool]'>) {
  const { category, tool } = await params;
  const entry = findToolPage(category, tool);
  if (!entry) notFound();
  return <ToolPage entry={entry} />;
}
