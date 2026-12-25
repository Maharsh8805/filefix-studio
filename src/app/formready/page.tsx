import Link from 'next/link';
import { FormArt } from '@/components/art/form-art';
import { PresetList } from '@/components/formready/preset-list';
import { LanguageLink } from '@/components/layout/language-link';
import { ToolList } from '@/components/tool-shell/tool-list';
import { HINDI_HOME } from '@/content/hi';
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
  { title: 'Photo', text: 'the exact pixels or centimetres, inside the KB range the form gives' },
  { title: 'Signature', text: 'trimmed, cleaned up and placed on plain white' },
  { title: 'Documents', text: 'certificates and mark sheets as one PDF under the limit' },
];

export default function FormReadyHomePage() {
  const tools = toolsInCategory('formready');
  return (
    <>
      <LanguageLink to="hi" href={HINDI_HOME.path} />
      <div className="grid items-center gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div>
          <h1 className="text-[2.6rem] leading-[1.05] font-extrabold tracking-[-0.012em] sm:text-6xl sm:leading-[1.02]">
            Get your photo, signature and PDF <span className="marker">ready for any form</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted-foreground">
            Exam, job and university portals reject files that are a few KB or a few pixels out.
            Type in what your notice asks for, and get files that match it.
          </p>
          <ul className="mt-6 space-y-3">
            {CHECKS.map((check) => (
              <li key={check.title} className="flex gap-3">
                <svg aria-hidden viewBox="0 0 24 24" fill="none" className="mt-0.5 size-6 shrink-0">
                  <path
                    d="M4 13.5c2 1.5 3.5 3.5 4.5 6C11 12.5 15 7 21 3.5"
                    className="stroke-primary"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span>
                  <strong>{check.title}:</strong> {check.text}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <FormArt className="mx-auto w-full max-w-88" />
      </div>

      <section aria-labelledby="tools" className="mt-16">
        <h2 id="tools" className="mb-4 text-3xl font-bold">
          What do you need to prepare?
        </h2>
        <ToolList tools={tools} />
      </section>

      <section aria-labelledby="presets" className="mt-16">
        <h2 id="presets" className="text-3xl font-bold">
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
