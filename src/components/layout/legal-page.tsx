import type { Metadata } from 'next';
import { legalPages, type LegalPageId } from '@/content/legal';
import { buildMetadata } from '@/lib/metadata';

/** Drafts (`reviewed: false`) carry a banner and stay out of search and the sitemap. */
export function legalRoute(id: LegalPageId) {
  async function generateMetadata(): Promise<Metadata> {
    const { meta } = await legalPages[id]();
    return buildMetadata({ ...meta, noindex: !meta.reviewed });
  }

  async function Page() {
    const { default: Content, meta } = await legalPages[id]();
    return (
      <article className="max-w-prose">
        {!meta.reviewed && (
          <p role="note" className="mb-6 rounded-lg bg-primary-soft p-4 font-medium">
            Draft: this page is awaiting review and may change.
          </p>
        )}
        <Content />
      </article>
    );
  }

  return { generateMetadata, Page };
}
