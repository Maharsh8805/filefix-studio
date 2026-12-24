import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { hindiPages, hindiPath } from '@/content/hi';
import { getTool, toolPath } from '@/tools/registry';

export function HindiToolList({ except }: { except?: string }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {Object.entries(hindiPages).map(([id, page]) => {
        const tool = getTool(id);
        if (!tool || id === except) return null;
        return (
          <li key={id}>
            <Link
              href={hindiPath(toolPath(tool))}
              className="group flex h-full flex-col rounded-xl border bg-background p-5 transition-colors hover:border-primary"
            >
              <span className="flex items-center justify-between gap-2 font-semibold">
                {page.name}
                <ArrowRight aria-hidden className="size-4 text-primary" />
              </span>
              <span className="mt-2 text-sm text-muted-foreground">{page.seo.description}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
