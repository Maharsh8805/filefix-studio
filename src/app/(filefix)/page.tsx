import { ArrowRight, Check } from 'lucide-react';
import Link from 'next/link';
import { FormArt } from '@/components/art/form-art';
import { KindArt } from '@/components/art/kind-art';
import { Shopkeeper } from '@/components/art/shopkeeper';
import { PresetList } from '@/components/formready/preset-list';
import { FileFinder, type ToolChoice } from '@/components/home/file-finder';
import { ToolSearch } from '@/components/home/tool-search';
import { ContinueToFormReady } from '@/components/layout/continue-to-formready';
import { PrivacyLine } from '@/components/layout/privacy-line';
import { GuideShelf } from '@/components/seo/guide-list';
import { JsonLd } from '@/components/seo/json-ld';
import { ToolGlyph } from '@/components/tool-shell/tool-icon';
import { OPTIMIZE_PATH } from '@/config/destinations';
import { presets } from '@/config/presets';
import { IS_PREVIEW, MODES } from '@/config/site';
import { GUIDES_PATH, allGuides } from '@/content/guides';
import type { FileGroup } from '@/engines/shared/detect';
import { organizationJsonLd, websiteJsonLd } from '@/lib/json-ld';
import { buildMetadata } from '@/lib/metadata';
import { TOOLS_PATH } from '@/lib/navigation';
import { CATEGORIES, getTool, toolPath, toolsInCategory, visibleTools } from '@/tools/registry';
import { searchIndex } from '@/tools/search-index';

/** Panels of a similar length side by side. */
const PANELS = ['image', 'pdf', 'video', 'audio'] as const;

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
  { label: 'HEIC to JPG', href: '/image/heic-to-jpg' },
  { label: 'Join PDFs', href: '/pdf/merge' },
  { label: 'PDF under 200 KB', href: '/pdf/compress-to-200kb' },
  { label: 'MP3 from a video', href: '/video/to-mp3' },
];
const FORM_STARTERS = ['formready-photo-size', 'formready-signature', 'formready-pdf-size'];

