import { ToolList } from '@/components/tool-shell/tool-list';
import { getTool } from '@/tools/registry';
import type { ToolDefinition } from '@/tools/types';

export function RelatedTools({ tool }: { tool: ToolDefinition }) {
  const related = tool.related.flatMap((id) => getTool(id) ?? []);
  if (related.length === 0) return null;
  return (
    <section aria-labelledby="related" className="mt-12">
      <h2 id="related" className="mb-2 text-3xl font-extrabold">
        Related tools
      </h2>
      <ToolList tools={related} />
    </section>
  );
}
