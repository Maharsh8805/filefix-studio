'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { DropArea } from '@/components/tool-shell/drop-area';
import type { FileGroup } from '@/engines/shared/detect';
import type { FileChoicesProps } from './file-choices';

export type ToolChoice = {
  name: string;
  href: string;
  mode: 'filefix' | 'formready';
  multiple: boolean;
};

type Props = {
  accepts: string[];
  choices: Record<FileGroup, ToolChoice[]>;
  hint: string;
  /** Asked once the kind of file is known. */
  question?: string;
  art?: ReactNode;
};
type Found =
  | { Choices: React.ComponentType<FileChoicesProps>; files: File[]; group: FileGroup }
  | { problem: string };

/** Works out what the files are, then offers the tools that can open them. */
export function FileFinder({ accepts, choices, hint, question, art }: Props) {
  const [found, setFound] = useState<Found | null>(null);

  const look = useCallback(async (files: File[]) => {
    if (files.length === 0) return;
    try {
      const [{ detectGroup }, { FileChoices }] = await Promise.all([
        import('@/engines/shared/detect'),
        import('./file-choices'),
      ]);
      const groups = new Set(await Promise.all(files.map(detectGroup)));
      const [group] = groups;
      if (groups.size > 1) {
        setFound({ problem: 'These are different kinds of file. Choose one kind at a time.' });
      } else if (!group) {
        setFound({
          problem:
            'We can’t open this kind of file. Try a JPG, PNG, WEBP, AVIF, HEIC, PDF, MP4, MOV, WEBM, MKV or a common audio file.',
        });
      } else {
        setFound({ Choices: FileChoices, files, group });
      }
    } catch {
      setFound({ problem: 'The file couldn’t be read. Check your connection and try again.' });
    }
  }, []);

  if (found && 'group' in found) {
    const { Choices, files, group } = found;
    return (
      <Choices
        files={files}
        group={group}
        tools={choices[group]}
        question={question}
        onReset={() => setFound(null)}
      />
    );
  }

  return (
    <DropArea onFiles={look} accepts={accepts} multiple art={art}>
      <p className="text-sm text-muted-foreground">{hint}</p>
      {found && (
        <p role="alert" className="max-w-prose font-medium">
          {found.problem}
        </p>
      )}
    </DropArea>
  );
}
