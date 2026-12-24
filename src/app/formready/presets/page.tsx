import Link from 'next/link';
import { PresetList } from '@/components/formready/preset-list';
import { Breadcrumbs } from '@/components/layout/breadcrumbs';
import { presets } from '@/config/presets';
import { MODES } from '@/config/site';
import { buildMetadata } from '@/lib/metadata';
import { PRESETS_PATH } from '@/lib/navigation';

export const metadata = buildMetadata({
  title: 'Application Photo and File Presets',
  description:
    'Pick an application to fill in its photo, signature and PDF limits. Each preset links to its official source.',
  path: PRESETS_PATH,
  // Not worth finding until it lists something real.
  noindex: !presets.some((preset) => preset.verified),
});

export default function PresetsPage() {
  return (
    <>
      <Breadcrumbs
        crumbs={[
          { name: MODES.formready.name, path: MODES.formready.homeUrl },
          { name: 'Presets', path: PRESETS_PATH },
        ]}
      />
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Application presets</h1>
      <p className="mt-3 max-w-prose text-lg text-muted-foreground">
        Choose an application to have its photo, signature and PDF limits filled in for you.
      </p>
      <div className="mt-8">
        <PresetList />
      </div>
      <section aria-labelledby="missing" className="mt-12 max-w-prose">
        <h2 id="missing" className="text-2xl font-bold">
          Not on the list?
        </h2>
        <p className="mt-2">
          Requirements differ between institutions, so you can always enter them yourself. Take the
          numbers from the official notice and use the{' '}
          <Link href="/formready/photo-size-adjuster" className="text-primary underline">
            photo
          </Link>
          ,{' '}
          <Link href="/formready/signature-resizer" className="text-primary underline">
            signature
          </Link>{' '}
          or{' '}
          <Link href="/formready/pdf-size-reducer" className="text-primary underline">
            PDF
          </Link>{' '}
          tool.
        </p>
      </section>
    </>
  );
}
