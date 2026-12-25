import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { AdSlot } from '@/components/ads/ad-slot';
import { Button } from '@/components/ui/button';
import { ToolError, errorMessage, toErrorCode } from '@/engines/shared/errors';
import { needsWork, type ToolSetup } from '@/lib/requirements';
import { t } from '@/lib/translate';
import { durationBucket, track } from '@/lib/track';
import type { SettingValue, ToolResult, ToolRuntime } from '@/tools/runtime/types';
import { CrossModeCard, type CrossLink } from './cross-mode-card';
import { FileList } from './file-list';
import { NextSteps, type NextTools } from './next-steps';
import { ResultView } from './result-view';
import { SettingsPanel } from './settings-panel';

export type FileItem = {
  id: number;
  file: File;
  status: 'waiting' | 'working' | 'done' | 'failed';
};

/** What came from one file, or from all of them when a tool combines files. */
export type Outcome = {
  id: number;
  name: string;
  /** Set when there is a single original to compare with. */
  source?: File;
  results: ToolResult[];
  error?: string;
};

export type ToolAppProps = {
  toolId: string;
  runtime: ToolRuntime;
  initialFiles: File[];
  multiple: boolean;
  presetSettings?: Record<string, unknown>;
  /** A tool from the other mode, suggested once a file is ready. */
  crossLink?: CrossLink;
  nextTools?: NextTools;
  /** Skip the settings, which another tool has already filled in. */
  autoStart?: boolean;
  /** Hands the file to another tool. */
  onFix: (file: File, setup: ToolSetup) => void;
  onReset: () => void;
  onStart?: () => void;
};

type Phase = 'settings' | 'working' | 'results';
type Progress = { index: number; ratio: number; stage: string };

let nextId = 0;
const toItems = (files: File[]): FileItem[] =>
  files.map((file) => ({ id: nextId++, file, status: 'waiting' }));

