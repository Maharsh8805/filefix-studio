import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ToolPage } from '@/components/tool-shell/tool-page';
import { hindiPages } from '@/content/hi';
import { buildMetadata, translations } from '@/lib/metadata';
import { findToolPage, toolPages } from '@/tools/registry';

export const dynamicParams = false;

export function generateStaticParams() {
  return toolPages()
    .filter(({ tool }) => tool.mode === 'formready')
    .map(({ tool, variant }) => ({ tool: variant?.slug ?? tool.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<'/formready/[tool]'>): Promise<Metadata> {
  const entry = findToolPage('formready', (await params).tool);
  if (!entry) return {};
  return buildMetadata({
    ...(entry.variant ?? entry.tool).seo,
    path: entry.path,
    languages: hindiPages[entry.tool.id] && !entry.variant ? translations(entry.path) : undefined,
  });
}

export default async function FormReadyToolPage({ params }: PageProps<'/formready/[tool]'>) {
  const entry = findToolPage('formready', (await params).tool);
  if (!entry) notFound();
  return <ToolPage entry={entry} />;
}
