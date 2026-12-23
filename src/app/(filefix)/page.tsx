import { ArrowRight, AudioLines, Clapperboard, FileText, Image as ImageIcon } from 'lucide-react';
import Link from 'next/link';
import { ContinueToFormReady } from '@/components/layout/continue-to-formready';
import { JsonLd } from '@/components/seo/json-ld';
import { Button } from '@/components/ui/button';
import { MODES } from '@/config/site';
import { organizationJsonLd, websiteJsonLd } from '@/lib/json-ld';
import { buildMetadata } from '@/lib/metadata';
import { CATEGORIES, CATEGORY_IDS, toolsInCategory } from '@/tools/registry';

export const metadata = buildMetadata({
  title: 'FileFix Studio: Free Private File Tools',
  absoluteTitle: true,
  description:
    'Free tools for images, video, audio and PDFs that run in your browser. No sign-up, and your files never leave your device.',
  path: '/',
});

const ICONS = { image: ImageIcon, video: Clapperboard, audio: AudioLines, pdf: FileText };

const PROMISES = [
  { title: 'Free, no sign-up', text: 'Every tool works without an account.' },
  { title: 'Private', text: 'Your files are processed on your device and never uploaded.' },
  { title: 'Exact sizes', text: 'Set a target in KB or MB and see the real result.' },
  { title: 'Batches', text: 'Process several files in one go.' },
];

export default function HomePage() {
  return (
    <>
      <JsonLd data={organizationJsonLd()} />
      <JsonLd data={websiteJsonLd()} />

      <section className="max-w-3xl">
        <div className="min-h-6">
          <ContinueToFormReady />
        </div>
        <h1 className="mt-2 text-4xl font-bold tracking-tight sm:text-5xl">
          Free file tools that run on your device
        </h1>
        <p className="mt-4 text-lg font-semibold text-primary">{MODES.filefix.tagline}</p>
        <p className="mt-2 max-w-prose text-lg text-muted-foreground">
          Fix images, video, audio and PDFs in your browser, with nothing to install and nothing
          uploaded.
        </p>
      </section>

      <section aria-labelledby="categories" className="mt-12">
        <h2 id="categories" className="text-2xl font-bold">
          Choose a file type
        </h2>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2">
          {CATEGORY_IDS.map((id) => {
            const Icon = ICONS[id];
            const count = toolsInCategory(id).length;
            const body = (
              <>
                <Icon aria-hidden className="mt-1 size-6 shrink-0 text-primary" />
                <span>
                  <span className="block text-lg font-semibold">{CATEGORIES[id].name}</span>
                  <span className="mt-1 block text-muted-foreground">{CATEGORIES[id].summary}</span>
                  <span className="mt-3 block text-sm font-medium">
                    {count === 0 ? 'Coming soon' : `${count} ${count === 1 ? 'tool' : 'tools'}`}
                  </span>
                </span>
              </>
            );
            const card = 'flex h-full gap-4 rounded-xl border p-5';
            return (
              <li key={id}>
                {count === 0 ? (
                  <div className={card}>{body}</div>
                ) : (
                  <Link
                    href={`/${id}`}
                    className={`${card} transition-colors hover:border-primary`}
                  >
                    {body}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section
        aria-labelledby="formready"
        data-mode="formready"
        className="mt-12 rounded-2xl bg-primary-soft p-6 sm:p-8"
      >
        <h2 id="formready" className="text-2xl font-bold">
          Filling in an application form?
        </h2>
        <p className="mt-2 max-w-prose">
          FormReady gets photos, signatures and documents to the exact size, dimensions and format a
          portal asks for.
        </p>
        <Button asChild className="mt-5">
          <Link href={MODES.formready.homeUrl}>
            Open FormReady <ArrowRight aria-hidden />
          </Link>
        </Button>
      </section>

      <section aria-labelledby="why" className="mt-12">
        <h2 id="why" className="text-2xl font-bold">
          Why FileFix Studio
        </h2>
        <dl className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {PROMISES.map((promise) => (
            <div key={promise.title}>
              <dt className="font-semibold">{promise.title}</dt>
              <dd className="mt-1 text-muted-foreground">{promise.text}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}
