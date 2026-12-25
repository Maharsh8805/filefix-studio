import { ArrowLeft, ArrowRight, GripVertical, RotateCw, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { Button } from '@/components/ui/button';
import { ToolError, errorMessage, toErrorCode } from '@/engines/shared/errors';
import { streamPdfPages } from '@/engines/pdf/client';
import type { PagePlan } from '@/engines/pdf/types';
import { t } from '@/lib/translate';
import type { EditorProps } from '@/tools/runtime/types';
import { Thumbnail } from './pdf-preview';

type Settings = { pages: PagePlan | null };
const ICON = 'hover:bg-surface rounded-md p-2 disabled:opacity-30 [&_svg]:size-4';

/** Every page as a card that can be turned and, if allowed, moved or removed. */
export function PageGrid({
  file,
  settings,
  onChange,
  canMove = false,
}: EditorProps<Settings> & { canMove?: boolean }) {
  const [pictures, setPictures] = useState<ImageBitmap[]>([]);
  const [total, setTotal] = useState(0);
  const [problem, setProblem] = useState('');
  const [dragging, setDragging] = useState<number | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    streamPdfPages(file, 160, controller.signal, (index, count, bitmap) => {
      setTotal(count);
      setPictures((current) => {
        const next = [...current];
        next[index] = bitmap;
        return next;
      });
    }).catch((error: unknown) => {
      if (error instanceof ToolError && error.code === 'cancelled') return;
      setProblem(errorMessage(toErrorCode(error)));
    });
    return () => controller.abort();
  }, [file]);

  const plan = settings.pages ?? Array.from({ length: total }, (_, index) => ({ index, turn: 0 }));
  const update = (pages: PagePlan) => onChange({ pages });
  const turn = (at: number, by: number) =>
    update(plan.map((page, i) => (i === at ? { ...page, turn: (page.turn + by) % 360 } : page)));

  function move(from: number, to: number) {
    const next = [...plan];
    next.splice(to, 0, ...next.splice(from, 1));
    update(next);
  }

  // Listens on the window because moving the held card in the page would end a pointer capture.
  useEffect(() => {
    if (dragging === null) return;
    const continueDrag = (event: PointerEvent) => {
      const card = document
        .elementFromPoint(event.clientX, event.clientY)
        ?.closest<HTMLElement>('[data-page]');
      const from = plan.findIndex(({ index }) => index === dragging);
      const to = plan.findIndex(({ index }) => index === Number(card?.dataset.page ?? -1));
      if (from !== -1 && to !== -1 && from !== to) flushSync(() => move(from, to));
    };
    const endDrag = () => setDragging(null);
    window.addEventListener('pointermove', continueDrag);
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    return () => {
      window.removeEventListener('pointermove', continueDrag);
      window.removeEventListener('pointerup', endDrag);
      window.removeEventListener('pointercancel', endDrag);
    };
  });

  if (problem) return <p role="alert">{t(problem)}</p>;
  if (total === 0) {
    return (
      <p role="status" data-opening>
        {t('Loading pages…')}
      </p>
    );
  }
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <Button
          variant="outline"
          onClick={() => update(plan.map((page) => ({ ...page, turn: (page.turn + 90) % 360 })))}
        >
          <RotateCw aria-hidden /> {t('Turn all pages')}
        </Button>
        {settings.pages && (
          <Button variant="ghost" onClick={() => onChange({ pages: null })}>
            {t('Undo all changes')}
          </Button>
        )}
        <p role="status" className="text-sm text-muted-foreground">
          {t(plan.length === total ? `${total} pages` : `${plan.length} of ${total} pages kept`)}
        </p>
      </div>
      <ol
        aria-label={t('Pages')}
        className="grid max-h-[70vh] grid-cols-2 gap-3 overflow-y-auto rounded-lg border bg-surface p-3 sm:grid-cols-4 lg:grid-cols-5"
      >
        {plan.map(({ index, turn: angle }, at) => {
          const name = `page ${index + 1}`;
          return (
            <li
              key={index}
              data-page={index}
              className={`flex flex-col rounded-lg border bg-background p-2 ${dragging === index ? 'border-primary' : ''}`}
            >
              <div className="flex aspect-square items-center justify-center overflow-hidden">
                <div
                  style={{ transform: `rotate(${angle}deg)` }}
                  className="w-3/4 transition-transform"
                >
                  {pictures[index] && <Thumbnail bitmap={pictures[index]} page={index + 1} />}
                </div>
              </div>
              <div className="mt-1 flex items-center justify-between text-sm">
                <span className="flex items-center font-medium">
                  {canMove && (
                    // Dragging is a shortcut. The arrow buttons do the same job for everyone.
                    <span
                      aria-hidden
                      data-testid="drag-page"
                      onPointerDown={(event) => {
                        event.preventDefault();
                        setDragging(index);
                      }}
                      className="cursor-grab touch-none p-1.5 text-muted-foreground"
                    >
                      <GripVertical className="size-4" />
                    </span>
                  )}
                  {index + 1}
                </span>
                <button
                  type="button"
                  onClick={() => turn(at, 90)}
                  aria-label={t(`Turn ${name}`)}
                  className={ICON}
                >
                  <RotateCw aria-hidden />
                </button>
              </div>
              {canMove && (
                <div className="flex justify-between">
                  <button
                    type="button"
                    disabled={at === 0}
                    onClick={() => move(at, at - 1)}
                    aria-label={t(`Move ${name} earlier`)}
                    className={ICON}
                  >
                    <ArrowLeft aria-hidden />
                  </button>
                  <button
                    type="button"
                    disabled={plan.length === 1}
                    onClick={() => update(plan.filter((_, i) => i !== at))}
                    aria-label={t(`Remove ${name}`)}
                    className={ICON}
                  >
                    <X aria-hidden />
                  </button>
                  <button
                    type="button"
                    disabled={at === plan.length - 1}
                    onClick={() => move(at, at + 1)}
                    aria-label={t(`Move ${name} later`)}
                    className={ICON}
                  >
                    <ArrowRight aria-hidden />
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export const OrganiseGrid = (props: EditorProps<Settings>) => <PageGrid {...props} canMove />;
