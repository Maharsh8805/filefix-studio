import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { FileFinder, type ToolChoice } from '@/components/home/file-finder';
import { Breadcrumbs } from '@/components/layout/breadcrumbs';
import { PrivacyLine } from '@/components/layout/privacy-line';
import { typesFor } from '@/components/tool-shell/workspace-props';
import { OPTIMIZE_PATH, destinationPath, destinations, groupsFor } from '@/config/destinations';
import { MODES } from '@/config/site';
import type { FileGroup } from '@/engines/shared/detect';
import { buildMetadata } from '@/lib/metadata';
import { PRESETS_PATH } from '@/lib/navigation';

const DESCRIPTION =
  'Say where a photo, video, audio file or PDF is going, and get the size, dimensions and format filled in. Nothing is uploaded.';

export const metadata = buildMetadata({
  title: 'File Optimizer for Apps and Email',
  description: DESCRIPTION,
  path: OPTIMIZE_PATH,
  // Kept out of search until at least one destination has been checked.
  noindex: !destinations.some((destination) => destination.verified),
});

/** These have official limits that only the notice can give, so FormReady takes over. */
const FORMS = ['University application', 'Government form'];

const choicesFor = (group: FileGroup): ToolChoice[] => [
  ...destinations
    .filter((destination) => groupsFor(destination).includes(group))
    .map((destination) => ({
      name: destination.name,
      href: destinationPath(destination),
      mode: 'filefix' as const,
      multiple: true,
    })),
  ...(group === 'image' || group === 'pdf'
    ? FORMS.map((name) => ({
        name,
        href: PRESETS_PATH,
        mode: 'formready' as const,
        multiple: true,
      }))
    : []),
];

export default function OptimizePage() {
  const choices = {
    image: choicesFor('image'),
    pdf: choicesFor('pdf'),
    video: choicesFor('video'),
    audio: choicesFor('audio'),
  };
  const card =
    'group flex h-full flex-col rounded-xl border bg-background p-5 transition-colors hover:border-primary';
  return (
    <>
      <Breadcrumbs
        crumbs={[
          { name: MODES.filefix.name, path: '/' },
          { name: 'Optimizer', path: OPTIMIZE_PATH },
        ]}
      />
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
        Get any file ready for where it’s going
      </h1>
      <p className="mt-3 max-w-prose text-lg text-muted-foreground">{DESCRIPTION}</p>
      <div className="mt-8">
        <FileFinder
          accepts={typesFor(['image', 'video', 'audio', 'pdf'])}
          choices={choices}
          hint="Any image, video, audio file or PDF. Next, you choose where it’s going."
          question="Where is it going?"
        />
      </div>
      <div className="mt-4">
        <PrivacyLine />
      </div>
      <section aria-labelledby="places" className="mt-12">
        <h2 id="places" className="mb-4 text-2xl font-bold">
          Or start with the place
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {destinations.map((destination) => (
            <li key={destination.id}>
              <Link href={destinationPath(destination)} className={card}>
                <span className="flex items-center justify-between gap-2 font-semibold">
                  {destination.name}
                  <ArrowRight aria-hidden className="size-4 text-primary" />
                </span>
                <span className="mt-2 text-sm text-muted-foreground">{destination.summary}</span>
              </Link>
            </li>
          ))}
          {FORMS.map((name) => (
            <li key={name} data-mode="formready">
              <Link href={PRESETS_PATH} className={card}>
                <span className="flex items-center justify-between gap-2 font-semibold">
                  {name}
                  <ArrowRight aria-hidden className="size-4 text-primary" />
                </span>
                <span className="mt-2 text-sm text-muted-foreground">
                  Pick a preset, or enter the limits from your notice, in FormReady.
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
