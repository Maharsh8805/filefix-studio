import type * as Ort from 'onnxruntime-web';
import { ORT_URL, type EngineFile } from '@/config/vendor';
import { ToolError } from '../shared/errors';
import type { ReportStage } from '../shared/worker-client';
import { loadFiles } from './assets';

type Runtime = typeof Ort;
type Backend = 'cpu' | 'gpu';
export type Model = {
  backend: Backend;
  /** Runs the model on one input, and returns its outputs by name. */
  run(data: Float32Array, dims: number[]): Promise<Record<string, Float32Array>>;
};

/**
 * WebGPU needs a build that waits for the graphics card through JSPI. Browsers without JSPI would
 * need a 29 MB build, so they use the processor.
 */
export async function hasGpu(): Promise<boolean> {
  try {
    if (!('Suspending' in WebAssembly) || !('gpu' in navigator)) return false;
    const gpu = navigator.gpu as { requestAdapter(): Promise<{ info?: object } | null> };
    return (await gpu.requestAdapter()) !== null;
  } catch {
    return false;
  }
}

const runtimes = new Map<Backend, Promise<Runtime>>();

/** Served as separate files, because bundling would copy every build of the engine into the site. */
function loadRuntime(backend: Backend, wasm: Uint8Array): Promise<Runtime> {
  let runtime = runtimes.get(backend);
  if (!runtime) {
    runtime = (async () => {
      const file = backend === 'gpu' ? 'ort-gpu.js' : 'ort-cpu.js';
      const url = new URL(ORT_URL + file, self.location.origin).href;
      const ort = (await import(/* turbopackIgnore: true */ url)) as Runtime;
      // Threads need cross-origin isolation, which would break ads.
      ort.env.wasm.numThreads = 1;
      ort.env.wasm.wasmBinary = wasm.buffer as ArrayBuffer;
      return ort;
    })().catch(() => {
      runtimes.delete(backend);
      throw new ToolError('download-failed');
    });
    runtimes.set(backend, runtime);
  }
  return runtime;
}

const models = new Map<string, Promise<Model>>();

async function openModel(name: EngineFile, backend: Backend, report: ReportStage): Promise<Model> {
  const files = await loadFiles([backend === 'gpu' ? 'gpu' : 'cpu', name], report);
  report(0, 'Starting engine');
  const ort = await loadRuntime(backend, files[0]!);
  const session = await ort.InferenceSession.create(files[1]!, {
    executionProviders: [backend === 'gpu' ? 'webgpu' : 'wasm'],
  });
  return {
    backend,
    async run(data, dims) {
      const input = new ort.Tensor('float32', data, dims);
      const results = await session.run({ [session.inputNames[0]!]: input });
      const outputs: Record<string, Float32Array> = {};
      for (const [key, tensor] of Object.entries(results)) {
        outputs[key] = (await tensor.getData()) as Float32Array;
        tensor.dispose();
      }
      return outputs;
    },
  };
}

/** Opens a model once and keeps it for the next file. */
export function loadModel(
  name: EngineFile,
  report: ReportStage,
  backend: Backend = 'cpu',
): Promise<Model> {
  const key = `${name}-${backend}`;
  let model = models.get(key);
  if (!model) {
    model = openModel(name, backend, report).catch((error: unknown) => {
      models.delete(key);
      throw error;
    });
    models.set(key, model);
  }
  return model;
}
