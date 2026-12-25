import { FlipHorizontal2, FlipVertical2, RotateCcw, RotateCw } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { previewImage } from '@/engines/image/client';
import {
  centredRect,
  cropAtRatio,
  dragCorner,
  editRect,
  moveRect,
  type Corner,
} from '@/engines/image/crop-rect';
import type { ImagePreview, Rect, Rotation } from '@/engines/image/types';
import { errorMessage, toErrorCode } from '@/engines/shared/errors';
import { t } from '@/lib/translate';
import type { CropSettings } from '@/tools/runtime/image-crop';
import { imageLimits } from '@/tools/runtime/image-shared';
import type { EditorProps } from '@/tools/runtime/types';
import { INPUT_CLASS } from './settings-panel';

const PREVIEW_EDGE = 1200;
const RATIOS: { value: CropSettings['ratio']; label: string; ratio: number | null }[] = [
  { value: 'free', label: 'Free', ratio: null },
  { value: '1:1', label: 'Square 1:1', ratio: 1 },
  { value: '4:5', label: 'Portrait 4:5', ratio: 4 / 5 },
  { value: '16:9', label: 'Wide 16:9', ratio: 16 / 9 },
  { value: '35:45', label: 'Passport 35 × 45 mm', ratio: 35 / 45 },
];
const CORNERS: Record<Corner, string> = {
  nw: '-top-3 -left-3 cursor-nwse-resize',
  ne: '-top-3 -right-3 cursor-nesw-resize',
  sw: '-bottom-3 -left-3 cursor-nesw-resize',
  se: '-right-3 -bottom-3 cursor-nwse-resize',
};
const SIDES: { key: keyof Rect; label: string }[] = [
  { key: 'x', label: 'Left' },
  { key: 'y', label: 'Top' },
  { key: 'width', label: 'Width' },
  { key: 'height', label: 'Height' },
];

export type CropValue = Pick<CropSettings, 'rotate' | 'flipX' | 'flipY' | 'crop'>;

type CropAreaProps = {
  file: File;
  settings: CropValue;
  /** Width divided by height, or null for any shape. */
  ratio: number | null;
  onChange: (changes: Partial<CropValue>) => void;
  /** Shows where a face should go. */
  faceGuide?: boolean;
  /** Extra controls, given the size of the image after turning it. */
  children?: (image: { width: number; height: number }) => ReactNode;
};

export function CropEditor({ file, settings, onChange }: EditorProps<CropSettings>) {
  const ratioOf = (value: CropSettings['ratio']) =>
    RATIOS.find((option) => option.value === value)?.ratio ?? null;
  return (
    <CropArea file={file} settings={settings} ratio={ratioOf(settings.ratio)} onChange={onChange}>
      {(image) => (
        <label className="col-span-2 font-medium sm:col-span-1">
          {t('Shape')}
          <select
            value={settings.ratio}
            onChange={(event) => {
              const value = event.target.value as CropSettings['ratio'];
              onChange({ ratio: value, crop: centredRect(image, ratioOf(value)) });
            }}
            className={`${INPUT_CLASS} mt-1.5`}
          >
            {RATIOS.map((option) => (
              <option key={option.value} value={option.value}>
                {t(option.label)}
              </option>
            ))}
          </select>
        </label>
      )}
    </CropArea>
  );
}

