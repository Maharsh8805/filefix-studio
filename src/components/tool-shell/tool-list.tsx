import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { toolPath } from '@/tools/registry';
import type { ToolDefinition } from '@/tools/types';

export function ToolList({ tools }: { tools: ToolDefinition[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {tools.map((tool) => (
        <li key={tool.id}>
          <Link
            href={toolPath(tool)}
            className="group flex h-full flex-col rounded-xl border bg-background p-5 transition-colors hover:border-primary"
          >
            <span className="flex items-center justify-between gap-2 font-semibold">
              {tool.name}
              <ArrowRight
                aria-hidden
                className="size-4 text-primary transition-transform group-hover:translate-x-0.5"
              />
            </span>
            <span className="mt-2 text-sm text-muted-foreground">{tool.seo.description}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
