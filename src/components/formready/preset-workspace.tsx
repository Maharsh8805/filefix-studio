'use client';

import { useEffect, useState } from 'react';
import { ToolWorkspace, type ToolWorkspaceProps } from '@/components/tool-shell/tool-workspace';

import { track } from '@/lib/track';

type Props = {
  presetId: string;
  documents: { label: string; workspace: ToolWorkspaceProps }[];
};

/** Choose a document, then use the matching tool with the preset's limits filled in. */
export function PresetWorkspace({ presetId, documents }: Props) {
  useEffect(() => track('preset_selected', { preset: presetId }), [presetId]);
  const [chosen, setChosen] = useState(0);
  const current = documents[chosen]!;
  return (
    <div>
      <fieldset>
        <legend className="mb-3 text-xl font-bold">What are you preparing?</legend>
        <div className="flex flex-wrap gap-3">
          {documents.map(({ label }, index) => (
            <label
              key={label}
              className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-4 font-medium has-checked:border-primary has-checked:bg-primary-soft"
            >
              <input
                type="radio"
                name="document"
                checked={index === chosen}
                onChange={() => setChosen(index)}
                className="size-4 accent-primary"
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="mt-5">
        <ToolWorkspace key={chosen} {...current.workspace} />
      </div>
    </div>
  );
}
