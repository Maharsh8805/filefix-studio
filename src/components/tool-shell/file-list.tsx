import { X } from 'lucide-react';
import { formatBytes } from '@/lib/format';
import type { FileItem } from './tool-app';

const STATUS = { waiting: 'Waiting', working: 'Working', done: 'Done', failed: 'Failed' };

type Props = {
  items: FileItem[];
  onRemove?: (id: number) => void;
  onAdd?: (files: File[]) => void;
};

export function FileList({ items, onRemove, onAdd }: Props) {
  const progress = !onAdd && !onRemove;
  return (
    <div className="mt-4">
      <ul aria-label="Files" className="max-h-72 divide-y overflow-y-auto rounded-lg border">
        {items.map(({ id, file, status }) => (
          <li key={id} className="flex min-h-12 items-center gap-3 px-4 py-1 text-sm">
            <span className="min-w-0 flex-1 truncate">{file.name}</span>
            <span className="whitespace-nowrap text-muted-foreground">
              {progress && items.length > 1 ? STATUS[status] : formatBytes(file.size)}
            </span>
            {onRemove && (
              <button
                type="button"
                onClick={() => onRemove(id)}
                aria-label={`Remove ${file.name}`}
                className="-mr-2 rounded-md p-2.5 hover:bg-surface"
              >
                <X aria-hidden className="size-4" />
              </button>
            )}
          </li>
        ))}
      </ul>
      {onAdd && (
        <label className="mt-1 inline-flex min-h-11 cursor-pointer items-center rounded text-sm font-semibold text-primary underline focus-within:outline-3 focus-within:outline-primary">
          Add more files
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
