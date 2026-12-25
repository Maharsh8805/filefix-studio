import Link from 'next/link';
import { ToolGlyph } from '@/components/tool-shell/tool-icon';
import { toolPath, toolsInCategory } from '@/tools/registry';
import type { ToolDefinition } from '@/tools/types';

const PHOTO = [
  'formready-photo-size',
  'formready-passport',
  'formready-name-date',
  'formready-background',
  'formready-exact-kb',
];

/** The parts of an application, in the order that forms ask for them. */
function sections() {
  const tools = toolsInCategory('formready');
  const pick = (ids: string[]) => tools.filter(({ id }) => ids.includes(id));
  const signature = pick(['formready-signature']);
  const check = pick(['formready-checker']);
  const photo = PHOTO.flatMap((id) => pick([id]));
  // Anything new belongs with the documents until it is given a place.
  const documents = tools.filter((tool) => ![...signature, ...check, ...photo].includes(tool));
  return {
    left: [{ letter: 'A', title: 'Your photo', tools: photo }],
    right: [
      { letter: 'B', title: 'Your signature', tools: signature },
      { letter: 'C', title: 'Certificates and other papers', tools: documents },
      { letter: 'D', title: 'Before you submit', tools: check },
    ],
  };
}

function Section({
  letter,
  title,
  tools,
}: Record<'letter' | 'title', string> & { tools: ToolDefinition[] }) {
  return (
    <section aria-labelledby={`part-${letter}`}>
      <h3 id={`part-${letter}`} className="flex items-stretch bg-primary text-primary-foreground">
        <span aria-hidden className="grid w-12 place-items-center font-sign text-2xl font-normal">
          {letter}
        </span>
        <span className="border-l-2 border-paper px-4 py-2.5 text-xl font-bold">{title}</span>
      </h3>
      <ul>
        {tools.map((tool) => (
          <li key={tool.id} className="border-b-2 border-primary/25 last:border-b-0">
            <Link href={toolPath(tool)} className="group flex gap-4 px-3 py-4">
              <ToolGlyph id={tool.id} className="mt-0.5 size-6 shrink-0 text-primary" />
              <span className="flex-1">
                <span className="block text-xl leading-tight font-bold decoration-2 underline-offset-4 group-hover:underline">
                  {tool.name}
                </span>
                <span className="mt-1 block text-muted-foreground">{tool.seo.description}</span>
              </span>
              {/* A box to tick, ticked in pen when pointed at. */}
              <svg
                aria-hidden
                viewBox="0 0 32 32"
                fill="none"
                className="tickbox mt-0.5 size-8 shrink-0 text-primary"
              >
                <path stroke="currentColor" strokeWidth="2.5" d="M4 8h20v20H4Z" />
                <path
                  className="tick"
                  stroke="#1b37b0"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pathLength="1"
                  d="m9 17 6 7L29 4"
                />
              </svg>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The box at the foot of every form. Only two columns leave a space for it. */
function OfficeUse() {
  return (
    <div className="hidden flex-1 content-center border-t-2 border-primary bg-primary-soft px-4 py-3 lg:grid">
      <p className="font-semibold text-primary">For office use only</p>
      <p className="font-note text-2xl leading-snug text-[#1b37b0] dark:text-[#ffd84d]">
        Fee: nil. Copies kept: none.
      </p>
    </div>
  );
}

/** The FormReady tools, laid out like the printed form they are for. */
export function FileSheet() {
  const { left, right } = sections();
  return (
    <div className="border-[3px] border-primary p-1.5 on-paper sm:p-2.5">
      <div className="grid border-2 border-primary lg:grid-cols-2 lg:divide-x-2 lg:divide-primary">
        {[left, right].map((side, index) => (
          <div key={index} className="flex flex-col">
            {side.map((section) => (
              <Section key={section.letter} {...section} />
            ))}
            {index === 0 && <OfficeUse />}
          </div>
        ))}
      </div>
    </div>
  );
}
