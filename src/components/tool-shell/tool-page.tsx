import Link from 'next/link';
import { AdSlot } from '@/components/ads/ad-slot';
import { Breadcrumbs } from '@/components/layout/breadcrumbs';
import { LanguageLink } from '@/components/layout/language-link';
import { PrivacyLine } from '@/components/layout/privacy-line';
import { FaqSection } from '@/components/seo/faq-section';
import { GuideList } from '@/components/seo/guide-list';
import { JsonLd } from '@/components/seo/json-ld';
import { RelatedTools } from '@/components/seo/related-tools';
import { showsAd } from '@/config/services';
import { MODES } from '@/config/site';
import { allGuides } from '@/content/guides';
import { hindiPages, hindiPath } from '@/content/hi';
import { toolContent } from '@/content/tools';
import { webApplicationJsonLd, type Crumb } from '@/lib/json-ld';
import { CATEGORIES, isCategory, toolPath, type ToolPageEntry } from '@/tools/registry';
import { ToolWorkspace } from './tool-workspace';
import { workspaceProps } from './workspace-props';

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
  const guides = (await allGuides()).filter(({ meta }) => meta.tools.includes(tool.id));
  const otherSizes = (tool.variants ?? []).filter((other) => other !== variant);

  const page = (
    <article>
      <JsonLd data={webApplicationJsonLd({ name: seo.h1, description: seo.description, path })} />
      <Breadcrumbs crumbs={crumbsFor(entry)} />
      {hindiPages[tool.id] && !variant && <LanguageLink to="hi" href={hindiPath(path)} />}
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{seo.h1}</h1>
      <p className="mt-3 max-w-prose text-lg text-muted-foreground">{seo.description}</p>
      <div className="mt-8">
        {tool.status !== 'hidden' ? (
          <ToolWorkspace {...workspaceProps(tool, variant?.presetSettings)} />
        ) : (
          <p className="rounded-xl border bg-surface p-8 text-center font-medium">
            Preview only: this tool hasn&apos;t been built yet.
          </p>
        )}
      </div>
      <div className="mt-4">
        <PrivacyLine />
      </div>
      {Copy && (
        <div className="max-w-prose">
          <Copy />
        </div>
      )}
      <AdSlot slot="content" format="wide" reservedHeight={250} />
      {otherSizes.length > 0 && (
        <section aria-labelledby="sizes" className="mt-10">
          <h2 id="sizes" className="text-2xl font-bold">
            Common sizes
          </h2>
          <ul className="mt-3 flex flex-wrap gap-x-6">
            {otherSizes.map((other) => (
              <li key={other.slug}>
                <Link
                  href={toolPath(tool, other)}
                  className="inline-block py-2 font-medium text-primary underline"
                >
                  {other.seo.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <FaqSection faqs={content?.faqs ?? []} />
      {guides.length > 0 && (
        <section aria-labelledby="guides" className="mt-12">
          <h2 id="guides" className="mb-4 text-2xl font-bold">
            Guides
          </h2>
          <GuideList guides={guides} />
        </section>
      )}
      <RelatedTools tool={tool} />
    </article>
  );
  if (!showsAd('sidebar')) return page;
  return (
    <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_300px] xl:gap-10">
      {page}
      {/* The advert only loads when it can be seen, so never on narrow screens. */}
      <div className="hidden xl:block">
        <div className="sticky top-4">
          <AdSlot slot="sidebar" format="tall" reservedHeight={600} />
        </div>
      </div>
    </div>
  );
}
