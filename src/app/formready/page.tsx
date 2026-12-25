import { ArrowRight, Check } from 'lucide-react';
import Link from 'next/link';
import { FormArt } from '@/components/art/form-art';
import { StampsArt } from '@/components/art/stamps-art';
import { FileSheet } from '@/components/formready/file-sheet';
import { PresetList } from '@/components/formready/preset-list';
import { FaqSection } from '@/components/seo/faq-section';
import { GuideShelf } from '@/components/seo/guide-list';
import { JsonLd } from '@/components/seo/json-ld';
import { offeredPresets } from '@/config/presets';
import { MODES } from '@/config/site';
import { allGuides } from '@/content/guides';
import { formFaqs } from '@/content/hubs';
import { webApplicationJsonLd } from '@/lib/json-ld';
import { buildMetadata } from '@/lib/metadata';
import { PRESETS_PATH } from '@/lib/navigation';
import { getTool } from '@/tools/registry';

const PAGE = {
  title: 'Photo, Signature and PDF for Forms',
  description:
    'Prepare photos, signatures and documents for exam, job, university and government forms. Exact KB and pixel sizes, with no upload.',
  path: '/formready',
};

export const metadata = buildMetadata(PAGE);

const CHECKS = [
  { title: 'Photo', text: 'the exact pixels or centimetres, inside the KB range the form gives' },
  { title: 'Signature', text: 'trimmed, cleaned up and placed on plain white' },
  { title: 'Documents', text: 'certificates and mark sheets as one PDF under the limit' },
];

export default async function FormReadyHomePage() {
  const guides = (await allGuides()).filter(({ meta }) =>
    meta.tools.some((id) => getTool(id)?.mode === 'formready'),
  );
  return (
    <>
      <JsonLd data={webApplicationJsonLd({ ...PAGE, name: MODES.formready.name })} />
      <div className="-mt-8 grid items-center gap-x-14 gap-y-8 pt-12 pb-14 field sm:-mt-12 sm:pt-16 lg:grid-cols-[minmax(0,1fr)_25rem]">
        <div>
          <h1 className="painted text-[2.5rem] sm:text-[4.1rem]">
            Get your photo, signature and PDF ready for <span className="plate">any form</span>
          </h1>
          <p className="mt-6 max-w-xl text-xl">
            Exam, job and university portals reject files that are a few KB or a few pixels out.
            Type in what your notice asks for, and get files that match it.
          </p>
          <ul className="mt-6 space-y-3 text-lg">
            {CHECKS.map((check) => (
              <li key={check.title} className="flex gap-3">
                <Check
                  aria-hidden
                  strokeWidth={4}
                  className="mt-0.5 size-6 shrink-0 text-letters"
                />
                <span>
                  <strong>{check.title}:</strong> {check.text}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <FormArt className="mx-auto w-full max-w-100" />
      </div>

      <section aria-labelledby="tools" className="mt-16">
        <h2 id="tools" className="mb-7 painted text-4xl on-page sm:text-5xl">
          What do you need to prepare?
        </h2>
        <FileSheet />
      </section>

      {offeredPresets.length > 0 && (
        <section aria-labelledby="presets" className="mt-16">
          <h2 id="presets" className="painted text-4xl on-page sm:text-5xl">
            Presets
          </h2>
          <p className="mt-4 mb-5 max-w-prose text-lg">
            A preset fills in every limit for one application. If yours isn’t here, type the limits
            from its notice into any tool above.
          </p>
          <PresetList />
          <Link
            href={PRESETS_PATH}
            className="mt-3 inline-flex min-h-11 items-center font-semibold text-primary underline"
          >
            All presets
          </Link>
        </section>
      )}

      <section
        aria-labelledby="check"
        className="mt-20 grid items-center gap-x-14 gap-y-8 py-14 field [--field:#ffc629] [--letters:#0f6b3e] [--on-field:#1c1f3a] [--shade:#fff3c4] lg:grid-cols-[minmax(0,1fr)_25rem] dark:[--field:#5b4300] dark:[--letters:#ffd84d] dark:[--on-field:#fff6dc] dark:[--shade:#2b1f00]"
      >
        <div>
          <h2 id="check" className="painted text-[2.35rem] sm:text-6xl">
            Files ready already?
          </h2>
          <p className="mt-5 max-w-prose text-xl">
            Find out what a portal would say before you submit. Give the checker a file and the
            limits from your notice. It tests the size, dimensions, format and DPI, and can fix most
            problems in one click.
          </p>
          <Link
            href="/formready/checker"
            className="mt-7 inline-flex min-h-14 press items-center gap-2 rounded-xl bg-primary px-8 text-xl font-bold text-primary-foreground hover:bg-primary-hover"
          >
            Check a file <ArrowRight aria-hidden className="size-5" />
          </Link>
        </div>
        <StampsArt className="mx-auto w-full max-w-100" />
      </section>

      <section aria-labelledby="guides" className="mt-20">
        <h2 id="guides" className="mb-7 painted text-4xl on-page sm:text-5xl">
          Help with forms
        </h2>
        <GuideShelf guides={guides} />
      </section>

      <FaqSection faqs={formFaqs} painted />

      <p className="mt-12 max-w-prose text-lg">
        Requirements differ between institutions and change from year to year. Always confirm with
        the latest official notification before you submit.
      </p>
    </>
  );
}
