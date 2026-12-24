'use client';

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { useDropzone } from 'react-dropzone';
import { toolRuntimes } from '@/tools/runtime';
import type { ToolSetup } from '@/lib/requirements';
import type { ToolRuntime } from '@/tools/runtime/types';
import type { CrossLink } from './cross-mode-card';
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

const noSubscription = () => () => {};

/**
 * The upload area, and the only part of a tool in the page's first download. The interface and
 * engine load once a file is chosen.
 */
export function ToolWorkspace(props: ToolWorkspaceProps) {
  const { toolId, accepts, multiple, formats, maxFileMB, presetSettings, crossLink } = props;
  const [files, setFiles] = useState<File[]>([]);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState(false);
  const ready = useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );

  const choose = useCallback(
    async (chosen: File[], setup?: ToolSetup) => {
      if (chosen.length === 0) return;
      setFiles(multiple ? chosen : chosen.slice(0, 1));
      setFailed(false);
      try {
        const [{ ToolApp }, runtime] = await Promise.all([
          import('./tool-app'),
          toolRuntimes[setup?.toolId ?? toolId]!(),
        ]);
        setLoaded({ App: ToolApp, runtime, setup });
      } catch {
        setFailed(true);
      }
    },
    [multiple, toolId],
  );

  useEffect(() => {
    if (files.length > 0) return;
    const onPaste = (event: ClipboardEvent) => void choose([...(event.clipboardData?.files ?? [])]);
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  }, [choose, files.length]);

  // File types are checked by content later, because browsers often report HEIC as unknown.
  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop: (dropped) => void choose(dropped),
    multiple: true,
    noClick: true,
    noKeyboard: true,
  });

  if (files.length > 0 && loaded && !failed) {
    const { App, runtime, setup } = loaded;
    return (
      <App
        key={setup?.toolId ?? toolId}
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

  const waiting = files.length > 0 && !failed;
  return (
    <div
      {...getRootProps()}
      data-ready={ready}
      className={`flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${
        isDragActive ? 'border-primary bg-primary-soft' : 'bg-surface'
      }`}
    >
      <input
        {...getInputProps({ accept: accepts.join(','), multiple })}
        aria-label="Choose files"
      />
      <button
        type="button"
        onClick={open}
        disabled={waiting}
        className="h-12 rounded-lg bg-primary px-7 text-base font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
      >
        {waiting ? 'Loading tool…' : multiple ? 'Choose files' : 'Choose a file'}
      </button>
      <p>or drop {multiple ? 'them' : 'it'} here, or paste from the clipboard</p>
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
    </div>
  );
}
