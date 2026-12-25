import Link from 'next/link';
import { AdSlot } from '@/components/ads/ad-slot';
import { FileArt } from '@/components/art/file-art';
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
import { kindsAccepted } from '@/tools/kind';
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

  const withAd = showsAd('sidebar');

  const page = (
    <article>
      <JsonLd data={webApplicationJsonLd({ name: seo.h1, description: seo.description, path })} />
      <Breadcrumbs crumbs={crumbsFor(entry)} />
      {hindiPages[tool.id] && !variant && <LanguageLink to="hi" href={hindiPath(path)} />}
      <h1 className="text-4xl font-extrabold tracking-[-0.012em] sm:text-5xl">{seo.h1}</h1>
      <p className="mt-3 max-w-prose text-lg text-muted-foreground">{seo.description}</p>
      <div className="mt-8">
        {tool.status !== 'hidden' ? (
          <ToolWorkspace
            {...workspaceProps(tool, variant?.presetSettings)}
            art={<FileArt kinds={kindsAccepted(tool.accepts)} />}
          />
        ) : (
          <p className="rounded-xl border bg-surface p-8 text-center font-medium">
            Preview only: this tool hasn&apos;t been built yet.
          </p>
        )}
      </div>
      <div className="mt-4">
        <PrivacyLine />
      </div>
      <div className={withAd ? '' : 'lg:grid lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-x-16'}>
        {Copy && (
          <div className="max-w-prose">
            <Copy />
          </div>
        )}
        {(otherSizes.length > 0 || guides.length > 0) && (
          <div>
            {otherSizes.length > 0 && (
              <section aria-labelledby="sizes" className="mt-10">
                <h2 id="sizes" className="text-2xl font-bold">
                  Common sizes
                </h2>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {otherSizes.map((other) => (
                    <li key={other.slug}>
                      <Link
                        href={toolPath(tool, other)}
                        className="inline-flex min-h-11 items-center rounded-lg bg-primary-soft px-4 font-medium text-primary hover:underline"
                      >
                        {other.seo.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {guides.length > 0 && (
              <section aria-labelledby="guides" className="mt-10">
                <h2 id="guides" className="mb-4 text-2xl font-bold">
                  Guides
                </h2>
                <GuideList guides={guides} stacked={!withAd} />
              </section>
            )}
          </div>
        )}
      </div>
      <AdSlot slot="content" format="wide" reservedHeight={250} />
      <FaqSection faqs={content?.faqs ?? []} />
      <RelatedTools tool={tool} />
    </article>
  );
  if (!withAd) return page;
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
