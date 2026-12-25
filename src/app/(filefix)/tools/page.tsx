import { allGuides } from '@/content/guides';
import { ToolSearch } from '@/components/home/tool-search';
import { Breadcrumbs } from '@/components/layout/breadcrumbs';
import { PrivacyLine } from '@/components/layout/privacy-line';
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
      <Breadcrumbs
        crumbs={[
          { name: MODES.filefix.name, path: '/' },
          { name: 'All tools', path: TOOLS_PATH },
        ]}
      />
      <h1 className="text-4xl font-extrabold tracking-[-0.012em] sm:text-5xl">
        All {visibleTools.length} file tools
      </h1>
      <div className="mt-6 max-w-2xl">
        <ToolSearch
          items={searchIndex(await allGuides())}
          suggestions={SECTIONS.map(({ id, name }) => ({ label: name, href: `#${id}` }))}
        />
      </div>
      {SECTIONS.map(({ id, name }) => (
        <section key={id} aria-labelledby={id} className="mt-12">
          <h2 id={id} className="mb-4 scroll-mt-6 text-3xl font-bold">
            {name}
          </h2>
          <ToolList tools={toolsInCategory(id)} />
        </section>
      ))}
      <div className="mt-10">
        <PrivacyLine />
      </div>
    </>
  );
}
