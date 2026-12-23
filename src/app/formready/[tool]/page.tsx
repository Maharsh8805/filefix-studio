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
      .filter(({ tool }) => tool.mode === 'formready')
      .map(({ tool, variant }) => ({ tool: variant?.slug ?? tool.slug })),
    { tool: EMPTY_SEGMENT },
  );
}

export async function generateMetadata({
  params,
}: PageProps<'/formready/[tool]'>): Promise<Metadata> {
  const entry = findToolPage('formready', (await params).tool);
  if (!entry) return {};
  return buildMetadata({ ...(entry.variant ?? entry.tool).seo, path: entry.path });
}

export default async function FormReadyToolPage({ params }: PageProps<'/formready/[tool]'>) {
  const entry = findToolPage('formready', (await params).tool);
  if (!entry) notFound();
  return <ToolPage entry={entry} />;
}
