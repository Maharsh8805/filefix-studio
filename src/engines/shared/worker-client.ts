import * as Comlink from 'comlink';
import { ToolError, type ErrorCode } from './errors';

/** Errors cross the worker boundary as plain codes, because class instances don't survive it. */
export type WorkerReply<T> =
  { ok: true; value: T } | { ok: false; code: ErrorCode; fileName?: string };

export type ReportStage = (ratio: number, stage: string) => void;

export async function toReply<T>(task: () => Promise<T>): Promise<WorkerReply<T>> {
  try {
    return { ok: true, value: await task() };
  } catch (error) {
    if (error instanceof ToolError) {
      return { ok: false, code: error.code, fileName: error.fileName };
    }
    return { ok: false, code: 'engine-failed' };
  }
}

type Options<Api> = {
  spawn: () => Worker;
  /** Loads the engine on the page itself, for browsers whose workers can't draw. */
  loadLocally?: () => Promise<Api>;
};

/**
 * Runs calls in one worker. Cancelling or crashing ends it, and the next call starts a new one.
 * A cancelled call leaves the worker alone while another call still needs it.
 */
export function createEngineClient<Api>({ spawn, loadLocally }: Options<Api>) {
  type Remote = Comlink.Remote<Api>;
  let handle: { worker: Worker; api: Remote; calls: number } | undefined;

  return function call<T>(
    signal: AbortSignal,
    task: (api: Remote) => Promise<WorkerReply<T>>,
  ): Promise<T> {
    return new Promise((resolve, reject) => {
      if (signal.aborted) return reject(new ToolError('cancelled'));
      const local = loadLocally && typeof OffscreenCanvas === 'undefined';
      if (!local && !handle) {
        const worker = spawn();
        handle = { worker, api: Comlink.wrap<Api>(worker), calls: 0 };
      }
      const current = local ? undefined : handle;
      if (current) current.calls++;

      const endWorker = () => {
        current?.worker.terminate();
        if (handle === current) handle = undefined;
      };
      const onAbort = () => {
        settle(() => reject(new ToolError('cancelled')));
        if (current?.calls === 0) endWorker();
      };
      const onError = () => {
        settle(() => reject(new ToolError('engine-failed')));
        endWorker();
      };
      let settled = false;
      const settle = (finish: () => void) => {
        if (settled) return;
        settled = true;
        if (current) current.calls--;
        signal.removeEventListener('abort', onAbort);
        current?.worker.removeEventListener('error', onError);
        finish();
      };
      signal.addEventListener('abort', onAbort);
      current?.worker.addEventListener('error', onError);

      const running = current
        ? task(current.api)
        : loadLocally!().then((api) => task(api as unknown as Remote));
      running.then(
        (result) =>
          settle(() =>
            result.ok ? resolve(result.value) : reject(new ToolError(result.code, result.fileName)),
          ),
        onError,
      );
    });
  };
}

/** Passes progress to the page. When running locally, it's also where a cancelled job stops. */
export function progressReporter(signal: AbortSignal, report: ReportStage) {
  return Comlink.proxy<ReportStage>((ratio, stage) => {
    if (signal.aborted) throw new ToolError('cancelled');
    report(ratio, stage);
  });
}
