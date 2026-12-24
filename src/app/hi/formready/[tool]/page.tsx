import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AdSlot } from '@/components/ads/ad-slot';
import { Breadcrumbs } from '@/components/layout/breadcrumbs';
import { LanguageLink } from '@/components/layout/language-link';
import { PrivacyLine } from '@/components/layout/privacy-line';
import { FaqSection } from '@/components/seo/faq-section';
import { JsonLd } from '@/components/seo/json-ld';
import { HindiToolList } from '@/components/tool-shell/hindi-tool-list';
import { ToolWorkspace } from '@/components/tool-shell/tool-workspace';
import { hindiProps } from '@/components/tool-shell/workspace-props';
import { MODES } from '@/config/site';
import { HINDI_HOME, hindiPages, hindiPath } from '@/content/hi';
import { HINDI } from '@/content/hi/site';
import { webApplicationJsonLd } from '@/lib/json-ld';
import { buildMetadata, translations } from '@/lib/metadata';
import { findToolPage, getTool } from '@/tools/registry';

export const dynamicParams = false;

export const generateStaticParams = () =>
  Object.keys(hindiPages).flatMap((id) => {
    const tool = getTool(id);
    return tool ? [{ tool: tool.slug }] : [];
  });

type Props = PageProps<'/hi/formready/[tool]'>;

async function find(params: Props['params']) {
  const entry = findToolPage('formready', (await params).tool);
  const page = entry && hindiPages[entry.tool.id];
  return entry && page ? { ...entry, page } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await find(params);
  if (!found) return {};
  return buildMetadata({
    ...found.page.seo,
    path: hindiPath(found.path),
    languages: translations(found.path),
  });
}

export default async function HindiToolPage({ params }: Props) {
  const found = await find(params);
  if (!found) notFound();
  const { tool, page } = found;
  const { h1, description } = page.seo;
  const path = hindiPath(found.path);
  const { default: Copy, faqs } = await page.load();
  return (
    <article>
      <JsonLd data={webApplicationJsonLd({ name: h1, description, path })} />
      <Breadcrumbs
        crumbs={[
          { name: MODES.formready.name, path: HINDI_HOME.path },
          { name: page.name, path },
        ]}
      />
      <LanguageLink to="en" href={found.path} />
      <h1 className="text-3xl leading-snug font-bold sm:text-4xl sm:leading-snug">{h1}</h1>
      <p className="mt-3 max-w-prose text-lg text-muted-foreground">{description}</p>
      <div className="mt-8">
        <ToolWorkspace {...hindiProps(tool)} />
      </div>
      <div className="mt-4">
        <PrivacyLine text={HINDI.privacy} />
      </div>
      <div className="max-w-prose">
        <Copy />
      </div>
      <AdSlot slot="content" format="wide" reservedHeight={250} />
      <FaqSection faqs={faqs} heading={HINDI.faqs} />
      <section aria-labelledby="related" className="mt-12">
        <h2 id="related" className="mb-4 text-2xl font-bold">
          {HINDI.related}
        </h2>
        <HindiToolList except={tool.id} />
      </section>
    </article>
  );
}
