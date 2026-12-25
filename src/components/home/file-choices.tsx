import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import type { FileGroup } from '@/engines/shared/detect';
import { handOver } from '@/lib/handoff';
import type { ToolChoice } from './file-finder';

export type FileChoicesProps = {
  files: File[];
  group: FileGroup;
  tools: ToolChoice[];
  question?: string;
  onReset: () => void;
};

const WORDS: Record<FileGroup, [one: string, many: string]> = {
  image: ['an image', 'images'],
  pdf: ['a PDF', 'PDFs'],
  video: ['a video', 'videos'],
  audio: ['an audio file', 'audio files'],
};

/** Loaded once a file is chosen, to keep the home page's first download small. */
export function FileChoices({ files, group, tools, question, onReset }: FileChoicesProps) {
  const router = useRouter();
  const heading = useRef<HTMLHeadingElement>(null);
  const many = files.length > 1;
  const usable = tools.filter((tool) => tool.multiple || !many);

  useEffect(() => heading.current?.focus(), []);

  return (
    <section className="rounded-[20px] border-[5px] border-primary p-5 on-paper sm:p-7">
      <h2 ref={heading} tabIndex={-1} className="text-3xl font-extrabold outline-none">
        {many ? `You chose ${files.length} ${WORDS[group][1]}` : `This is ${WORDS[group][0]}`}
      </h2>
      <p className="mt-1 truncate text-muted-foreground">{files[0]!.name}</p>
      {(['filefix', 'formready'] as const).map((mode) => {
        const inMode = usable.filter((tool) => tool.mode === mode);
        if (inMode.length === 0) return null;
        return (
          <div key={mode} data-mode={mode} className="mt-5">
            <h3 className="font-semibold">
              {mode === 'filefix'
                ? (question ?? 'What would you like to do?')
                : 'For an application form'}
            </h3>
            <ul className="mt-3 flex flex-wrap gap-3">
              {inMode.map((tool) => (
                <li key={tool.href}>
                  <Button
                    variant="outline"
                    onClick={() => {
                      handOver(files, tool.href);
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
      })}
      <button type="button" onClick={onReset} className="mt-4 py-2 text-sm font-medium underline">
        Choose something else
      </button>
    </section>
  );
}