const PROMISES = [
  {
    title: 'It hits the number you type',
    kind: 'image',
    text: 'Ask for 50 KB and you get the best quality that fits under 50 KB. The result shows the real size before you download.',
  },
  {
    title: 'It takes a whole folder at once',
    kind: 'video',
    text: 'Most tools accept many files together and hand them back in one ZIP. If one file is broken, the rest still finish.',
  },
  {
    title: 'It doesn’t ask who you are',
    kind: 'audio',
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

      <div className="-mt-8 pt-10 pb-12 field sm:-mt-12 sm:pb-16">
        <div className="min-h-7">
          <ContinueToFormReady />
        </div>
        <div className="mt-2 grid items-end gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <div className="lg:self-start">
            <h1 className="painted text-[2.5rem] sm:text-[4.1rem]">
              Free file tools for when a website says{' '}
              <span className="plate">“file too large”</span>
            </h1>
            <p className="mt-5 max-w-xl text-xl">
              Shrink it, convert it, trim it or join it. Your own device does the work, so nothing
              is uploaded.
            </p>
            <div className="mt-6 max-w-xl">
              <ToolSearch items={searchIndex(await allGuides())} suggestions={SUGGESTIONS} />
            </div>
          </div>
          <div className="counter">
            <div aria-hidden className="relative flex items-end justify-end">
              <p className="relative mr-1 mb-14 max-w-44 flex-1 rounded-2xl px-4 py-3 text-lg leading-snug font-bold on-paper sm:mr-3 sm:mb-20 sm:max-w-56 sm:text-xl">
                <span className="ask">Not sure which tool? Hand it to me.</span>
                <span className="got-it">Got it. Here’s what I can do.</span>
                <svg viewBox="0 0 30 24" className="absolute right-3 -bottom-4 h-6 w-8">
                  <path d="M0 0h22c-1 9 2 16 8 23C16 21 5 14 0 0Z" fill="var(--paper)" />
                </svg>
              </p>
              <Shopkeeper className="relative z-10 -mb-1 w-44 shrink-0 sm:mr-6 sm:w-64" />
            </div>
            <FileFinder
              accepts={accepts}
              choices={choices}
              hint="Any image, video, audio file or PDF. We’ll show you what you can do with it."
            />
            <div className="mt-4">
              <PrivacyLine />
            </div>
          </div>
        </div>
      </div>

      <section aria-labelledby="tools" className="mt-16">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <h2 id="tools" className="painted text-4xl on-page sm:text-5xl">
            What are you fixing?
          </h2>
          <Link href={TOOLS_PATH} className="py-2 text-lg font-bold text-primary underline">
            See all {visibleTools.length} tools
          </Link>
        </div>
        <div className="mt-7 grid gap-5 lg:grid-cols-2">
          {PANELS.map((id) => (
            <div key={id} data-kind={id} className="rounded-3xl p-6 panel sm:p-8">
              <div className="flex items-center justify-between gap-4">
                <h3 className="painted text-3xl min-[375px]:text-4xl sm:text-5xl">
                  <Link href={`/${id}`} className="decoration-4 underline-offset-8 hover:underline">
                    {CATEGORIES[id].name}
                  </Link>
                </h3>
                <KindArt kind={id} className="-my-2 w-24 shrink-0 min-[375px]:w-32 sm:w-40" />
              </div>
              <ul className="mt-4 grid gap-x-6 min-[420px]:grid-cols-2">
                {toolsInCategory(id).map((tool) => (
                  <li key={tool.id}>
                    <Link
                      href={toolPath(tool)}
                      className="group flex min-h-12 items-center gap-3 text-lg leading-tight font-semibold"
                    >
                      <ToolGlyph id={tool.id} className="size-5 shrink-0" />
                      <span className="decoration-2 underline-offset-4 group-hover:underline">
                        {tool.name}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-7 text-lg">
          Know where the file is going?{' '}
          <Link href={OPTIMIZE_PATH} className="font-bold text-primary underline">
            Tell the Optimizer
          </Link>{' '}
          and it picks the settings for WhatsApp, email, a website and more.
        </p>
      </section>

      <section
        aria-labelledby="formready"
        data-mode="formready"
        className="mt-20 grid items-center gap-x-14 gap-y-8 py-14 field lg:grid-cols-[minmax(0,1fr)_23rem]"
      >
        <div>
          <h2 id="formready" className="painted text-[2.35rem] sm:text-6xl">
            Filling in an application form?
          </h2>
          <p className="mt-5 max-w-prose text-xl">
            One portal wants an exact number of KB, the next wants centimetres. Type in what your
            notice asks for. FormReady makes each file match, then checks it before you submit.
          </p>
          {showPresets ? (
            <div className="mt-6">
              <PresetList />
            </div>
          ) : (
            <ul className="mt-5 flex flex-wrap gap-x-8">
              {toolsById(FORM_STARTERS).map((tool) => (
                <li key={tool.id}>
                  <Link
                    href={toolPath(tool)}
                    className="group inline-flex min-h-12 items-center gap-3 text-lg font-semibold"
                  >
                    <ToolGlyph id={tool.id} className="size-5" />
                    <span className="decoration-2 underline-offset-4 group-hover:underline">
                      {tool.name}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link
            href={MODES.formready.homeUrl}
            className="mt-7 inline-flex h-14 press items-center gap-2 rounded-xl bg-letters px-8 text-xl font-bold text-[#0a3a20]"
          >
            Open FormReady <ArrowRight aria-hidden className="size-5" />
          </Link>
        </div>
        <FormArt className="mx-auto w-full max-w-92" />
      </section>

      <section aria-labelledby="why" className="mt-20 grid gap-x-16 gap-y-10 lg:grid-cols-2">
        <div>
          <h2 id="why" className="painted text-4xl on-page sm:text-5xl">
            Your file never leaves your device
          </h2>
          <p className="mt-6 max-w-prose text-xl">
            Most online file tools send your file to a server and ask you to trust them with it.
            Here the tool comes to your browser instead, and your file stays where it is.
          </p>
          <p className="mt-5 max-w-prose rounded-2xl bg-[#ffc629] p-5 text-xl text-[#1c1f3a]">
            <strong>Don’t take our word for it.</strong> Compress one image, then switch off your
            internet and compress another. It still works.
          </p>
        </div>
        <ul className="space-y-7 self-center">
          {PROMISES.map(({ title, text, kind }) => (
            <li key={title} data-kind={kind} className="flex gap-5">
              <span aria-hidden className="mt-1 grid size-12 shrink-0 place-items-center dab">
                <Check strokeWidth={3.5} className="size-6" />
              </span>
              <div>
                <h3 className="text-2xl font-extrabold">{title}</h3>
                <p className="mt-1 text-lg text-muted-foreground">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="guides" className="mt-20">
        <h2 id="guides" className="mb-7 painted text-4xl on-page sm:text-5xl">
          <Link href={GUIDES_PATH} className="decoration-4 underline-offset-8 hover:underline">
            Short guides
          </Link>
        </h2>
        <GuideShelf guides={await allGuides()} />
      </section>
    </>
  );
}