export function ToolApp({
  toolId,
  runtime,
  initialFiles,
  multiple,
  presetSettings,
  crossLink,
  nextTools,
  autoStart,
  onFix,
  onReset,
  onStart,
}: ToolAppProps) {
  const [items, setItems] = useState(() => toItems(initialFiles));
  const [settings, setSettings] = useState<Record<string, SettingValue>>(
    () => ({ ...runtime.defaults, ...presetSettings }) as Record<string, SettingValue>,
  );
  const [outcomes, setOutcomes] = useState<Outcome[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [phase, setPhase] = useState<Phase>('settings');
  const [progress, setProgress] = useState<Progress>({ index: 0, ratio: 0, stage: '' });
  const controller = useRef<AbortController | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const { together } = runtime;
  const tooFew = together !== undefined && items.length < together.minFiles;

  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => heading.current?.focus(), [phase]);

  const startNow = useEffectEvent(() => void start());
  useEffect(() => {
    if (!autoStart) return;
    const timer = setTimeout(startNow, 0);
    return () => clearTimeout(timer);
  }, [autoStart]);

  function change(changes: Record<string, SettingValue>) {
    setSettings((current) => ({ ...current, ...changes }));
    setErrors({});
  }

  function setStatus(group: FileItem[], status: FileItem['status']) {
    const ids = new Set(group.map((item) => item.id));
    setItems((current) => current.map((item) => (ids.has(item.id) ? { ...item, status } : item)));
  }

  function move(from: number, to: number) {
    setItems((current) => {
      const next = [...current];
      next.splice(to, 0, ...next.splice(from, 1));
      return next;
    });
  }

  async function start() {
    const parsed = runtime.schema.safeParse(settings);
    if (!parsed.success) {
      const { issues } = parsed.error;
      // Reversed, so that the first problem with a field is the one shown.
      const messages = issues.map((issue) => [String(issue.path[0]), issue.message]).reverse();
      setErrors(Object.fromEntries(messages) as Record<string, string>);
      document.getElementById(`setting-${String(issues[0]?.path[0])}`)?.focus();
      return;
    }
    const { signal } = (controller.current = new AbortController());
    const groups = together ? [items] : items.map((item) => [item]);
    const finished: Outcome[] = [];
    setStatus(items, 'waiting');
    setPhase('working');
    onStart?.();

    for (const [index, group] of groups.entries()) {
      const files = group.map((item) => item.file);
      const [first] = group;
      if (!first) continue;
      const base = {
        id: first.id,
        name: first.file.name,
        source: together ? undefined : first.file,
      };
      const show = (ratio: number, stage: string) => {
        if (!signal.aborted) setProgress({ index, ratio, stage });
      };
      show(0, 'Loading engine');
      setStatus(group, 'working');
      track('process_start', { tool: toolId });
      const began = performance.now();
      try {
        for (const file of files) {
          const at = together ? file.name : undefined;
          if (file.size === 0) throw new ToolError('empty-file', at);
          if (file.size > runtime.maxFileMB() * 1024 * 1024) {
            throw new ToolError('file-too-large', at);
          }
        }
        const results = await runtime.run(files, parsed.data, { onProgress: show, signal });
        finished.push({ ...base, results });
        setStatus(group, 'done');
        track('process_success', {
          tool: toolId,
          duration: durationBucket(performance.now() - began),
          target_met: results.every(({ target }) => target?.met !== false),
        });
      } catch (error) {
        // Cancelling already returned to the settings.
        if (signal.aborted) return;
        const name = (error instanceof ToolError && error.fileName) || base.name;
        const code = toErrorCode(error);
        finished.push({ ...base, name, results: [], error: errorMessage(code) });
        track('process_error', { tool: toolId, code });
        setStatus(group, 'failed');
      }
    }
    setOutcomes(finished);
    setPhase('results');
  }

  function backToSettings() {
    controller.current?.abort();
    setStatus(items, 'waiting');
    setPhase('settings');
  }

  const box = 'board on-paper p-5 sm:p-8';
  const headingProps = {
    ref: heading,
    tabIndex: -1,
    className: 'mb-5 text-3xl font-extrabold outline-none',
  };

  if (phase === 'results') {
    return (
      <section className={box}>
        <h2
          {...headingProps}
          className={
            allGood(outcomes)
              ? 'mb-6 painted text-4xl on-page outline-none [--field:var(--paper)] sm:text-5xl'
              : headingProps.className
          }
        >
          {t(summarise(outcomes, runtime.reportOnly))}
        </h2>
        <ResultView
          toolId={toolId}
          outcomes={outcomes}
          reportOnly={runtime.reportOnly}
          onFix={onFix}
        />
        <div className="mt-6 flex flex-wrap gap-3 border-t pt-5">
          <Button variant="outline" onClick={backToSettings}>
            {t('Change settings')}
          </Button>
          <Button variant="outline" onClick={onReset}>
            {t(multiple ? 'Process other files' : 'Process another file')}
          </Button>
        </div>
        {nextTools && !runtime.reportOnly && (
          <NextSteps results={outcomes.flatMap((outcome) => outcome.results)} tools={nextTools} />
        )}
        {crossLink && outcomes.some((outcome) => !outcome.error) && (
          <CrossModeCard link={crossLink} />
        )}
        <AdSlot slot="result" format="wide" reservedHeight={250} />
      </section>
    );
  }

  if (phase === 'working') {
    const total = together ? 1 : items.length;
    const percent = Math.round(((progress.index + progress.ratio) / total) * 100);
    return (
      <section className={box}>
        <h2 {...headingProps}>
          {t(total > 1 ? `Processing ${progress.index + 1} of ${total}` : 'Processing')}
        </h2>
        <progress
          value={percent}
          max={100}
          aria-label={t('Progress')}
          className="progress w-full"
        />
        <div className="mt-2 flex justify-between gap-4 text-sm">
          <p role="status">{t(progress.stage)}…</p>
          <p>{percent}%</p>
        </div>
        {total > 1 && <FileList items={items} showStatus />}
        <Button variant="outline" onClick={backToSettings} className="mt-5">
          {t('Cancel')}
        </Button>
        <AdSlot slot="processing" format="wide" reservedHeight={250} />
      </section>
    );
  }

  const { Editor } = runtime;
  return (
    <section className={box}>
      <h2 {...headingProps}>{t('Settings')}</h2>
      <div className="settings space-y-6">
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
          label={together?.label}
          onMove={together ? move : undefined}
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
          <Button onClick={start} disabled={tooFew} className="h-14 px-10 text-xl">
            {t('Start')}
          </Button>
          <Button variant="outline" onClick={onReset} className="h-14 px-6">
            {t('Start over')}
          </Button>
        </div>
        {tooFew && <p>{t(`Add at least ${together.minFiles} files to continue.`)}</p>}
      </div>
    </section>
  );
}

const allGood = (outcomes: Outcome[]) =>
  outcomes.every(({ error, results }) => !error && !needsWork(results[0]?.checks ?? []));

function summarise(outcomes: Outcome[], reportOnly = false): string {
  const done = outcomes.filter((outcome) => !outcome.error);
  const [only] = outcomes;
  if (outcomes.length > 1) {
    return done.length === outcomes.length
      ? `All ${done.length} files are ready`
      : `${done.length} of ${outcomes.length} files are ready`;
  }
  if (!only || only.error) return 'This file couldn’t be processed';
  if (reportOnly) {
    return needsWork(only.results[0]?.checks ?? [])
      ? 'This file needs changes'
      : 'This file meets the requirements';
  }
  return only.results.length > 1
    ? `Your ${only.results.length} files are ready`
    : 'Your file is ready';
}
