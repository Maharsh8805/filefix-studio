import { Check, CircleAlert, Download } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { downloadBlob, downloadZip } from '@/lib/download';
import { formatBytes } from '@/lib/format';
import type { ToolResult } from '@/tools/runtime/types';
import { BeforeAfter } from './before-after';
import type { FileItem } from './tool-app';

export function ResultView({ items }: { items: FileItem[] }) {
  const [zipping, setZipping] = useState(false);
  const [zipFailed, setZipFailed] = useState(false);
  const results = items.flatMap((item) => item.result ?? []);

  async function downloadAll() {
    setZipping(true);
    setZipFailed(false);
    try {
      await downloadZip(results, 'filefix-studio.zip');
    } catch {
      setZipFailed(true);
    }
    setZipping(false);
  }

  return (
    <div className="space-y-5">
      {results.length > 1 && (
        <div>
          <Button onClick={downloadAll} disabled={zipping} className="h-12 px-6 text-base">
            <Download aria-hidden /> {zipping ? 'Preparing ZIP…' : 'Download all (ZIP)'}
          </Button>
          {zipFailed && (
            <p role="alert" className="mt-2 text-sm font-medium">
              The ZIP couldn’t be made. Download the files one at a time instead.
            </p>
          )}
        </div>
      )}
      <ul className="space-y-5">
        {items.map((item) => (
          <li key={item.id} className={items.length > 1 ? 'border-t pt-5' : ''}>
            {item.result ? (
              <Result file={item.file} result={item.result} preview={items.length === 1} />
            ) : (
              <div className="flex gap-3">
                <CircleAlert
                  aria-hidden
                  className="mt-0.5 size-5 shrink-0 text-red-700 dark:text-red-300"
                />
                <div className="min-w-0">
                  <p className="truncate font-semibold">{item.file.name}</p>
                  <p>{item.error}</p>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Result({ file, result, preview }: { file: File; result: ToolResult; preview: boolean }) {
  const { blob, fileName, details, target, notes } = result;
  const change = Math.round((1 - blob.size / file.size) * 100);
  return (
    <div className="space-y-4">
      {preview && blob.type.startsWith('image/') && <BeforeAfter before={file} after={blob} />}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate font-semibold">{fileName}</p>
          <p className="mt-1">
            <strong data-testid="result-size">{formatBytes(blob.size)}</strong>{' '}
            <span className="text-muted-foreground">
              (was {formatBytes(file.size)}
              {change > 0 && `, ${change}% smaller`}) · {details.join(' · ')}
            </span>
          </p>
          {target && (
            <p
              className={`mt-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold ${
                target.met
                  ? 'bg-green-100 text-green-900 dark:bg-green-950 dark:text-green-200'
                  : 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200'
              }`}
            >
              {target.met ? (
                <Check aria-hidden className="size-4" />
              ) : (
                <CircleAlert aria-hidden className="size-4" />
              )}
              {target.met ? `Yes, ${target.label}` : `Not ${target.label}`}
            </p>
          )}
        </div>
        <Button
          variant={preview ? 'default' : 'outline'}
          onClick={() => downloadBlob(blob, fileName)}
          aria-label={`Download ${fileName}`}
          className={preview ? 'h-12 px-6 text-base' : ''}
        >
          <Download aria-hidden /> Download
        </Button>
      </div>
      {notes.map((note) => (
        <p key={note} className="text-sm">
          {note}
        </p>
      ))}
    </div>
  );
}
