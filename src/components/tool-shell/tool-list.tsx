import Link from 'next/link';
import { toolPath } from '@/tools/registry';
import { kindOf } from '@/tools/kind';
import type { ToolDefinition } from '@/tools/types';
import { ToolIcon } from './tool-icon';

export function ToolList({ tools }: { tools: ToolDefinition[] }) {
  return (
    <ul className="grid gap-x-12 md:grid-cols-2">
      {tools.map((tool) => (
        <li key={tool.id} data-kind={kindOf(tool)} className="border-b-2">
          <Link href={toolPath(tool)} className="group flex h-full gap-4 py-5">
            <ToolIcon tool={tool} />
            <span>
              <span className="block text-xl leading-tight font-bold decoration-kind decoration-3 underline-offset-4 group-hover:underline">
                {tool.name}
              </span>
              <span className="mt-1 block text-muted-foreground">{tool.seo.description}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
