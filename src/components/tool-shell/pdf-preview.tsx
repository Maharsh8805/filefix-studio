import { useCallback, useEffect, useState } from 'react';
import { pdfThumbnails } from '@/engines/pdf/client';
import { t } from '@/lib/translate';

const MAX_PAGES = 6;

export function Thumbnail({ bitmap, page }: { bitmap: ImageBitmap; page: number }) {
  const draw = useCallback(
    (canvas: HTMLCanvasElement | null) => {
      if (!canvas) return;
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      canvas.getContext('2d')?.drawImage(bitmap, 0, 0);
    },
    [bitmap],
  );
  return (
    <canvas ref={draw} role="img" aria-label={t(`Page ${page}`)} className="h-auto w-full border" />
  );
}

/** The first pages of a finished PDF. If they can't be drawn, the download still works. */
export function PdfPreview({ blob }: { blob: Blob }) {
  const [pages, setPages] = useState<ImageBitmap[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    pdfThumbnails(blob, MAX_PAGES, 320, controller.signal).then(setPages, () => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => controller.abort();
  }, [blob]);

  if (failed) return null;
  return (
    <div className="grid min-h-44 grid-cols-2 items-start gap-4 rounded-lg border bg-surface p-4 sm:grid-cols-6">
      {pages ? (
        pages.map((bitmap, index) => <Thumbnail key={index} bitmap={bitmap} page={index + 1} />)
      ) : (
        <p className="col-span-full text-sm text-muted-foreground">{t('Loading preview…')}</p>
      )}
    </div>
  );
}
