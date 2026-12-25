import { Shopkeeper } from '@/components/art/shopkeeper';
import { Signboard } from '@/components/layout/signboard';
import { GuideShelf } from '@/components/seo/guide-list';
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
      <Signboard
        title="Guides"
        lead="Step-by-step help with the file problems that hold people up."
        crumbs={[
          { name: MODES.filefix.name, path: '/' },
          { name: 'Guides', path: GUIDES_PATH },
        ]}
        art={<Shopkeeper className="-mb-10 sm:-mb-12" />}
      />
      <GuideShelf guides={await allGuides()} />
    </>
  );
}
