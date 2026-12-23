import { useEffect, useRef, useState } from 'react';
import { AdSlot } from '@/components/ads/ad-slot';
import { Button } from '@/components/ui/button';
import { ToolError, errorMessage, toErrorCode } from '@/engines/shared/errors';
import type { SettingValue, ToolResult, ToolRuntime } from '@/tools/runtime/types';
import { FileList } from './file-list';
import { ResultView } from './result-view';
import { SettingsPanel } from './settings-panel';

export type FileItem = {
  id: number;
  file: File;
  status: 'waiting' | 'working' | 'done' | 'failed';
  result?: ToolResult;
  error?: string;
};

export type ToolAppProps = {
  runtime: ToolRuntime;
  initialFiles: File[];
  multiple: boolean;
  presetSettings?: Record<string, unknown>;
  onReset: () => void;
};

type Phase = 'settings' | 'working' | 'results';
type Progress = { index: number; ratio: number; stage: string };

let nextId = 0;
const toItems = (files: File[]): FileItem[] =>
  files.map((file) => ({ id: nextId++, file, status: 'waiting' }));

export function ToolApp({
  runtime,
  initialFiles,
  multiple,
  presetSettings,
  onReset,
}: ToolAppProps) {
  const [items, setItems] = useState(() => toItems(initialFiles));
  const [settings, setSettings] = useState<Record<string, SettingValue>>(
    () => ({ ...runtime.defaults, ...presetSettings }) as Record<string, SettingValue>,
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [phase, setPhase] = useState<Phase>('settings');
  const [progress, setProgress] = useState<Progress>({ index: 0, ratio: 0, stage: '' });
  const controller = useRef<AbortController | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => heading.current?.focus(), [phase]);

  function change(changes: Record<string, SettingValue>) {
    setSettings((current) => ({ ...current, ...changes }));
    setErrors({});
  }

  function updateItem(id: number, changes: Partial<FileItem>) {
    setItems((current) => current.map((item) => (item.id === id ? { ...item, ...changes } : item)));
  }

  async function start() {
    const parsed = runtime.schema.safeParse(settings);
    if (!parsed.success) {
      const { issues } = parsed.error;
      setErrors(Object.fromEntries(issues.map((issue) => [String(issue.path[0]), issue.message])));
      document.getElementById(`setting-${String(issues[0]?.path[0])}`)?.focus();
      return;
    }
    const { signal } = (controller.current = new AbortController());
    const queue = items;
    setItems(queue.map(({ id, file }) => ({ id, file, status: 'waiting' })));
    setPhase('working');

    for (const [index, { id, file }] of queue.entries()) {
      const show = (ratio: number, stage: string) => {
        if (!signal.aborted) setProgress({ index, ratio, stage });
      };
      show(0, 'Loading engine');
      updateItem(id, { status: 'working' });
      try {
        if (file.size === 0) throw new ToolError('empty-file');
        if (file.size > runtime.maxFileMB() * 1024 * 1024) throw new ToolError('file-too-large');
        const [result] = await runtime.run([file], parsed.data, { onProgress: show, signal });
        updateItem(id, { status: 'done', result });
      } catch (error) {
        // Cancelling already returned to the settings.
        if (signal.aborted) return;
        updateItem(id, { status: 'failed', error: errorMessage(toErrorCode(error)) });
      }
    }
    if (!signal.aborted) setPhase('results');
  }

  function backToSettings() {
    controller.current?.abort();
    setItems((current) => current.map(({ id, file }) => ({ id, file, status: 'waiting' })));
    setPhase('settings');
  }

  const box = 'rounded-2xl border p-5 sm:p-6';
  const headingProps = {
    ref: heading,
    tabIndex: -1,
    className: 'mb-4 text-xl font-bold outline-none',
  };

  if (phase === 'results') {
    return (
      <section className={box}>
        <h2 {...headingProps}>{summarise(items)}</h2>
        <ResultView items={items} />
        <div className="mt-6 flex flex-wrap gap-3 border-t pt-5">
          <Button variant="outline" onClick={backToSettings}>
            Change settings
          </Button>
          <Button variant="outline" onClick={onReset}>
            {multiple ? 'Process other files' : 'Process another file'}
          </Button>
        </div>
      </section>
    );
  }

  if (phase === 'working') {
    const total = items.length;
    const percent = Math.round(((progress.index + progress.ratio) / total) * 100);
    return (
      <section className={box}>
        <h2 {...headingProps}>
          {total > 1 ? `Processing ${progress.index + 1} of ${total}` : 'Processing'}
        </h2>
        <progress
          value={percent}
          max={100}
          aria-label="Progress"
          className="h-3 w-full accent-primary"
        />
        <div className="mt-2 flex justify-between gap-4 text-sm">
          <p role="status">{progress.stage}…</p>
          <p>{percent}%</p>
        </div>
        {total > 1 && <FileList items={items} />}
        <Button variant="outline" onClick={backToSettings} className="mt-5">
          Cancel
        </Button>
        <AdSlot slot="processing" reservedHeight={250} />
      </section>
    );
  }

  const { Editor } = runtime;
  return (
    <section className={box}>
      <h2 {...headingProps}>Settings</h2>
      <div className="space-y-6">
        {Editor && items[0] && (
          <Editor
            file={items[0].file}
            settings={settings}
            onChange={(changes) => change(changes as Record<string, SettingValue>)}
          />
        )}
        <SettingsPanel
          fields={runtime.fields}
          settings={settings}
          errors={errors}
          onChange={change}
        />
        <FileList
          items={items}
          onRemove={
            items.length > 1
              ? (id) => setItems((current) => current.filter((item) => item.id !== id))
              : undefined
          }
          onAdd={
            multiple ? (files) => setItems((current) => [...current, ...toItems(files)]) : undefined
          }
        />
        <div className="flex flex-wrap gap-3">
          <Button onClick={start} className="h-12 px-8 text-base">
            Start
          </Button>
          <Button variant="outline" onClick={onReset} className="h-12">
            Start over
          </Button>
        </div>
      </div>
    </section>
  );
}

function summarise(items: FileItem[]): string {
  const done = items.filter((item) => item.status === 'done').length;
  if (items.length === 1) return done ? 'Your file is ready' : 'This file couldn’t be processed';
  if (done === items.length) return `All ${done} files are ready`;
  return `${done} of ${items.length} files are ready`;
}
