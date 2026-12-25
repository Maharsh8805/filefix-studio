import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import type { FileGroup } from '@/engines/shared/detect';
import { handOver } from '@/lib/handoff';
import { t } from '@/lib/translate';
import type { ToolChoice } from './file-finder';

export type FileChoicesProps = {
  files: File[];
  group: FileGroup;
  tools: ToolChoice[];
  question?: string;
  onReset: () => void;
};

/** Whole sentences, because languages build them differently. */
const FOUND: Record<FileGroup, { one: string; many: (count: number) => string }> = {
  image: { one: 'This is an image', many: (count) => `You chose ${count} images` },
  pdf: { one: 'This is a PDF', many: (count) => `You chose ${count} PDFs` },
  video: { one: 'This is a video', many: (count) => `You chose ${count} videos` },
  audio: { one: 'This is an audio file', many: (count) => `You chose ${count} audio files` },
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
        {t(many ? FOUND[group].many(files.length) : FOUND[group].one)}
      </h2>
      <p className="mt-1 truncate text-muted-foreground">{files[0]!.name}</p>
      {(['filefix', 'formready'] as const).map((mode) => {
        const inMode = usable.filter((tool) => tool.mode === mode);
        if (inMode.length === 0) return null;
        return (
          <div key={mode} data-mode={mode} className="mt-5">
            <h3 className="font-semibold">
              {t(
                mode === 'filefix'
                  ? (question ?? 'What would you like to do?')
                  : 'For an application form',
              )}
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
        {t('Choose something else')}
      </button>
    </section>
  );
}
