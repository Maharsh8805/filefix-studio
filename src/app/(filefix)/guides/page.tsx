import { Breadcrumbs } from '@/components/layout/breadcrumbs';
import { GuideList } from '@/components/seo/guide-list';
import { MODES } from '@/config/site';
import { GUIDES_PATH, allGuides } from '@/content/guides';
import { buildMetadata } from '@/lib/metadata';

export const metadata = buildMetadata({
  title: 'File Size and Format Guides',
  description:
    'Step-by-step help with file sizes and formats, from exam form photos and signatures to videos that won’t send.',
  path: GUIDES_PATH,
});

export default async function GuidesPage() {
  return (
    <>
      <Breadcrumbs
        crumbs={[
          { name: MODES.filefix.name, path: '/' },
          { name: 'Guides', path: GUIDES_PATH },
        ]}
      />
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Guides</h1>
      <p className="mt-3 mb-8 max-w-prose text-lg text-muted-foreground">
        Step-by-step help with the file problems that hold people up.
      </p>
      <GuideList guides={await allGuides()} />
    </>
  );
}
