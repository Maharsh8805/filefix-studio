import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { FileArt } from '@/components/art/file-art';
import { Breadcrumbs } from '@/components/layout/breadcrumbs';
import { PrivacyLine } from '@/components/layout/privacy-line';
import { ToolList } from '@/components/tool-shell/tool-list';
import { MODES } from '@/config/site';
import { buildMetadata } from '@/lib/metadata';
import { CATEGORIES, CATEGORY_IDS, isCategory, toolsInCategory } from '@/tools/registry';

export const dynamicParams = false;

export function generateStaticParams() {
  return CATEGORY_IDS.filter((id) => toolsInCategory(id).length > 0).map((category) => ({
    category,
  }));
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
      <div className="mb-8 flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
        <div>
          <h1 className="text-4xl font-extrabold tracking-[-0.012em] sm:text-5xl">{seo.h1}</h1>
          <p className="mt-3 max-w-prose text-lg text-muted-foreground">{seo.description}</p>
        </div>
        <FileArt kinds={[category]} />
      </div>
      <ToolList tools={toolsInCategory(category)} />
      <div className="mt-8">
        <PrivacyLine />
      </div>
    </>
  );
}
