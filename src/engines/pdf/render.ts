import type { PDFDocumentProxy } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { PDFJS_URL } from '@/config/vendor';
import { ToolError } from '../shared/errors';

type Canvas = OffscreenCanvas | HTMLCanvasElement;
type CanvasPair = { canvas: Canvas | null; context: unknown };

/** One canvas limit on iOS is about 16.7 million pixels. */
const MAX_PIXELS = 16e6;

function createCanvas(width: number, height: number): Canvas {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(width, height);
  return Object.assign(document.createElement('canvas'), { width, height });
}

const context2d = (canvas: Canvas) =>
  canvas.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D | null;

/** PDF.js normally uses page elements, which a worker doesn't have. */
class EngineCanvasFactory {
  create(width: number, height: number): CanvasPair {
    const canvas = createCanvas(width, height);
    return { canvas, context: context2d(canvas) };
  }
  reset({ canvas }: CanvasPair, width: number, height: number) {
    if (canvas) Object.assign(canvas, { width, height });
  }
  getNoAlphaContext(canvas: Canvas) {
    return canvas.getContext('2d', { alpha: false, willReadFrequently: true });
  }
  destroy(pair: CanvasPair) {
    if (pair.canvas) Object.assign(pair.canvas, { width: 0, height: 0 });
    pair.canvas = pair.context = null;
  }
}

/** SVG filters also need page elements. Without them only rare mask effects look different. */
class NoFilterFactory {
  addFilter = () => 'none';
  addHCMFilter = () => 'none';
  addAlphaFilter = () => 'none';
  addLuminosityFilter = () => 'none';
  addKnockoutFilter = () => 'none';
  addHighlightHCMFilter = () => 'none';
  addSelectionHCMFilter = () => 'none';
  addSelectionFilter = () => 'none';
  createSelectionStyle = () => null;
  destroy() {}
}

async function loadPdfjs() {
  try {
    // The legacy build supports browsers a few years old. With the worker code already loaded,
    // PDF.js runs in this thread instead of starting another worker.
    const [pdfjs, worker] = await Promise.all([
      import('pdfjs-dist/legacy/build/pdf.mjs'),
      import('pdfjs-dist/legacy/build/pdf.worker.mjs'),
    ]);
    (globalThis as { pdfjsWorker?: unknown }).pdfjsWorker = worker;
    return pdfjs;
  } catch {
    throw new ToolError('download-failed');
  }
}

export type PageRenderer = {
  pages: number;
  /** Page size in points, after any rotation. */
  render: (
    page: number,
    dpi: number,
  ) => Promise<{ image: ImageData; width: number; height: number }>;
  close: () => Promise<void>;
};

export async function openRenderer(bytes: Uint8Array): Promise<PageRenderer> {
  const pdfjs = await loadPdfjs();
  const base = new URL(PDFJS_URL, self.location.origin).href;
  const task = pdfjs.getDocument({
    // PDF.js takes ownership of the data it is given.
    data: bytes.slice(),
    CanvasFactory: EngineCanvasFactory,
    FilterFactory: NoFilterFactory,
    disableFontFace: true,
    useSystemFonts: false,
    useWorkerFetch: true,
    isOffscreenCanvasSupported: typeof OffscreenCanvas !== 'undefined',
    cMapUrl: `${base}cmaps/`,
    cMapPacked: true,
    standardFontDataUrl: `${base}fonts/`,
    wasmUrl: `${base}wasm/`,
    iccUrl: `${base}iccs/`,
    verbosity: 0,
  });
  let document: PDFDocumentProxy;
  try {
    document = await task.promise;
  } catch (error) {
    const locked = error instanceof Error && error.name === 'PasswordException';
    throw new ToolError(locked ? 'password-protected' : 'corrupt-file');
  }

  return {
    pages: document.numPages,
    async render(pageNumber, dpi) {
      const page = await document.getPage(pageNumber);
      const natural = page.getViewport({ scale: 1 });
      const area = natural.width * natural.height;
      const scale = Math.min(dpi / 72, Math.sqrt(MAX_PIXELS / area));
      const viewport = page.getViewport({ scale });
      const width = Math.max(1, Math.floor(viewport.width));
      const height = Math.max(1, Math.floor(viewport.height));
      const canvas = createCanvas(width, height);
      const context = context2d(canvas);
      if (!context) throw new ToolError('unsupported-browser');
      // "print" draws without waiting for screen refreshes, which background tabs pause.
      await page.render({
        canvas: null,
        canvasContext: context,
        viewport,
        background: '#ffffff',
        intent: 'print',
      }).promise;
      const image = context.getImageData(0, 0, width, height);
      Object.assign(canvas, { width: 0, height: 0 });
      page.cleanup();
      return { image, width: natural.width, height: natural.height };
    },
    close: () => task.destroy(),
  };
}
