import Link from 'next/link';
import { guidePath, type Guide } from '@/content/guides';
import { kindOf } from '@/tools/kind';
import { getTool } from '@/tools/registry';

export const kindFor = ({ meta }: Pick<Guide, 'meta'>) =>
  kindOf(getTool(meta.tools[0]!) ?? { category: 'formready' });

/** For the side of a page. */
export function GuideLinks({ guides }: { guides: Guide[] }) {
  return (
    <ul>
      {guides.map(({ slug, meta }) => (
        <li key={slug} className="border-b-2 py-4">
          <Link href={guidePath(slug)} className="text-lg font-bold text-primary underline">
            {meta.h1}
          </Link>
          <p className="mt-1 text-muted-foreground">{meta.description}</p>
        </li>
      ))}
    </ul>
  );
}

/** A school notebook: a paper cover, a cloth spine and a name label. */
function Notebook({ guide }: { guide: Guide }) {
  return (
    <Link
      href={guidePath(guide.slug)}
      className="group flex h-full rounded-l-md rounded-r-2xl border-l-[18px] border-letters p-5 panel sm:p-6"
    >
      <span className="flex w-full flex-col justify-center rounded-md border-2 border-kind px-4 py-5 on-paper outline-4 outline-paper">
        <span className="block text-xl leading-tight font-bold underline-offset-4 group-hover:underline">
          {guide.meta.h1}
        </span>
        <span className="mt-2 block text-muted-foreground">{guide.meta.description}</span>
      </span>
    </Link>
  );
}

/** Notebooks one above another, for a narrow column. */
export function GuideStack({ guides }: { guides: Guide[] }) {
  return (
    <ul className="space-y-5">
      {guides.map((guide) => (
        <li key={guide.slug} data-kind={kindFor(guide)}>
          <Notebook guide={guide} />
        </li>
      ))}
    </ul>
  );
}

/** Notebooks side by side. */
export function GuideShelf({ guides }: { guides: Guide[] }) {
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-6">
      {guides.map((guide, index) => (
        <li
          key={guide.slug}
          data-kind={kindFor(guide)}
          // Rows of three. Two wide ones come first when that fills the shelf.
          className={guides.length % 3 === 2 && index < 2 ? 'lg:col-span-3' : 'lg:col-span-2'}
        >
          <Notebook guide={guide} />
        </li>
      ))}
    </ul>
  );
}
