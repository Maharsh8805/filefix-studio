import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AdSlot } from '@/components/ads/ad-slot';
import { Breadcrumbs } from '@/components/layout/breadcrumbs';
import { PrivacyLine } from '@/components/layout/privacy-line';
import { FaqSection } from '@/components/seo/faq-section';
import { JsonLd } from '@/components/seo/json-ld';
import { UnverifiedNote } from '@/components/seo/unverified-note';
import { ToolList } from '@/components/tool-shell/tool-list';
import { ToolWorkspace } from '@/components/tool-shell/tool-workspace';
import { optimizerProps } from '@/components/tool-shell/workspace-props';
import {
  OPTIMIZE_PATH,
  describeUse,
  destinationPath,
  destinations,
  findDestination,
  groupsFor,
} from '@/config/destinations';
import { MODES } from '@/config/site';
import { optimizeContent } from '@/content/optimize';
import type { FileGroup } from '@/engines/shared/detect';
import { webApplicationJsonLd } from '@/lib/json-ld';
import { buildMetadata } from '@/lib/metadata';
import { getTool } from '@/tools/registry';

export const dynamicParams = false;

export const generateStaticParams = () => destinations.map(({ id }) => ({ destination: id }));

type Props = PageProps<'/optimize/[destination]'>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const destination = findDestination((await params).destination);
  if (!destination) return {};
  const { title, description } = destination.seo;
  return buildMetadata({
    title,
    description,
    path: destinationPath(destination),
    noindex: !destination.verified,
  });
}

const RELATED: Record<FileGroup, string> = {
  image: 'image-compress',
  video: 'video-compress',
  audio: 'audio-compress',
  pdf: 'pdf-compress',
};
const EXTRA = ['image-convert', 'video-trim'];

export default async function DestinationPage({ params }: Props) {
  const destination = findDestination((await params).destination);
  if (!destination) notFound();
  const { name, seo, uses, verified, sourceUrl, lastVerified } = destination;
  const path = destinationPath(destination);
  const { default: Copy, faqs } = await optimizeContent[destination.id]!();
  const related = [
    ...[...groupsFor(destination).map((group) => RELATED[group]), ...EXTRA].slice(0, 3),
    'formready-photo-size',
  ];

  return (
    <article>
      <JsonLd data={webApplicationJsonLd({ name: seo.h1, description: seo.description, path })} />
      <Breadcrumbs
        crumbs={[
          { name: MODES.filefix.name, path: '/' },
          { name: 'Optimizer', path: OPTIMIZE_PATH },
          { name, path },
        ]}
      />
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{seo.h1}</h1>
      <p className="mt-3 max-w-prose text-lg text-muted-foreground">{seo.description}</p>
      <div className="mt-8">
        <ToolWorkspace {...optimizerProps(destination)} />
      </div>
      <div className="mt-4">
        <PrivacyLine />
      </div>

      <section aria-labelledby="settings-used" className="mt-10">
        <h2 id="settings-used" className="text-2xl font-bold">
          Settings used
        </h2>
        {!verified && <UnverifiedNote>Not yet checked against the official limits</UnverifiedNote>}
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {uses.map((use) => (
            <div key={use.id} className="rounded-xl border p-5">
              <h3 className="font-semibold">{use.label}</h3>
              <dl className="mt-2 space-y-2 text-sm">
                {describeUse(use).map(({ type, text }) => (
                  <div key={type}>
                    <dt className="font-medium">{type}</dt>
                    <dd className="text-muted-foreground">{text}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
        <p className="mt-4 max-w-prose">
          Limits change, and can depend on your account or device.{' '}
          <a href={sourceUrl} rel="noopener" className="text-primary underline">
            See the official information
          </a>
          {verified && lastVerified && `, last checked on ${lastVerified}`}.
        </p>
      </section>

      <div className="max-w-prose">
        <Copy />
      </div>
      <AdSlot slot="content" format="wide" reservedHeight={250} />
      <FaqSection faqs={faqs} />
      <section aria-labelledby="related" className="mt-12">
        <h2 id="related" className="mb-4 text-2xl font-bold">
          Related tools
        </h2>
        <ToolList tools={related.flatMap((id) => getTool(id) ?? [])} />
      </section>
    </article>
  );
}
