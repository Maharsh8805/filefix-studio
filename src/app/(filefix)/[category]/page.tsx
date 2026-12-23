import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Breadcrumbs } from '@/components/layout/breadcrumbs';
import { PrivacyLine } from '@/components/layout/privacy-line';
import { ToolList } from '@/components/tool-shell/tool-list';
import { MODES } from '@/config/site';
import { buildMetadata } from '@/lib/metadata';
import { CATEGORIES, CATEGORY_IDS, isCategory, toolsInCategory } from '@/tools/registry';
import { EMPTY_SEGMENT, orPlaceholder } from '@/tools/static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return orPlaceholder(
    CATEGORY_IDS.filter((id) => toolsInCategory(id).length > 0).map((category) => ({ category })),
    { category: EMPTY_SEGMENT },
  );
}

export async function generateMetadata({ params }: PageProps<'/[category]'>): Promise<Metadata> {
  const { category } = await params;
  if (!isCategory(category)) return {};
  const { title, description } = CATEGORIES[category].seo;
  return buildMetadata({ title, description, path: `/${category}` });
}

export default async function CategoryPage({ params }: PageProps<'/[category]'>) {
  const { category } = await params;
  if (!isCategory(category)) notFound();
  const { name, seo } = CATEGORIES[category];
  return (
    <>
      <Breadcrumbs
        crumbs={[
          { name: MODES.filefix.name, path: '/' },
          { name, path: `/${category}` },
        ]}
      />
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{seo.h1}</h1>
      <p className="mt-3 mb-8 max-w-prose text-lg text-muted-foreground">{seo.description}</p>
      <ToolList tools={toolsInCategory(category)} />
      <div className="mt-8">
        <PrivacyLine />
      </div>
    </>
  );
}
