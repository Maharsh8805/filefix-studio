import type { FileGroup } from '@/engines/shared/detect';
import { toolPath, visibleTools } from '@/tools/registry';
import type { ToolChoice } from './file-finder';

/** One type that every tool for that kind of file accepts. */
const GROUP_TYPES: Record<FileGroup, string> = {
  image: 'image/jpeg',
  pdf: 'application/pdf',
  video: 'video/mp4',
  audio: 'audio/mpeg',
};

const choicesFor = (type: string): ToolChoice[] =>
  visibleTools
    .filter((tool) => tool.status !== 'hidden' && tool.accepts.includes(type))
    .map((tool) => ({
      name: tool.name,
      href: toolPath(tool),
      mode: tool.mode,
      multiple: tool.multiple,
    }));

/** What the home page offers for each kind of file. */
export const finderProps = () => ({
  accepts: [...new Set(visibleTools.flatMap((tool) => tool.accepts))],
  choices: Object.fromEntries(
    Object.entries(GROUP_TYPES).map(([group, type]) => [group, choicesFor(type)]),
  ) as Record<FileGroup, ToolChoice[]>,
});
