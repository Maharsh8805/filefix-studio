import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { KindArt } from '@/components/art/kind-art';
import { PrivacyLine } from '@/components/layout/privacy-line';
import { Signboard } from '@/components/layout/signboard';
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
    <div data-kind={category} className="kind-page">
      <Signboard
        title={seo.h1}
        lead={seo.description}
        crumbs={[
          { name: MODES.filefix.name, path: '/' },
          { name, path: `/${category}` },
        ]}
        art={<KindArt kind={category} />}
      />
      <ToolList tools={toolsInCategory(category)} />
      <div className="mt-8">
        <PrivacyLine />
      </div>
    </div>
  );
}
