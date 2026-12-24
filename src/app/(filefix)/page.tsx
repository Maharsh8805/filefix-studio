import {
  ArrowRight,
  AudioLines,
  Clapperboard,
  ClipboardCheck,
  FileText,
  Image as ImageIcon,
  SlidersHorizontal,
} from 'lucide-react';
import Link from 'next/link';
import { PresetList } from '@/components/formready/preset-list';
import { FileFinder, type ToolChoice } from '@/components/home/file-finder';
import { ContinueToFormReady } from '@/components/layout/continue-to-formready';
import { PrivacyLine } from '@/components/layout/privacy-line';
import { GuideList } from '@/components/seo/guide-list';
import { JsonLd } from '@/components/seo/json-ld';
import { ToolList } from '@/components/tool-shell/tool-list';
import { Button } from '@/components/ui/button';
import { OPTIMIZE_PATH, destinations } from '@/config/destinations';
import { presets } from '@/config/presets';
import { IS_PREVIEW, MODES } from '@/config/site';
import { GUIDES_PATH, allGuides } from '@/content/guides';
import type { FileGroup } from '@/engines/shared/detect';
import { organizationJsonLd, websiteJsonLd } from '@/lib/json-ld';
import { buildMetadata } from '@/lib/metadata';
import {
  CATEGORIES,
  CATEGORY_IDS,
  getTool,
  toolPath,
  toolsInCategory,
  visibleTools,
} from '@/tools/registry';

export const metadata = buildMetadata({
  title: 'FileFix Studio: Free Private File Tools',
  absoluteTitle: true,
  description:
    'Free tools for images, video, audio and PDFs that run in your browser. No sign-up, and your files never leave your device.',
  path: '/',
});

const ICONS = { image: ImageIcon, video: Clapperboard, audio: AudioLines, pdf: FileText };

/** One type that every tool for that kind of file accepts. */
const GROUP_TYPES: Record<FileGroup, string> = {
  image: 'image/jpeg',
  pdf: 'application/pdf',
  video: 'video/mp4',
  audio: 'audio/mpeg',
};

const STARTERS = [
  'image-compress',
  'pdf-compress',
  'video-compress',
  'image-convert',
  'pdf-merge',
  'video-to-mp3',
];
const FORM_STARTERS = ['formready-photo-size', 'formready-signature', 'formready-pdf-size'];

const PROMISES = [
  { title: 'Easy', text: 'Choose a file, select Start and download. There’s no account to make.' },
  { title: 'Exact sizes', text: 'Set a target in KB or MB and see whether the result meets it.' },
  { title: 'Batches', text: 'Process many files in one go, then download them as a ZIP.' },
  { title: 'Private', text: 'Your own device does the work, so your files are never uploaded.' },
];

const choicesFor = (type: string): ToolChoice[] =>
  visibleTools
    .filter((tool) => tool.status !== 'hidden' && tool.accepts.includes(type))
    .map((tool) => ({
      name: tool.name,
      href: toolPath(tool),
      mode: tool.mode,
      multiple: tool.multiple,
    }));

const toolsById = (ids: string[]) => ids.flatMap((id) => getTool(id) ?? []);
const countTools = (count: number) => `${count} ${count === 1 ? 'tool' : 'tools'}`;

export default async function HomePage() {
  const choices = Object.fromEntries(
    Object.entries(GROUP_TYPES).map(([group, type]) => [group, choicesFor(type)]),
  ) as Record<FileGroup, ToolChoice[]>;
  const accepts = [...new Set(visibleTools.flatMap((tool) => tool.accepts))];
  // Made-up placeholders aren't worth showing to visitors on this page.
  const showPresets = IS_PREVIEW || presets.some((preset) => preset.verified);

  const cards = [
    ...CATEGORY_IDS.map((id) => ({
      name: CATEGORIES[id].name,
      summary: CATEGORIES[id].summary,
      Icon: ICONS[id],
      href: `/${id}`,
      count: countTools(toolsInCategory(id).length),
    })),
    {
      name: MODES.formready.name,
      summary: 'Photos, signatures and documents for application forms.',
      Icon: ClipboardCheck,
      href: MODES.formready.homeUrl,
      count: countTools(toolsInCategory('formready').length),
    },
    {
      name: 'Optimizer',
      summary: 'Say where a file is going, and get settings to match.',
      Icon: SlidersHorizontal,
      href: OPTIMIZE_PATH,
      count: `${destinations.length} destinations`,
    },
  ];

  return (
    <>
      <JsonLd data={organizationJsonLd()} />
      <JsonLd data={websiteJsonLd()} />

      <div className="min-h-6">
        <ContinueToFormReady />
      </div>
      <div className="mt-2 grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
        <div>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            Free file tools that run on your device
          </h1>
          <p className="mt-4 text-lg font-semibold text-primary">{MODES.filefix.tagline}</p>
          <p className="mt-2 max-w-prose text-lg text-muted-foreground">
            Fix images, video, audio and PDFs in your browser, with nothing to install and nothing
            uploaded.
          </p>
        </div>
        <div>
          <FileFinder
            accepts={accepts}
            choices={choices}
            hint="Any image, video, audio file or PDF. We’ll show you what you can do with it."
          />
          <div className="mt-3">
            <PrivacyLine />
          </div>
        </div>
      </div>

      <section aria-labelledby="categories" className="mt-14">
        <h2 id="categories" className="text-2xl font-bold">
          Choose a file type
        </h2>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map(({ name, summary, Icon, href, count }) => {
            const body = (
              <>
                <Icon aria-hidden className="mt-1 size-6 shrink-0 text-primary" />
                <span>
                  <span className="block text-lg font-semibold">{name}</span>
                  <span className="mt-1 block text-muted-foreground">{summary}</span>
                  <span className="mt-3 block text-sm font-medium">{count}</span>
                </span>
              </>
            );
            return (
              <li key={name}>
                <Link
                  href={href}
                  className="flex h-full gap-4 rounded-xl border p-5 transition-colors hover:border-primary"
                >
                  {body}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="starters" className="mt-14">
        <h2 id="starters" className="mb-4 text-2xl font-bold">
          Good places to start
        </h2>
        <ToolList tools={toolsById(STARTERS)} />
      </section>

      <section
        aria-labelledby="formready"
        data-mode="formready"
        className="mt-14 rounded-2xl bg-primary-soft p-6 sm:p-8"
      >
        <h2 id="formready" className="text-2xl font-bold">
          Filling in an application form?
        </h2>
        <p className="mt-2 mb-5 max-w-prose">
          FormReady gets photos, signatures and documents to the exact size, dimensions and format a
          portal asks for. Enter the limits from your notice, and it checks the finished file
          against them.
        </p>
        {showPresets ? <PresetList /> : <ToolList tools={toolsById(FORM_STARTERS)} />}
        <Button asChild className="mt-5">
          <Link href={MODES.formready.homeUrl}>
            Open FormReady <ArrowRight aria-hidden />
          </Link>
        </Button>
      </section>

      <section aria-labelledby="why" className="mt-14">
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

      <section aria-labelledby="guides" className="mt-14">
        <h2 id="guides" className="mb-4 text-2xl font-bold">
          <Link href={GUIDES_PATH} className="underline-offset-4 hover:underline">
            Guides
          </Link>
        </h2>
        <GuideList guides={await allGuides()} />
      </section>
    </>
  );
}
