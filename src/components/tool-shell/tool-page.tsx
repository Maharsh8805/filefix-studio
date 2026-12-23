import { Breadcrumbs } from '@/components/layout/breadcrumbs';
import { PrivacyLine } from '@/components/layout/privacy-line';
import { FaqSection } from '@/components/seo/faq-section';
import { JsonLd } from '@/components/seo/json-ld';
import { RelatedTools } from '@/components/seo/related-tools';
import { MODES } from '@/config/site';
import { toolContent } from '@/content/tools';
import { webApplicationJsonLd, type Crumb } from '@/lib/json-ld';
import { CATEGORIES, isCategory, toolPath, type ToolPageEntry } from '@/tools/registry';

function crumbsFor({ tool, variant, path }: ToolPageEntry): Crumb[] {
  const crumbs: Crumb[] = [{ name: MODES[tool.mode].name, path: MODES[tool.mode].homeUrl }];
  if (isCategory(tool.category)) {
    crumbs.push({ name: CATEGORIES[tool.category].name, path: `/${tool.category}` });
  }
  crumbs.push({ name: tool.name, path: toolPath(tool) });
  if (variant) crumbs.push({ name: variant.seo.title, path });
  return crumbs;
}

export async function ToolPage({ entry }: { entry: ToolPageEntry }) {
  const { tool, variant, path } = entry;
  const seo = variant?.seo ?? tool.seo;
  const content = await toolContent[variant ? `${tool.id}/${variant.slug}` : tool.id]?.();
  const Copy = content?.default;

  return (
    <article>
      <JsonLd data={webApplicationJsonLd({ name: seo.h1, description: seo.description, path })} />
      <Breadcrumbs crumbs={crumbsFor(entry)} />
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{seo.h1}</h1>
      <p className="mt-3 max-w-prose text-lg text-muted-foreground">{seo.description}</p>
      {tool.status === 'hidden' && (
        <p className="mt-8 rounded-xl border bg-surface p-8 text-center font-medium">
          Preview only: this tool hasn&apos;t been built yet.
        </p>
      )}
      <div className="mt-4">
        <PrivacyLine />
      </div>
      {Copy && <Copy />}
      <FaqSection faqs={content?.faqs ?? []} />
      <RelatedTools tool={tool} />
    </article>
  );
}
