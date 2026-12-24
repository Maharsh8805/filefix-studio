import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PresetWorkspace } from '@/components/formready/preset-workspace';
import { Breadcrumbs } from '@/components/layout/breadcrumbs';
import { PrivacyLine } from '@/components/layout/privacy-line';
import { workspaceProps } from '@/components/tool-shell/workspace-props';
import { findPreset, presetPath, presets } from '@/config/presets';
import type { Preset } from '@/config/presets/schema';
import { CONTACT_EMAIL, MODES } from '@/config/site';
import { buildMetadata } from '@/lib/metadata';
import { PRESETS_PATH } from '@/lib/navigation';
import {
  describeDimensions,
  describeSize,
  kindName,
  requirementsFor,
  toolFor,
} from '@/lib/requirements';
import { allTools } from '@/tools/registry';

export const dynamicParams = false;

export const generateStaticParams = () => presets.map(({ id }) => ({ preset: id }));

type Props = PageProps<'/formready/presets/[preset]'>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const preset = findPreset((await params).preset);
  if (!preset) return {};
  return buildMetadata({
    title: `${preset.name} Photo Size`,
    description: `Prepare files for ${preset.name}: size, dimensions and format filled in, then checked before you download.`,
    path: presetPath(preset),
    noindex: !preset.verified,
  });
}

function workspacesFor(preset: Preset) {
  return preset.documents.map((document) => {
    const { toolId, settings } = toolFor(document);
    const tool = allTools.find((candidate) => candidate.id === toolId)!;
    return { label: document.label, workspace: workspaceProps(tool, settings) };
  });
}

function reportLink(preset: Preset) {
  if (!CONTACT_EMAIL) return '/contact';
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Problem with the ${preset.name} preset`)}`;
}

export default async function PresetPage({ params }: Props) {
  const preset = findPreset((await params).preset);
  if (!preset) notFound();
  const verifiedOn = new Date(preset.lastVerified).toLocaleDateString('en-GB', {
    dateStyle: 'long',
    timeZone: 'UTC',
  });

  return (
    <article>
      <Breadcrumbs
        crumbs={[
          { name: MODES.formready.name, path: MODES.formready.homeUrl },
          { name: 'Presets', path: PRESETS_PATH },
          { name: preset.name, path: presetPath(preset) },
        ]}
      />
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
        Photo and document size for {preset.name}
      </h1>
      {!preset.verified && (
        <p
          role="note"
          className="mt-5 rounded-xl border-2 border-amber-600 bg-amber-50 p-4 font-semibold text-amber-950 dark:bg-amber-950 dark:text-amber-100"
        >
          Not yet verified — check the official notice
        </p>
      )}

      <section aria-labelledby="requirements" className="mt-8">
        <h2 id="requirements" className="text-2xl font-bold">
          Requirements
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {preset.documents.map((document) => {
            const { formats } = requirementsFor(document);
            const rows = [
              ['Format', formats.map(kindName).join(' or ')],
              ['File size', describeSize(document)],
              ['Dimensions', describeDimensions(document)],
              ['Background', document.background],
            ];
            return (
              <div key={document.label} className="rounded-xl border p-5">
                <h3 className="font-semibold">{document.label}</h3>
                <dl className="mt-2 space-y-1 text-sm">
                  {rows.map(
                    ([name, value]) =>
                      value && (
                        <div key={name} className="flex justify-between gap-4">
                          <dt className="text-muted-foreground">{name}</dt>
                          <dd className="text-right font-medium first-letter:uppercase">{value}</dd>
                        </div>
                      ),
                  )}
                </dl>
                {document.notes && <p className="mt-3 text-sm">{document.notes}</p>}
              </div>
            );
          })}
        </div>
        <p className="mt-4 max-w-prose">
          <strong>Always confirm with the latest official notification.</strong>{' '}
          {preset.verified ? (
            <>
              These values were last checked on {verifiedOn} against the{' '}
              <a href={preset.sourceUrl} rel="noopener" className="text-primary underline">
                official source
              </a>
              .
            </>
          ) : (
            <>
              These values haven’t been checked against an{' '}
              <a href={preset.sourceUrl} rel="noopener nofollow" className="text-primary underline">
                official source
              </a>
              .
            </>
          )}{' '}
          <Link href={reportLink(preset)} className="text-primary underline">
            Report a problem
          </Link>
        </p>
      </section>

      <div className="mt-10">
        <PresetWorkspace presetId={preset.id} documents={workspacesFor(preset)} />
        <div className="mt-4">
          <PrivacyLine />
        </div>
        <p className="mt-4 max-w-prose">
          Does your notice say something different? You can change any limit after choosing a file.
        </p>
      </div>
    </article>
  );
}
