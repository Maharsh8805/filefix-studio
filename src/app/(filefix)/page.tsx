import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { FileArt } from '@/components/art/file-art';
import { FormArt } from '@/components/art/form-art';
import { PresetList } from '@/components/formready/preset-list';
import { FileFinder, type ToolChoice } from '@/components/home/file-finder';
import { ToolSearch } from '@/components/home/tool-search';
import { ContinueToFormReady } from '@/components/layout/continue-to-formready';
import { PrivacyLine } from '@/components/layout/privacy-line';
import { GuideList } from '@/components/seo/guide-list';
import { JsonLd } from '@/components/seo/json-ld';
import { ToolIcon } from '@/components/tool-shell/tool-icon';
import { Button } from '@/components/ui/button';
import { OPTIMIZE_PATH } from '@/config/destinations';
import { presets } from '@/config/presets';
import { IS_PREVIEW, MODES } from '@/config/site';
import { GUIDES_PATH, allGuides } from '@/content/guides';
import type { FileGroup } from '@/engines/shared/detect';
import { organizationJsonLd, websiteJsonLd } from '@/lib/json-ld';
import { buildMetadata } from '@/lib/metadata';
import { TOOLS_PATH } from '@/lib/navigation';
import {
  CATEGORIES,
  CATEGORY_IDS,
  getTool,
  toolPath,
  toolsInCategory,
  visibleTools,
} from '@/tools/registry';
import { searchIndex } from '@/tools/search-index';

export const metadata = buildMetadata({
  title: 'FileFix Studio: Free Private File Tools',
  absoluteTitle: true,
  description:
    'Free tools for images, video, audio and PDFs that run in your browser. No sign-up, and your files never leave your device.',
  path: '/',
});

/** One type that every tool for that kind of file accepts. */
const GROUP_TYPES: Record<FileGroup, string> = {
  image: 'image/jpeg',
  pdf: 'application/pdf',
  video: 'video/mp4',
  audio: 'audio/mpeg',
};

const SUGGESTIONS = [
  { label: 'Photo under 50 KB', href: '/image/compress-to-50kb' },
  { label: 'HEIC to JPG', href: '/image/convert' },
  { label: 'Join PDFs', href: '/pdf/merge' },
  { label: 'PDF under 200 KB', href: '/pdf/compress-to-200kb' },
  { label: 'MP3 from a video', href: '/video/to-mp3' },
];
const SHOWN_ON_PHONES = 5;
const FORM_STARTERS = ['formready-photo-size', 'formready-signature', 'formready-pdf-size'];

