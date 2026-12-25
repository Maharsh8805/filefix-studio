import Link from 'next/link';
import { AdSlot } from '@/components/ads/ad-slot';
import { KindArt } from '@/components/art/kind-art';
import { PrivacyLine } from '@/components/layout/privacy-line';
import { OnBoard, Signboard } from '@/components/layout/signboard';
import { FaqSection } from '@/components/seo/faq-section';
import { GuideLinks } from '@/components/seo/guide-list';
import { JsonLd } from '@/components/seo/json-ld';
import { RelatedTools } from '@/components/seo/related-tools';
import { showsAd } from '@/config/services';
import { MODES } from '@/config/site';
import { allGuides } from '@/content/guides';
import { toolContent } from '@/content/tools';
import { webApplicationJsonLd, type Crumb } from '@/lib/json-ld';
import { CATEGORIES, isCategory, toolPath, type ToolPageEntry } from '@/tools/registry';
import { kindOf } from '@/tools/kind';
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

/** "compress-to-50kb" is shown as "50 KB". */
const sizeOf = (slug: string) =>
  slug
    .match(/-to-(\d+)([km]b)$/)
    ?.slice(1)
    .join(' ')
    .toUpperCase();

export async function ToolPage({ entry }: { entry: ToolPageEntry }) {
  const { tool, variant, path } = entry;
  const seo = variant?.seo ?? tool.seo;
  const content = await toolContent[variant ? `${tool.id}/${variant.slug}` : tool.id]?.();
  const Copy = content?.default;
  const guides = (await allGuides()).filter(({ meta }) => meta.tools.includes(tool.id));
  const otherSizes = (tool.variants ?? []).filter((other) => other !== variant);

  const withAd = showsAd('sidebar');

  const kind = kindOf(tool);

  const body = (
    <>
      <OnBoard>
        {tool.status !== 'hidden' ? (
          <ToolWorkspace {...workspaceProps(tool, variant?.presetSettings)} />
        ) : (
          <p className="rounded-xl border p-8 text-center font-medium on-paper">
            Preview only: this tool hasn&apos;t been built yet.
          </p>
        )}
      </OnBoard>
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
                <h2 id="sizes" className="text-3xl font-extrabold">
                  {sizeOf(otherSizes[0]!.slug) ? 'Common sizes' : 'Also useful'}
                </h2>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {otherSizes.map((other) => (
                    <li key={other.slug}>
                      <Link
                        href={toolPath(tool, other)}
                        className="inline-flex min-h-12 items-center rounded-xl px-4 text-lg font-bold panel underline-offset-4 hover:underline"
                      >
                        {sizeOf(other.slug) ?? other.seo.title.split(':')[0]}
                        {sizeOf(other.slug) && <span className="sr-only">: {other.seo.title}</span>}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {guides.length > 0 && (
              <section aria-labelledby="guides" className="mt-10">
                <h2 id="guides" className="mb-4 text-3xl font-extrabold">
                  Guides
                </h2>
                <GuideLinks guides={guides} />
              </section>
            )}
          </div>
        )}
      </div>
      <AdSlot slot="content" format="wide" reservedHeight={250} />
      <FaqSection faqs={content?.faqs ?? []} />
      <RelatedTools tool={tool} />
    </>
  );
  return (
    <article data-kind={kind} className="kind-page">
      <JsonLd data={webApplicationJsonLd({ name: seo.h1, description: seo.description, path })} />
      <Signboard
        title={seo.h1}
        lead={seo.description}
        crumbs={crumbsFor(entry)}
        art={<KindArt kind={kind} />}
        overlap
      />
      {withAd ? (
        <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_300px] xl:gap-10">
          <div>{body}</div>
          {/* The advert only loads when it can be seen, so never on narrow screens. */}
          <div className="hidden xl:block">
            <div className="sticky top-28">
              <AdSlot slot="sidebar" format="tall" reservedHeight={600} />
            </div>
          </div>
        </div>
      ) : (
        body
      )}
    </article>
  );
}
