import Link from 'next/link';
import { PresetList } from '@/components/formready/preset-list';
import { LanguageLink } from '@/components/layout/language-link';
import { ToolList } from '@/components/tool-shell/tool-list';
import { HINDI_HOME } from '@/content/hi';
import { MODES } from '@/config/site';
import { buildMetadata, translations } from '@/lib/metadata';
import { PRESETS_PATH } from '@/lib/navigation';
import { toolsInCategory } from '@/tools/registry';

export const metadata = buildMetadata({
  title: 'Photo, Signature and PDF for Forms',
  description:
    'Prepare photos, signatures and documents for exam, job, university and government forms. Exact KB and pixel sizes, with no upload.',
  path: '/formready',
  languages: translations('/formready'),
});

const CHECKS = [
  { title: 'Photo', text: 'Exact pixels or centimetres, within the KB range the form gives.' },
  { title: 'Signature', text: 'Trimmed, cleaned and placed on a plain white background.' },
  { title: 'Documents', text: 'Certificates and mark sheets as a PDF under the size limit.' },
];

export default function FormReadyHomePage() {
  const tools = toolsInCategory('formready');
  return (
    <>
      <LanguageLink to="hi" href={HINDI_HOME.path} />
      <section className="max-w-3xl">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          Get your photo, signature and PDF ready for any form
        </h1>
        <p className="mt-4 text-lg font-semibold text-primary">{MODES.formready.tagline}</p>
        <p className="mt-2 max-w-prose text-lg text-muted-foreground">
          For exam, job, university and government portals that reject files with the wrong size or
          dimensions.
        </p>
      </section>

      <section aria-labelledby="prepare" className="mt-12">
        <h2 id="prepare" className="text-2xl font-bold">
          What you can prepare
        </h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-3">
          {CHECKS.map((check) => (
            <div key={check.title} className="rounded-xl bg-primary-soft p-5">
              <dt className="text-lg font-semibold">{check.title}</dt>
              <dd className="mt-1">{check.text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="tools" className="mt-12">
        <h2 id="tools" className="mb-4 text-2xl font-bold">
          Tools
        </h2>
        <ToolList tools={tools} />
      </section>

      <section aria-labelledby="presets" className="mt-12">
        <h2 id="presets" className="text-2xl font-bold">
          Presets
        </h2>
        <p className="mt-2 mb-4 max-w-prose text-muted-foreground">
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

      <p className="mt-12 max-w-prose border-t pt-6">
        Requirements differ between institutions and change from year to year. Always confirm with
        the latest official notification before you submit.
      </p>
    </>
  );
}
