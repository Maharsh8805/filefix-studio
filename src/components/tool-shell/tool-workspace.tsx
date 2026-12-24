'use client';

import { useCallback, useEffect, useState } from 'react';
import { takeOver } from '@/lib/handoff';
import { fileType, sizeBucket, track } from '@/lib/track';
import type { ToolSetup } from '@/lib/requirements';
import type { ToolRuntime } from '@/tools/runtime/types';
import type { CrossLink } from './cross-mode-card';
import { DropArea } from './drop-area';
import type { ToolAppProps } from './tool-app';

export type ToolWorkspaceProps = {
  toolId: string;
  accepts: string[];
  multiple: boolean;
  formats: string;
  maxFileMB: number;
  presetSettings?: Record<string, unknown>;
  crossLink?: CrossLink;
};
type Loaded = {
  App: React.ComponentType<ToolAppProps>;
  runtime: ToolRuntime;
  /** Set when another tool passed the file on. */
  setup?: ToolSetup;
};

/**
 * The upload area, and the only part of a tool in the page's first download. The interface and
 * engine load once a file is chosen.
 */
export function ToolWorkspace(props: ToolWorkspaceProps) {
  const { toolId, accepts, multiple, formats, maxFileMB, presetSettings, crossLink } = props;
  const [files, setFiles] = useState<File[]>([]);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState(false);

  const choose = useCallback(
    async (chosen: File[], setup?: ToolSetup) => {
      const [first] = chosen;
      if (!first) return;
      setFiles(multiple ? chosen : [first]);
      setFailed(false);
      const tool = setup?.toolId ?? toolId;
      const count = multiple ? chosen.length : 1;
      track('file_selected', { tool, type: fileType(first), size: sizeBucket(first.size), count });
      try {
        const [{ ToolApp }, runtime] = await Promise.all([
          import('./tool-app'),
          import('@/tools/runtime').then(({ toolRuntimes }) => toolRuntimes[tool]!()),
        ]);
        setLoaded({ App: ToolApp, runtime, setup });
      } catch {
        setFailed(true);
      }
    },
    [multiple, toolId],
  );
  const onFiles = useCallback((chosen: File[]) => void choose(chosen), [choose]);

  useEffect(() => track('tool_view', { tool: toolId }), [toolId]);
  useEffect(() => {
    const waiting = takeOver();
    if (waiting.length > 0) queueMicrotask(() => onFiles(waiting));
  }, [onFiles]);

  if (files.length > 0 && loaded && !failed) {
    const { App, runtime, setup } = loaded;
    return (
      <App
        key={setup?.toolId ?? toolId}
        toolId={setup?.toolId ?? toolId}
        runtime={runtime}
        initialFiles={files}
        multiple={multiple}
        presetSettings={setup?.settings ?? presetSettings}
        crossLink={crossLink}
        autoStart={setup !== undefined}
        onFix={(file, next) => void choose([file], next)}
        onReset={() => setFiles([])}
      />
    );
  }

  return (
    <DropArea
      onFiles={onFiles}
      accepts={accepts}
      multiple={multiple}
      waiting={files.length > 0 && !failed ? 'Loading tool…' : undefined}
    >
      <p className="text-sm text-muted-foreground">
        {formats}. Up to {maxFileMB >= 1000 ? `${maxFileMB / 1000} GB` : `${maxFileMB} MB`} each, or
        less on phones.
      </p>
      {failed && (
        <div role="alert" className="font-medium">
          <p>The tool didn’t load. Check your connection.</p>
          <button type="button" onClick={() => choose(files)} className="mt-1 py-2 underline">
            Try again
          </button>
        </div>
      )}
    </DropArea>
  );
}
