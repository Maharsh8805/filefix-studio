import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { OPTIMIZE_PATH } from '@/config/destinations';
import { kindOf } from '@/tools/kind';
import { toolPath } from '@/tools/registry';
import type { ToolDefinition } from '@/tools/types';
import { ToolIcon } from './tool-icon';

const card =
  'group flex h-full gap-4 rounded-2xl p-5 transition-colors hover:bg-field hover:[--foreground:var(--on-field)] hover:[--muted-foreground:var(--on-field)]';

/** What a tool does. The rest of its description is about privacy, which the page says once. */
const summary = (tool: ToolDefinition) => tool.seo.description.split('. ')[0]!.replace(/\.$/, '');

function Words({ title, text }: { title: string; text: string }) {
  return (
    <span className="min-w-0 flex-1 text-foreground">
      <span className="flex items-start justify-between gap-2 text-xl leading-tight font-bold">
        {title}
        <ArrowRight
          aria-hidden
          className="size-5 shrink-0 transition-transform group-hover:translate-x-1"
        />
      </span>
      <span className="mt-1 block text-muted-foreground">{text}.</span>
    </span>
  );
}

type Props = {
  tools: ToolDefinition[];
  /** Fills the space left in the last row with a way to the Optimizer. */
  fill?: boolean;
};

export function ToolList({ tools, fill }: Props) {
  const wide = tools.length > 4;
  const spare = (3 - (tools.length % 3)) % 3;
  return (
    <ul className={`grid gap-4 sm:grid-cols-2 ${wide ? 'lg:grid-cols-3' : ''}`}>
      {tools.map((tool) => (
        <li key={tool.id} data-kind={kindOf(tool)}>
          <Link href={toolPath(tool)} className={`${card} bg-kind-soft`}>
            <ToolIcon tool={tool} />
            <Words title={tool.name} text={summary(tool)} />
          </Link>
        </li>
      ))}
      {fill && wide && spare > 0 && (
        <li
          className={`${spare === 2 ? 'lg:col-span-2' : ''} ${tools.length % 2 === 0 ? 'sm:max-lg:col-span-2' : ''}`}
        >
          <Link href={OPTIMIZE_PATH} className={`${card} border-3 border-dashed border-kind`}>
            <Words
              title="Not sure what to set?"
              text="Tell the Optimizer where the file is going and it fills in the settings"
            />
          </Link>
        </li>
      )}
    </ul>
  );
}
