import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AdSlot } from '@/components/ads/ad-slot';
import { ParcelArt } from '@/components/art/parcel-art';
import { PrivacyLine } from '@/components/layout/privacy-line';
import { OnBoard, Signboard } from '@/components/layout/signboard';
import { FaqSection } from '@/components/seo/faq-section';
import { JsonLd } from '@/components/seo/json-ld';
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
      <Signboard
        title={seo.h1}
        lead={seo.description}
        overlap
        art={<ParcelArt to={name} />}
        crumbs={[
          { name: MODES.filefix.name, path: '/' },
          { name: 'Optimizer', path: OPTIMIZE_PATH },
          { name, path },
        ]}
      />
      <OnBoard>
        <ToolWorkspace {...optimizerProps(destination)} />
      </OnBoard>
      <div className="mt-4">
        <PrivacyLine />
      </div>

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-x-16">
        <section
          aria-labelledby="settings-used"
          className="mt-12 self-start rounded-3xl p-6 panel sm:p-8 lg:order-last"
        >
          <h2 id="settings-used" className="painted text-4xl">
            What we’ll set
          </h2>
          {uses.map((use) => (
            <div key={use.id} className="mt-5">
              {uses.length > 1 && <h3 className="text-xl font-extrabold">{use.label}</h3>}
              <dl className="mt-1 divide-y-2 divide-current/20">
                {describeUse(use).map(({ type, text }) => (
                  <div key={type} className="py-2.5">
                    <dt className="text-lg font-bold">{type}</dt>
                    <dd>{text}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
          <p className="mt-5 border-t-2 border-current/20 pt-4">
            {!verified && <strong>These are our suggestions, not official limits. </strong>}
            Limits change, and can depend on your account or device.{' '}
            <a href={sourceUrl} rel="noopener" className="font-semibold underline">
              See the official information
            </a>
            {verified && lastVerified && `, last checked on ${lastVerified}`}.
          </p>
        </section>
        <div className="max-w-prose">
          <Copy />
        </div>
      </div>
      <AdSlot slot="content" format="wide" reservedHeight={250} />
      <FaqSection faqs={faqs} />
      <section aria-labelledby="related" className="mt-12">
        <h2 id="related" className="mb-4 text-3xl font-extrabold">
          Related tools
        </h2>
        <ToolList tools={related.flatMap((id) => getTool(id) ?? [])} />
      </section>
    </article>
  );
}
