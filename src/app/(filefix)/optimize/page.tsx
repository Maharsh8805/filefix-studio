import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { FileFinder, type ToolChoice } from '@/components/home/file-finder';
import { PrivacyLine } from '@/components/layout/privacy-line';
import { OnBoard, Signboard } from '@/components/layout/signboard';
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

/** Paint for the cards, so that neighbours differ. */
const KINDS = ['image', 'audio', 'video', 'pdf'] as const;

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
  const card = 'flex h-full flex-col rounded-2xl panel p-6';
  return (
    <>
      <Signboard
        title="Get any file ready for where it’s going"
        lead={DESCRIPTION}
        crumbs={[
          { name: MODES.filefix.name, path: '/' },
          { name: 'Optimizer', path: OPTIMIZE_PATH },
        ]}
        overlap
      />
      <OnBoard>
        <FileFinder
          accepts={typesFor(['image', 'video', 'audio', 'pdf'])}
          choices={choices}
          hint="Any image, video, audio file or PDF. Next, you choose where it’s going."
          question="Where is it going?"
        />
      </OnBoard>
      <div className="mt-4">
        <PrivacyLine />
      </div>
      <section aria-labelledby="places" className="mt-12">
        <h2 id="places" className="mb-4 text-3xl font-extrabold">
          Or start with the place
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {destinations.map((destination, index) => (
            <li key={destination.id} data-kind={KINDS[index % KINDS.length]}>
              <Link href={destinationPath(destination)} className={card}>
                <span className="flex items-center justify-between gap-2 text-2xl font-extrabold text-letters">
                  {destination.name}
                  <ArrowRight aria-hidden className="size-4" />
                </span>
                <span className="mt-2">{destination.summary}</span>
              </Link>
            </li>
          ))}
          {FORMS.map((name) => (
            <li key={name} data-mode="formready">
              <Link href={PRESETS_PATH} className={card}>
                <span className="flex items-center justify-between gap-2 text-2xl font-extrabold text-letters">
                  {name}
                  <ArrowRight aria-hidden className="size-4" />
                </span>
                <span className="mt-2">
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
