import type { Metadata } from 'next';
import { Shopkeeper } from '@/components/art/shopkeeper';
import { RateList } from '@/components/home/rate-list';
import { CONTACT_EMAIL, IS_PREVIEW, MODES } from '@/config/site';
import { legalPages, type LegalPageId } from '@/content/legal';
import { buildMetadata } from '@/lib/metadata';
import { SidePanel } from './side-panel';
import { Signboard } from './signboard';

const PAPERS = [
  { name: 'About us', href: '/about' },
  ...(CONTACT_EMAIL ? [{ name: 'Contact us', href: '/contact' }] : []),
  { name: 'Privacy policy', href: '/privacy' },
  { name: 'Cookie policy', href: '/cookies' },
  { name: 'Terms of use', href: '/terms' },
];

/** Drafts (`reviewed: false`) stay out of search and the sitemap. Preview builds mark them. */
export function legalRoute(id: LegalPageId) {
  async function generateMetadata(): Promise<Metadata> {
    const { meta } = await legalPages[id]();
    return buildMetadata({ ...meta, noindex: !meta.reviewed });
  }

  async function Page() {
    const { default: Content, meta } = await legalPages[id]();
    return (
      <article>
        <Signboard
          title={meta.h1}
          crumbs={[
            { name: MODES.filefix.name, path: '/' },
            { name: meta.title, path: meta.path },
          ]}
          art={<Shopkeeper className="-mb-10 sm:-mb-12" />}
        />
        {IS_PREVIEW && !meta.reviewed && (
          <p role="note" className="mb-8 rounded-lg bg-primary-soft p-4 font-medium">
            Draft: this page is awaiting review and may change.
          </p>
        )}
        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-x-16">
          <div className="max-w-prose">
            <Content />
          </div>
          <div className="mt-12 lg:mt-2">
            {id === 'about' ? (
              <RateList />
            ) : (
              <SidePanel
                title="Good to know"
                className="lg:sticky lg:top-28"
                links={PAPERS.filter(({ href }) => href !== meta.path)}
              />
            )}
          </div>
        </div>
      </article>
    );
  }

  return { generateMetadata, Page };
}
