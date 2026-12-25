import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { handOver } from '@/lib/handoff';
import { t } from '@/lib/translate';
import { track } from '@/lib/track';
import type { ToolResult } from '@/tools/runtime/types';

export type NextTool = { name: string; href: string; multiple: boolean };
export type NextTools = Partial<Record<string, NextTool[]>>;

/** Formats that every tool of that kind can open. A GIF, for one, can't go into the image tools. */
const KINDS: Record<string, string> = {
  'image/jpeg': 'image',
  'image/png': 'image',
  'image/webp': 'image',
  'image/avif': 'image',
  'application/pdf': 'pdf',
  'video/mp4': 'video',
  'video/webm': 'video',
  'audio/mpeg': 'audio',
  'audio/mp4': 'audio',
  'audio/wav': 'audio',
  'audio/ogg': 'audio',
  'audio/flac': 'audio',
};

/** Opens the finished file in another tool, so it needn't be downloaded and chosen again. */
export function NextSteps({ results, tools }: { results: ToolResult[]; tools: NextTools }) {
  const router = useRouter();
  const kinds = new Set(results.map(({ blob }) => KINDS[blob.type.split(';')[0]!]));
  const [kind] = kinds;
  if (kinds.size !== 1 || !kind) return null;
  const one = results.length === 1;
  const usable = (tools[kind] ?? []).filter((tool) => tool.multiple || one);
  if (usable.length === 0) return null;
  return (
    <div className="mt-6 border-t pt-5">
      <h3 className="text-xl font-bold">
        {t(one ? 'Something else to do with it?' : 'Something else to do with them?')}
      </h3>
      <p className="mt-1 text-muted-foreground">
        {t(
          one
            ? 'This opens the finished file in another tool. No need to download first.'
            : 'This opens the finished files in another tool. No need to download first.',
        )}
      </p>
      <ul className="mt-3 flex flex-wrap gap-2">
        {usable.map((tool) => (
          <li key={tool.href}>
            <Button
              variant="outline"
              onClick={() => {
                const files = results.map(
                  ({ blob, fileName }) => new File([blob], fileName, { type: blob.type }),
                );
                handOver(files, tool.href);
                track('continue_with', { to: tool.href });
                router.push(tool.href);
              }}
            >
              {tool.name}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