const PROMISES = [
  {
    title: 'It hits the number you type',
    text: 'Ask for 50 KB and you get the best quality that fits under 50 KB. The result shows the real size before you download.',
  },
  {
    title: 'It takes a whole folder at once',
    text: 'Most tools accept many files together and hand them back in one ZIP. If one file is broken, the rest still finish.',
  },
  {
    title: 'It doesn’t ask who you are',
    text: 'There’s no account, no email box and no watermark on what you make.',
  },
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

export default async function HomePage() {
  const choices = Object.fromEntries(
    Object.entries(GROUP_TYPES).map(([group, type]) => [group, choicesFor(type)]),
  ) as Record<FileGroup, ToolChoice[]>;
  const accepts = [...new Set(visibleTools.flatMap((tool) => tool.accepts))];
  // Made-up placeholders aren't worth showing to visitors on this page.
  const showPresets = IS_PREVIEW || presets.some((preset) => preset.verified);

  return (
    <>
      <JsonLd data={organizationJsonLd()} />
      <JsonLd data={websiteJsonLd()} />

      <div className="min-h-6">
        <ContinueToFormReady />
      </div>
      <div className="mt-2 grid items-center gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-14">
        <div>
          <h1 className="text-[2.6rem] leading-[1.05] font-extrabold tracking-[-0.012em] sm:text-6xl sm:leading-[1.02]">
            Free file tools for when a website says <span className="marker">“file too large”</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted-foreground">
            Shrink it, convert it, trim it or join it. Your own device does the work on your images,
            videos, sound and PDFs, so nothing is uploaded.
          </p>
          <div className="mt-7 max-w-xl">
            <ToolSearch items={searchIndex(await allGuides())} suggestions={SUGGESTIONS} />
          </div>
        </div>
        <div>
          <p
            aria-hidden
            className="mb-2 flex items-end justify-center gap-2 font-note text-xl leading-tight text-primary"
          >
            Not sure which? Drop it here
            <svg viewBox="0 0 44 40" fill="none" className="h-9 w-10 translate-y-2">
              <path
                d="M3 9c16-8 31-2 32 24M26 25l9 9 7-11"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </p>
          <FileFinder
            accepts={accepts}
            choices={choices}
            art={<FileArt kinds={['image', 'pdf', 'video', 'audio']} />}
            hint="Any image, video, audio file or PDF. We’ll show you what you can do with it."
          />
          <div className="mt-3">
            <PrivacyLine />
          </div>
        </div>
      </div>

      <section aria-labelledby="tools" className="mt-20">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h2 id="tools" className="text-3xl font-bold">
            What are you fixing?
          </h2>
          <Link href={TOOLS_PATH} className="py-2 font-semibold text-primary underline">
            See all {visibleTools.length} tools
          </Link>
        </div>
        <div className="mt-5 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORY_IDS.map((id) => {
            const tools = toolsInCategory(id);
            return (
              <div key={id} data-kind={id} className="border-t-4 border-kind pt-3">
                <h3 className="text-xl font-bold">
                  <Link href={`/${id}`} className="underline-offset-4 hover:underline">
                    {CATEGORIES[id].name}
                  </Link>
                </h3>
                <ul className="mt-2">
                  {tools.map((tool, index) => (
                    <li key={tool.id} className={index < SHOWN_ON_PHONES ? '' : 'max-sm:hidden'}>
                      <Link
                        href={toolPath(tool)}
                        className="group flex min-h-12 items-center gap-3 rounded-lg py-1.5"
                      >
                        <ToolIcon tool={tool} small />
                        <span className="font-medium underline-offset-4 group-hover:underline">
                          {tool.name}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
                {tools.length > SHOWN_ON_PHONES && (
                  <Link
                    href={`/${id}`}
                    className="mt-1 inline-block py-2 text-sm font-semibold text-kind underline sm:hidden"
                  >
                    {tools.length - SHOWN_ON_PHONES} more in {CATEGORIES[id].name}
                  </Link>
                )}
              </div>
            );
          })}
        </div>
        <p className="mt-8">
          Know where the file is going?{' '}
          <Link href={OPTIMIZE_PATH} className="font-semibold text-primary underline">
            Tell the Optimizer
          </Link>{' '}
          and it picks the settings for WhatsApp, email, a website and more.
        </p>
      </section>

      <section
        aria-labelledby="formready"
        data-mode="formready"
        className="mt-20 grid items-center gap-x-12 gap-y-6 rounded-xl squared-paper p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_20rem]"
      >
        <div>
          <h2 id="formready" className="text-3xl font-bold sm:text-4xl">
            Filling in an application form?
          </h2>
          <p className="mt-3 mb-6 max-w-prose text-lg">
            One portal wants an exact number of KB, the next wants centimetres. Type in what your
            notice asks for. FormReady makes each file match, then checks it before you submit.
          </p>
          {showPresets ? (
            <PresetList />
          ) : (
            <ul className="space-y-1">
              {toolsById(FORM_STARTERS).map((tool) => (
                <li key={tool.id}>
                  <Link
                    href={toolPath(tool)}
                    className="group inline-flex min-h-12 items-center gap-3 py-1.5"
                  >
                    <ToolIcon tool={tool} small />
                    <span className="font-medium underline-offset-4 group-hover:underline">
                      {tool.name}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Button asChild className="mt-6 h-13 px-7 text-base">
            <Link href={MODES.formready.homeUrl}>
              Open FormReady <ArrowRight aria-hidden />
            </Link>
          </Button>
        </div>
        <FormArt className="mx-auto w-full max-w-80" />
      </section>

      <section aria-labelledby="why" className="mt-20 grid gap-x-14 gap-y-8 lg:grid-cols-2">
        <div>
          <h2 id="why" className="text-3xl font-bold">
            Your file never leaves your device
          </h2>
          <p className="mt-4 max-w-prose text-lg text-muted-foreground">
            Most online file tools send your file to a server and ask you to trust them with it.
            Here the tool comes to your browser instead, and your file stays where it is.
          </p>
          <p className="mt-4 max-w-prose text-lg">
            <span className="marker font-semibold">Don’t take our word for it.</span> Compress one
            image, then switch off your internet and compress another. It still works.
          </p>
        </div>
        <dl className="divide-y border-y">
          {PROMISES.map((promise) => (
            <div key={promise.title} className="py-4">
              <dt className="font-heading text-xl font-bold">{promise.title}</dt>
              <dd className="mt-1 text-muted-foreground">{promise.text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="guides" className="mt-20">
        <h2 id="guides" className="mb-4 text-3xl font-bold">
          <Link href={GUIDES_PATH} className="underline-offset-4 hover:underline">
            Short guides
          </Link>
        </h2>
        <GuideList guides={await allGuides()} />
      </section>
    </>
  );
}
