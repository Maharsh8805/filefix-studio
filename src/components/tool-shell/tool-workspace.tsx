'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { takeOver } from '@/lib/handoff';
import { fileType, sizeBucket, track } from '@/lib/track';
import type { ToolSetup } from '@/lib/requirements';
import type { ToolRuntime } from '@/tools/runtime/types';
import type { CrossLink } from './cross-mode-card';
import { DROP_TEXT, DropArea, type DropText } from './drop-area';
import type { NextTools } from './next-steps';
import type { ToolAppProps } from './tool-app';

export type ToolWorkspaceProps = {
  toolId: string;
  accepts: string[];
  multiple: boolean;
  /** Accepted formats and the size limit. */
  hint: string;
  presetSettings?: Record<string, unknown>;
  crossLink?: CrossLink;
  /** Tools that can carry on with the result, by the kind of file. */
  nextTools?: NextTools;
  art?: ReactNode;
  /** Tells the page about files from another page, until they are used or replaced. */
  onHandedOver?: (files: File[]) => void;
  language?: 'hi';
  text?: DropText;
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
  const { toolId, accepts, multiple, hint, presetSettings, crossLink, language } = props;
  const text = props.text ?? DROP_TEXT;
  const tell = props.onHandedOver;
  const [files, setFiles] = useState<File[]>([]);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState(false);

  const choose = useCallback(
    async (chosen: File[], setup?: ToolSetup) => {
      const [first] = chosen;
      if (!first) return;
      setFiles(multiple ? chosen : [first]);
      tell?.([]);
      setFailed(false);
      const tool = setup?.toolId ?? toolId;
      const count = multiple ? chosen.length : 1;
      track('file_selected', { tool, type: fileType(first), size: sizeBucket(first.size), count });
      try {
        const [{ ToolApp }, runtime, { setPhrases }, phrases] = await Promise.all([
          import('./tool-app'),
          import('@/tools/runtime').then(({ toolRuntimes }) => toolRuntimes[tool]!()),
          import('@/lib/translate'),
          language && import('@/content/hi/interface').then(({ hindi }) => hindi),
        ]);
        setPhrases(phrases ?? null);
        setLoaded({ App: ToolApp, runtime, setup });
      } catch {
        setFailed(true);
      }
    },
    [multiple, toolId, tell, language],
  );
  const onFiles = useCallback((chosen: File[]) => void choose(chosen), [choose]);

  useEffect(() => track('tool_view', { tool: toolId }), [toolId]);
  useEffect(() => {
    const waiting = takeOver();
    if (waiting.length > 0) {
      queueMicrotask(() => {
        onFiles(waiting);
        tell?.(waiting);
      });
    }
  }, [onFiles, tell]);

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
        nextTools={props.nextTools}
        autoStart={setup !== undefined}
        onFix={(file, next) => void choose([file], next)}
        onStart={() => tell?.([])}
        onReset={() => {
          setFiles([]);
          tell?.([]);
        }}
      />
    );
  }

  return (
    <DropArea
      onFiles={onFiles}
      accepts={accepts}
      multiple={multiple}
      text={text}
      art={props.art}
      waiting={files.length > 0 && !failed ? text.loading : undefined}
    >
      <p className="text-sm text-muted-foreground">{hint}</p>
      {failed && (
        <div role="alert" className="font-medium">
          <p>{text.failed}</p>
          <button type="button" onClick={() => choose(files)} className="mt-1 py-2 underline">
            {text.retry}
          </button>
        </div>
      )}
    </DropArea>
  );
}
