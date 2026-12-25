import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AdSlot } from '@/components/ads/ad-slot';
import { KindArt } from '@/components/art/kind-art';
import { PrivacyLine } from '@/components/layout/privacy-line';
import { SidePanel } from '@/components/layout/side-panel';
import { Signboard } from '@/components/layout/signboard';
import { FaqSection } from '@/components/seo/faq-section';
import { JsonLd } from '@/components/seo/json-ld';
import { kindFor } from '@/components/seo/guide-list';
import { ToolGlyph } from '@/components/tool-shell/tool-icon';
import { MODES } from '@/config/site';
import { GUIDES_PATH, guidePath, guideSlugs, loadGuide } from '@/content/guides';
import { articleJsonLd } from '@/lib/json-ld';
import { buildMetadata } from '@/lib/metadata';
import { getTool, toolPath } from '@/tools/registry';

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
  const kind = kindFor({ meta });
  const tools = meta.tools.flatMap((id) => getTool(id) ?? []);
  return (
    <article data-kind={kind} className="kind-page">
      <JsonLd data={articleJsonLd({ name: meta.h1, description: meta.description, path })} />
      <Signboard
        title={meta.h1}
        crumbs={[
          { name: MODES.filefix.name, path: '/' },
          { name: 'Guides', path: GUIDES_PATH },
          { name: meta.title, path },
        ]}
        art={<KindArt kind={kind} />}
      />
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_21rem] lg:gap-x-16">
        <div className="max-w-prose">
          <Copy />
        </div>
        <SidePanel
          title="Tools for this job"
          className="mt-12 lg:sticky lg:top-28 lg:mt-4"
          links={tools.map((tool) => ({
            name: tool.name,
            href: toolPath(tool),
            icon: <ToolGlyph id={tool.id} className="size-6 shrink-0" />,
          }))}
        />
      </div>
      <AdSlot slot="content" format="wide" reservedHeight={250} />
      <FaqSection faqs={faqs} />
      <div className="mt-8">
        <PrivacyLine />
      </div>
    </article>
  );
}
