import { allGuides } from '@/content/guides';
import { KindArt } from '@/components/art/kind-art';
import { ToolSearch } from '@/components/home/tool-search';
import { PrivacyLine } from '@/components/layout/privacy-line';
import { Signboard } from '@/components/layout/signboard';
import { ToolList } from '@/components/tool-shell/tool-list';
import { MODES } from '@/config/site';
import { buildMetadata } from '@/lib/metadata';
import { TOOLS_PATH } from '@/lib/navigation';
import { CATEGORIES, CATEGORY_IDS, toolsInCategory, visibleTools } from '@/tools/registry';
import { searchIndex } from '@/tools/search-index';

export const metadata = buildMetadata({
  title: 'All File Tools',
  description:
    'Every free tool in one list: images, video, audio, PDFs and application forms. Search by what you need to do.',
  path: TOOLS_PATH,
});

const SECTIONS = [
  ...CATEGORY_IDS.map((id) => ({ id, name: CATEGORIES[id].name })),
  { id: 'formready' as const, name: 'Application forms' },
];

export default async function AllToolsPage() {
  return (
    <>
      <Signboard
        title={`All ${visibleTools.length} file tools`}
        crumbs={[
          { name: MODES.filefix.name, path: '/' },
          { name: 'All tools', path: TOOLS_PATH },
        ]}
      >
        <div className="mt-6 max-w-2xl">
          <ToolSearch
            items={searchIndex(await allGuides())}
            suggestions={SECTIONS.map(({ id, name }) => ({ label: name, href: `#${id}` }))}
          />
        </div>
      </Signboard>
      {SECTIONS.map(({ id, name }) => (
        <section
          key={id}
          aria-labelledby={id}
          data-kind={id === 'formready' ? 'form' : id}
          className="kind-page mt-12"
        >
          <div className="flex items-center gap-4 rounded-2xl px-5 py-3 panel">
            <KindArt kind={id === 'formready' ? 'form' : id} className="h-16 w-20 shrink-0" />
            <h2 id={id} className="min-w-0 scroll-mt-10 painted text-[1.7rem] sm:text-4xl">
              {name}
            </h2>
          </div>
          <ToolList tools={toolsInCategory(id)} />
        </section>
      ))}
      <div className="mt-10">
        <PrivacyLine />
      </div>
    </>
  );
}
