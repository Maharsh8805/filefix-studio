import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createEngineClient, type WorkerReply } from '@/engines/shared/worker-client';

vi.mock('comlink', () => ({ wrap: () => ({}), proxy: (value: unknown) => value }));

const terminate = vi.fn();
const spawn = vi.fn(() => Object.assign(new EventTarget(), { terminate }) as unknown as Worker);

function pending() {
  let finish!: (reply: WorkerReply<string>) => void;
  const reply = new Promise<WorkerReply<string>>((resolve) => (finish = resolve));
  return { task: () => reply, finish: () => finish({ ok: true, value: 'done' }) };
}

describe('engine client', () => {
  beforeEach(() => vi.clearAllMocks());

  it('keeps the worker when a cancelled call was sharing it', async () => {
    const call = createEngineClient<object>({ spawn });
    const preview = new AbortController();
    const job = pending();
    const first = call(preview.signal, pending().task);
    const second = call(new AbortController().signal, job.task);
    preview.abort();
    await expect(first).rejects.toMatchObject({ code: 'cancelled' });
    expect(terminate).not.toHaveBeenCalled();
    job.finish();
    await expect(second).resolves.toBe('done');
  });

  it('ends the worker when its only call is cancelled, then starts a new one', async () => {
    const call = createEngineClient<object>({ spawn });
    const controller = new AbortController();
    const only = call(controller.signal, pending().task);
    controller.abort();
    await expect(only).rejects.toMatchObject({ code: 'cancelled' });
    expect(terminate).toHaveBeenCalledOnce();
    const next = pending();
    const result = call(new AbortController().signal, next.task);
    next.finish();
    await result;
    expect(spawn).toHaveBeenCalledTimes(2);
  });

  it('fails every call when the worker crashes', async () => {
    const call = createEngineClient<object>({ spawn });
    const calls = [1, 2].map(() => call(new AbortController().signal, pending().task));
    const worker = spawn.mock.results[0]!.value as unknown as EventTarget;
    worker.dispatchEvent(new Event('error'));
    for (const result of calls) {
      await expect(result).rejects.toMatchObject({ code: 'engine-failed' });
    }
  });
});
