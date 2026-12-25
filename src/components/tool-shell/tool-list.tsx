import Link from 'next/link';
import { toolPath } from '@/tools/registry';
import { kindOf } from '@/tools/kind';
import type { ToolDefinition } from '@/tools/types';
import { ToolIcon } from './tool-icon';

export function ToolList({ tools }: { tools: ToolDefinition[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {tools.map((tool) => (
        <li key={tool.id} data-kind={kindOf(tool)}>
          <Link
            href={toolPath(tool)}
            className="group flex h-full gap-4 rounded-xl border bg-paper p-4 transition-colors hover:border-kind"
          >
            <ToolIcon tool={tool} />
            <span>
              <span className="block font-semibold underline-offset-4 group-hover:underline">
                {tool.name}
              </span>
              <span className="mt-1 block text-sm text-muted-foreground">
                {tool.seo.description}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
