import Link from 'next/link';
import { guidePath, type Guide } from '@/content/guides';

export function GuideList({ guides }: { guides: Guide[] }) {
  return (
    <ul className="grid gap-x-8 sm:grid-cols-2">
      {guides.map(({ slug, meta }) => (
        <li key={slug} className="border-t py-4">
          <Link href={guidePath(slug)} className="font-semibold text-primary underline">
            {meta.h1}
          </Link>
          <p className="mt-1 text-sm text-muted-foreground">{meta.description}</p>
        </li>
      ))}
    </ul>
  );
}