export function CropArea({ file, settings, ratio, onChange, faceGuide, children }: CropAreaProps) {
  const [preview, setPreview] = useState<ImagePreview | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; rect: Rect; corner: Corner | null } | null>(null);
  const { rotate, flipX, flipY } = settings;

  useEffect(() => {
    const controller = new AbortController();
    previewImage(file, PREVIEW_EDGE, imageLimits().maxMegapixels, controller.signal).then(
      setPreview,
      (error) => {
        const code = toErrorCode(error);
        if (code !== 'cancelled') setProblem(errorMessage(code));
      },
    );
    return () => controller.abort();
  }, [file]);

  const draw = useCallback(
    (canvas: HTMLCanvasElement | null) => {
      if (!canvas || !preview) return;
      const { bitmap } = preview;
      const sideways = rotate % 180 !== 0;
      canvas.width = sideways ? bitmap.height : bitmap.width;
      canvas.height = sideways ? bitmap.width : bitmap.height;
      const context = canvas.getContext('2d');
      if (!context) return;
      context.translate(canvas.width / 2, canvas.height / 2);
      context.scale(flipX ? -1 : 1, flipY ? -1 : 1);
      context.rotate((rotate * Math.PI) / 180);
      context.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2);
    },
    [preview, rotate, flipX, flipY],
  );

  if (problem) return <p role="alert">{t(problem)}</p>;
  if (!preview) {
    return (
      <p data-opening className="text-muted-foreground">
        {t('Opening image…')}
      </p>
    );
  }

  const sized = (turn: Rotation) =>
    turn % 180 === 0
      ? { width: preview.width, height: preview.height }
      : { width: preview.height, height: preview.width };
  const image = sized(rotate);
  const rect = cropAtRatio(settings.crop, ratio) ?? centredRect(image, ratio);
  const percent = (value: number, total: number) => `${(value / total) * 100}%`;

  function turn(by: 90 | 270) {
    const next = ((rotate + by) % 360) as Rotation;
    onChange({ rotate: next, crop: centredRect(sized(next), ratio) });
  }

  /** One handler covers the area and its corners, which are marked with data-corner. */
  function startDrag(event: PointerEvent<HTMLElement>) {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const corner = ((event.target as HTMLElement).dataset.corner ?? null) as Corner | null;
    drag.current = { x: event.clientX, y: event.clientY, rect, corner };
  }

  function endDrag() {
    drag.current = null;
  }

  function continueDrag(event: PointerEvent<HTMLElement>) {
    const start = drag.current;
    const box = stage.current?.getBoundingClientRect();
    if (!start || !box) return;
    const dx = ((event.clientX - start.x) / box.width) * image.width;
    const dy = ((event.clientY - start.y) / box.height) * image.height;
    onChange({
      crop: start.corner
        ? dragCorner(start.rect, start.corner, dx, dy, image, ratio)
        : moveRect(start.rect, dx, dy, image),
    });
  }

  return (
    <div className="space-y-5">
      {/* The number fields below do the same job for keyboard and screen reader users. */}
      <div aria-hidden className="overflow-hidden rounded-lg border bg-surface p-4">
        <div ref={stage} data-testid="crop-stage" className="relative mx-auto w-fit">
          <canvas ref={draw} className="block max-h-[60vh] max-w-full" />
          <div className="absolute inset-0 overflow-hidden">
            <div
              className="absolute shadow-[0_0_0_9999px_rgb(0_0_0/0.55)]"
              style={{
                left: percent(rect.x, image.width),
                top: percent(rect.y, image.height),
                width: percent(rect.width, image.width),
                height: percent(rect.height, image.height),
              }}
            />
          </div>
          <div
            onPointerDown={startDrag}
            onPointerMove={continueDrag}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            className="absolute cursor-move touch-none border-2 border-white outline outline-black/60"
            style={{
              left: percent(rect.x, image.width),
              top: percent(rect.y, image.height),
              width: percent(rect.width, image.width),
              height: percent(rect.height, image.height),
            }}
          >
            {faceGuide && (
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 size-full"
              >
                <ellipse
                  cx="50"
                  cy="46"
                  rx="28"
                  ry="34"
                  fill="none"
                  stroke="white"
                  strokeWidth="2"
                  strokeDasharray="6 5"
                  vectorEffect="non-scaling-stroke"
                  className="drop-shadow-[0_0_1px_black]"
                />
              </svg>
            )}
            {(Object.keys(CORNERS) as Corner[]).map((corner) => (
              <span
                key={corner}
                data-corner={corner}
                className={`absolute size-6 touch-none rounded-full border-2 border-white bg-primary ${CORNERS[corner]}`}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => turn(270)}>
          <RotateCcw aria-hidden /> {t('Rotate left')}
        </Button>
        <Button variant="outline" onClick={() => turn(90)}>
          <RotateCw aria-hidden /> {t('Rotate right')}
        </Button>
        <Button variant="outline" aria-pressed={flipX} onClick={() => onChange({ flipX: !flipX })}>
          <FlipVertical2 aria-hidden /> {t('Flip horizontally')}
        </Button>
        <Button variant="outline" aria-pressed={flipY} onClick={() => onChange({ flipY: !flipY })}>
          <FlipHorizontal2 aria-hidden /> {t('Flip vertically')}
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        {children?.(image)}
        {SIDES.map(({ key, label }) => (
          <label key={key} className="font-medium">
            {t(label)} (px)
            <CropNumber
              value={Math.round(rect[key])}
              onCommit={(value) => onChange({ crop: editRect(rect, key, value, image, ratio) })}
            />
          </label>
        ))}
      </div>
    </div>
  );
}

/** Applies on blur or Enter, so a half-typed number isn't corrected while someone is typing. */
function CropNumber({ value, onCommit }: { value: number; onCommit: (value: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  function commit() {
    const number = Number(draft);
    if (draft && Number.isFinite(number)) onCommit(number);
    setDraft(null);
  }
  return (
    <input
      type="number"
      inputMode="numeric"
      min={0}
      value={draft ?? value}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => event.key === 'Enter' && commit()}
      className={`${INPUT_CLASS} mt-1.5`}
    />
  );
}
