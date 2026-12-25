import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { KindArt } from '@/components/art/kind-art';
import { PrivacyLine } from '@/components/layout/privacy-line';
import { Signboard } from '@/components/layout/signboard';
import { FaqSection } from '@/components/seo/faq-section';
import { GuideStack, kindFor } from '@/components/seo/guide-list';
import { ToolList } from '@/components/tool-shell/tool-list';
import { MODES } from '@/config/site';
import { allGuides } from '@/content/guides';
import { categoryFaqs } from '@/content/hubs';
import { buildMetadata } from '@/lib/metadata';
import { categoryMenus } from '@/lib/navigation';
import type { Kind } from '@/tools/kind';
import { CATEGORIES, CATEGORY_IDS, isCategory, toolPath, toolsInCategory } from '@/tools/registry';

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

const heading = 'mb-6 painted text-4xl on-page sm:text-5xl';

export default async function CategoryPage({ params }: PageProps<'/[category]'>) {
  const { category } = await params;
  if (!isCategory(category)) notFound();
  const { name, seo } = CATEGORIES[category];
  const tools = toolsInCategory(category);
  const jobs = tools.flatMap((tool) => (tool.variants ?? []).map((variant) => ({ tool, variant })));
  const guides = (await allGuides()).filter((guide) => kindFor(guide) === category);
  const elsewhere: { kind: Kind; label: string; href: string }[] = [
    ...categoryMenus()
      .filter((menu) => menu.id !== category)
      .map(({ kind, label, all }) => ({ kind, label, href: all.href })),
    { kind: 'form', label: 'Forms', href: MODES.formready.homeUrl },
  ];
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
      <ToolList tools={tools} fill />
      <div className="mt-6">
        <PrivacyLine />
      </div>

      {(jobs.length > 0 || guides.length > 0) && (
        <div className="mt-16 grid gap-x-14 gap-y-14 lg:grid-cols-[minmax(0,1fr)_24rem]">
          {jobs.length > 0 && (
            <section aria-labelledby="jobs">
              <h2 id="jobs" className={heading}>
                Already set up for you
              </h2>
              <p className="mb-5 max-w-prose text-lg">
                These open with the settings filled in. Add your file and select Start.
              </p>
              <ul className="flex flex-wrap gap-3">
                {jobs.map(({ tool, variant }) => (
                  <li key={variant.slug}>
                    <Link
                      href={toolPath(tool, variant)}
                      className="inline-flex min-h-13 items-center rounded-xl px-5 py-2 text-lg leading-tight font-bold panel underline-offset-4 hover:underline"
                    >
                      {variant.seo.title.split(':')[0]}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {guides.length > 0 && (
            <section aria-labelledby="guides">
              <h2 id="guides" className={heading}>
                {guides.length > 1 ? 'Short guides' : 'Short guide'}
              </h2>
              <GuideStack guides={guides} />
            </section>
          )}
        </div>
      )}

      <FaqSection faqs={categoryFaqs[category]} painted />

      <section aria-labelledby="elsewhere" className="mt-20">
        <h2 id="elsewhere" className={heading}>
          Fixing something else?
        </h2>
        <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {elsewhere.map(({ kind, label, href }) => (
            <li key={kind} data-kind={kind}>
              <Link
                href={href}
                className="poster flex h-full flex-col items-start justify-between gap-3 rounded-3xl p-5 panel sm:flex-row sm:items-center"
              >
                <span className="painted text-3xl sm:text-4xl">{label}</span>
                <KindArt kind={kind} className="w-20 shrink-0 self-end sm:w-24 sm:self-auto" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
