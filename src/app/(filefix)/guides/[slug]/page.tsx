import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AdSlot } from '@/components/ads/ad-slot';
import { Breadcrumbs } from '@/components/layout/breadcrumbs';
import { PrivacyLine } from '@/components/layout/privacy-line';
import { FaqSection } from '@/components/seo/faq-section';
import { JsonLd } from '@/components/seo/json-ld';
import { ToolList } from '@/components/tool-shell/tool-list';
import { MODES } from '@/config/site';
import { GUIDES_PATH, guidePath, guideSlugs, loadGuide } from '@/content/guides';
import { articleJsonLd } from '@/lib/json-ld';
import { buildMetadata } from '@/lib/metadata';
import { getTool } from '@/tools/registry';

export const dynamicParams = false;

export const generateStaticParams = () => guideSlugs.map((slug) => ({ slug }));

export async function generateMetadata({ params }: PageProps<'/guides/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const guide = await loadGuide(slug);
  return guide ? buildMetadata({ ...guide.meta, path: guidePath(slug) }) : {};
}

export default async function GuidePage({ params }: PageProps<'/guides/[slug]'>) {
  const { slug } = await params;
  const guide = await loadGuide(slug);
  if (!guide) notFound();
  const { meta, faqs, default: Copy } = guide;
  const path = guidePath(slug);
  return (
    <article>
      <JsonLd data={articleJsonLd({ name: meta.h1, description: meta.description, path })} />
      <Breadcrumbs
        crumbs={[
          { name: MODES.filefix.name, path: '/' },
          { name: 'Guides', path: GUIDES_PATH },
          { name: meta.title, path },
        ]}
      />
      <h1 className="max-w-3xl text-3xl font-bold tracking-tight sm:text-4xl">{meta.h1}</h1>
      <div className="max-w-prose">
        <Copy />
      </div>
      <AdSlot slot="content" format="wide" reservedHeight={250} />
      <FaqSection faqs={faqs} />
      <section aria-labelledby="tools" className="mt-12">
        <h2 id="tools" className="mb-4 text-2xl font-bold">
          Tools in this guide
        </h2>
        <ToolList tools={meta.tools.flatMap((id) => getTool(id) ?? [])} />
      </section>
      <div className="mt-8">
        <PrivacyLine />
      </div>
    </article>
  );
}
