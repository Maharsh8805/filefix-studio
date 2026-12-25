import { ArrowDown, ArrowUp, GripVertical, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { formatBytes } from '@/lib/format';
import { t } from '@/lib/translate';
import { FileThumb } from './file-thumb';
import type { FileItem } from './tool-app';

const STATUS = { waiting: 'Waiting', working: 'Working', done: 'Done', failed: 'Failed' };
const ICON_BUTTON = 'hover:bg-surface rounded-md p-2.5 disabled:opacity-30 [&_svg]:size-4';

type Props = {
  items: FileItem[];
  /** Shows each file's status instead of its size. */
  showStatus?: boolean;
  label?: string;
  onRemove?: (id: number) => void;
  onAdd?: (files: File[]) => void;
  onMove?: (from: number, to: number) => void;
};

export function FileList({ items, showStatus, label, onRemove, onAdd, onMove }: Props) {
  const [dragging, setDragging] = useState<number | null>(null);
  const sortable = onMove && items.length > 1;

  // Listens on the window because moving the held row in the page would end a pointer capture.
  useEffect(() => {
    if (dragging === null) return;
    const continueDrag = (event: PointerEvent) => {
      const row = document
        .elementFromPoint(event.clientX, event.clientY)
        ?.closest<HTMLElement>('[data-file-id]');
      const over = Number(row?.dataset.fileId);
      const from = items.findIndex((item) => item.id === dragging);
      const to = items.findIndex((item) => item.id === over);
      if (from === -1 || to === -1 || from === to) return;
      // Redraw now. Otherwise the next event would repeat this move using the old positions.
      flushSync(() => onMove?.(from, to));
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
  }, [dragging, items, onMove]);

  return (
    <div className="mt-4">
      {sortable && label && <p className="mb-2 font-medium">{t(label)}</p>}
      <ul
        aria-label={t('Files')}
        className="max-h-96 divide-y-2 overflow-y-auto rounded-xl border-2"
      >
        {items.map(({ id, file, status }, index) => (
          <li
            key={id}
            data-file-id={id}
            className={`flex min-h-16 items-center gap-1 py-2 pr-4 pl-2.5 ${
              dragging === id ? 'bg-primary-soft' : ''
            }`}
          >
            {sortable && (
              // Dragging is a shortcut. The arrow buttons do the same job for everyone.
              <span
                aria-hidden
                data-testid="drag-handle"
                onPointerDown={(event) => {
                  event.preventDefault();
                  setDragging(id);
                }}
                className="-ml-1.5 cursor-grab touch-none p-2.5 text-muted-foreground"
              >
                <GripVertical className="size-4" />
              </span>
            )}
            <FileThumb file={file} />
            <span className="flex min-w-0 flex-1 flex-col sm:flex-row sm:items-center sm:gap-3">
              <span className="line-clamp-2 min-w-0 flex-1 break-all">{file.name}</span>
              <span className="whitespace-nowrap text-muted-foreground">
                {showStatus ? t(STATUS[status]) : formatBytes(file.size)}
              </span>
            </span>
            {sortable && (
              <>
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => onMove(index, index - 1)}
                  aria-label={t(`Move ${file.name} up`)}
                  className={ICON_BUTTON}
                >
                  <ArrowUp aria-hidden />
                </button>
                <button
                  type="button"
                  disabled={index === items.length - 1}
                  onClick={() => onMove(index, index + 1)}
                  aria-label={t(`Move ${file.name} down`)}
                  className={ICON_BUTTON}
                >
                  <ArrowDown aria-hidden />
                </button>
              </>
            )}
            {onRemove && (
              <button
                type="button"
                onClick={() => onRemove(id)}
                aria-label={t(`Remove ${file.name}`)}
                className={`-mr-2 ${ICON_BUTTON}`}
              >
                <X aria-hidden />
              </button>
            )}
          </li>
        ))}
      </ul>
      {onAdd && (
        <label className="mt-1 inline-flex min-h-11 cursor-pointer items-center rounded font-semibold text-primary underline focus-within:outline-3 focus-within:outline-primary">
          {t('Add more files')}
          <input
            type="file"
            multiple
            className="sr-only"
            onChange={(event) => {
              onAdd([...(event.target.files ?? [])]);
              event.target.value = '';
            }}
          />
        </label>
      )}
    </div>
  );
}
