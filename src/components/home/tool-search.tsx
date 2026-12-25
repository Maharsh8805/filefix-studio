'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import Link from 'next/link';
import { searchTools, type SearchItem } from '@/lib/tool-search';

type Props = { items: SearchItem[]; suggestions: { label: string; href: string }[] };

export function ToolSearch({ items, suggestions }: Props) {
  const [query, setQuery] = useState('');
  const router = useRouter();
  const found = searchTools(items, query);
  const typed = query.trim() !== '';
  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        if (found[0]) router.push(found[0].href);
      }}
    >
      <label htmlFor="find" className="block font-semibold">
        What do you need to do?
      </label>
      <input
        id="find"
        type="search"
        autoComplete="off"
        placeholder="Try “photo 50 KB” or “join PDFs”"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        className="mt-2 h-13 w-full rounded-lg border-2 border-foreground/70 bg-paper px-4 text-base placeholder:text-muted-foreground"
      />
      <p role="status" className="sr-only">
        {typed && (found.length === 1 ? '1 tool found' : `${found.length} tools found`)}
      </p>
      {typed && found.length === 0 && (
        <p className="mt-3">
          Nothing matches that. Try one word, such as “compress” or “signature”.
        </p>
      )}
      <ul className="mt-3 flex flex-wrap gap-2">
        {(typed
          ? found.map(({ name, href, kind }) => ({ label: name, href, kind }))
          : suggestions
        ).map((link) => (
          <li key={link.href} data-kind={'kind' in link ? link.kind : undefined}>
            <Link
              href={link.href}
              className="inline-flex min-h-10 items-center rounded-full bg-kind-soft px-4 text-sm font-medium text-kind hover:underline"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </form>
  );
}
