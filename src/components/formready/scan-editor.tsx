import { ScanSearch } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Button } from '@/components/ui/button';
import { findPage, previewImage } from '@/engines/image/client';
import { isUsable, type Point, type Quad } from '@/engines/image/page-corners';
import type { ImagePreview } from '@/engines/image/types';
import { errorMessage, toErrorCode } from '@/engines/shared/errors';
import { t } from '@/lib/translate';
import { imageLimits } from '@/tools/runtime/image-shared';
import type { EditorProps } from '@/tools/runtime/types';

const PREVIEW_EDGE = 1200;
const NAMES = ['Top left', 'Top right', 'Bottom right', 'Bottom left'];
/** Used when no page is found, so the handles are easy to see and grab. */
const INSET: Quad = [
  { x: 0.05, y: 0.05 },
  { x: 0.95, y: 0.05 },
  { x: 0.95, y: 0.95 },
  { x: 0.05, y: 0.95 },
];
const KEYS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};
const clamp = (value: number) => Math.min(1, Math.max(0, value));

type Settings = { corners: Quad | null };

export function ScanEditor({ file, settings, onChange }: EditorProps<Settings>) {
  const [preview, setPreview] = useState<ImagePreview | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [status, setStatus] = useState('Looking for the page…');
  const stage = useRef<HTMLDivElement>(null);
  const report = useRef(onChange);
  const hasCorners = useRef(settings.corners !== null);

  const search = useCallback(
    async (signal: AbortSignal) => {
      setStatus('Looking for the page…');
      const found = await findPage(file, imageLimits().maxMegapixels, signal).catch(() => null);
      if (signal.aborted) return;
      report.current({ corners: found ?? INSET });
      setStatus(
        found
          ? 'Page found. Move a corner if it isn’t quite right.'
          : 'No clear page edge was found. Move the four corners onto the page.',
      );
    },
    [file],
  );

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    previewImage(file, PREVIEW_EDGE, imageLimits().maxMegapixels, signal).then(
      (image) => {
        setPreview(image);
        if (hasCorners.current) setStatus('Move a corner if it isn’t quite right.');
        else void search(signal);
      },
      (error) => {
        const code = toErrorCode(error);
        if (code !== 'cancelled') setProblem(errorMessage(code));
      },
    );
    return () => controller.abort();
  }, [file, search]);

  const draw = useCallback(
    (canvas: HTMLCanvasElement | null) => {
      if (!canvas || !preview) return;
      canvas.width = preview.bitmap.width;
      canvas.height = preview.bitmap.height;
      canvas.getContext('2d')?.drawImage(preview.bitmap, 0, 0);
    },
    [preview],
  );

  if (problem) return <p role="alert">{t(problem)}</p>;
  if (!preview) {
    return (
      <p data-opening className="text-muted-foreground">
        {t('Opening image…')}
      </p>
    );
  }
  const { corners } = settings;

  function move(index: number, point: Point) {
    if (!corners || !preview) return;
    const next = corners.with(index, { x: clamp(point.x), y: clamp(point.y) }) as Quad;
    const { width, height } = preview;
    // Crossed or folded corners can't be straightened.
    if (!isUsable(next.map(({ x, y }) => ({ x: x * width, y: y * height })) as Quad)) return;
    onChange({ corners: next });
  }

  function nudge(event: KeyboardEvent, index: number) {
    const step = KEYS[event.key];
    if (!step || !corners) return;
    event.preventDefault();
    const size = event.shiftKey ? 0.02 : 0.002;
    const { x, y } = corners[index]!;
    move(index, { x: x + step[0] * size, y: y + step[1] * size });
  }

  return (
    <div className="space-y-4">
      <p role="status">{t(status)}</p>
      <div className="overflow-hidden rounded-lg border bg-surface p-5">
        <div ref={stage} data-testid="scan-stage" className="relative mx-auto w-fit">
          <canvas ref={draw} className="block max-h-[60vh] max-w-full" />
          {corners && (
            <>
              <svg
                aria-hidden
                viewBox="0 0 1 1"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 size-full"
              >
                <path
                  d={`M0 0H1V1H0Z M${corners.map(({ x, y }) => `${x} ${y}`).join('L')}Z`}
                  fillRule="evenodd"
                  className="fill-black/50"
                />
                <polygon
                  points={corners.map(({ x, y }) => `${x},${y}`).join(' ')}
                  fill="none"
                  strokeWidth="3"
                  vectorEffect="non-scaling-stroke"
                  className="stroke-primary"
                />
              </svg>
              {corners.map((corner, index) => (
                <button
                  key={NAMES[index]}
                  type="button"
                  aria-label={t(`${NAMES[index]} corner. Use the arrow keys to move it.`)}
                  onKeyDown={(event) => nudge(event, index)}
                  onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
                  onPointerMove={(event) => {
                    const box = stage.current?.getBoundingClientRect();
                    if (!box || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
                    move(index, {
                      x: (event.clientX - box.left) / box.width,
                      y: (event.clientY - box.top) / box.height,
                    });
                  }}
                  className="focus-visible:ring-ring absolute size-8 -translate-1/2 cursor-move touch-none rounded-full border-2 border-white bg-primary/60 outline outline-black/60 focus-visible:ring-4"
                  style={{ left: `${corner.x * 100}%`, top: `${corner.y * 100}%` }}
                />
              ))}
            </>
          )}
        </div>
      </div>
      <Button
        variant="outline"
        disabled={!corners}
        onClick={() => void search(new AbortController().signal)}
      >
        <ScanSearch aria-hidden /> {t('Find the page again')}
      </Button>
    </div>
  );
}
