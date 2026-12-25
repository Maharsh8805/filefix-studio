import Link from 'next/link';
import { hindiPages, hindiPath } from '@/content/hi';
import { getTool, toolPath } from '@/tools/registry';
import { ToolIcon } from './tool-icon';

export function HindiToolList({ except }: { except?: string }) {
  return (
    <ul className="grid gap-x-12 md:grid-cols-2">
      {Object.entries(hindiPages).map(([id, page]) => {
        const tool = getTool(id);
        if (!tool || id === except) return null;
        return (
          <li key={id} data-kind="form" className="border-b-2">
            <Link href={hindiPath(toolPath(tool))} className="group flex h-full gap-4 py-5">
              <ToolIcon tool={tool} />
              <span>
                <span className="block text-xl font-bold decoration-kind decoration-3 underline-offset-4 group-hover:underline">
                  {page.name}
                </span>
                <span className="mt-1 block text-muted-foreground">{page.seo.description}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
