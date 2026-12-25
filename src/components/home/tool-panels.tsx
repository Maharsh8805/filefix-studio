import Link from 'next/link';
import { KindArt } from '@/components/art/kind-art';
import { ToolGlyph } from '@/components/tool-shell/tool-icon';
import { CATEGORIES, toolPath, toolsInCategory } from '@/tools/registry';

/** Three posters side by side, then the longest list across the full width. */
const POSTERS = ['image', 'video', 'audio', 'pdf'] as const;

/** Every FileFix tool, on one painted poster for each kind of file. */
export function ToolPanels() {
  return (
    <div className="mt-7 grid gap-5 lg:grid-cols-3">
      {POSTERS.map((id) => {
        const wide = id === 'pdf';
        return (
          <div
            key={id}
            data-kind={id}
            className={`poster grid content-start items-center gap-x-4 rounded-3xl p-5 panel min-[375px]:p-6 sm:p-8 ${wide ? 'grid-cols-[1fr_auto] lg:col-span-3 lg:grid-cols-[15rem_1fr] lg:gap-x-12' : 'grid-cols-[1fr_auto] lg:grid-cols-1 lg:grid-rows-[auto_1fr_auto]'}`}
          >
            <h3 className="painted text-3xl min-[375px]:text-4xl sm:text-5xl lg:text-6xl">
              <Link href={`/${id}`} className="decoration-4 underline-offset-8 hover:underline">
                {CATEGORIES[id].name}
              </Link>
            </h3>
            <KindArt
              kind={id}
              className={`-my-2 w-20 min-[375px]:w-32 sm:w-40 ${wide ? 'lg:col-start-1 lg:row-start-2 lg:my-0 lg:w-56' : 'lg:order-last lg:mt-4 lg:-mb-3 lg:w-56 lg:justify-self-end'}`}
            />
            <ul
              className={`col-span-full mt-4 grid gap-x-6 self-start min-[420px]:grid-cols-2 ${wide ? 'lg:col-span-1 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0 lg:grid-cols-3 lg:gap-y-3 lg:self-center' : 'lg:grid-cols-1'}`}
            >
              {toolsInCategory(id).map((tool) => (
                <li key={tool.id}>
                  <Link
                    href={toolPath(tool)}
                    className="group flex min-h-12 items-center gap-3 text-lg leading-tight font-semibold"
                  >
                    <ToolGlyph id={tool.id} className="size-5 shrink-0" />
                    <span className="decoration-2 underline-offset-4 group-hover:underline">
                      {tool.name}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
