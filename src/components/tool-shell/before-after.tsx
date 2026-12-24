import { useState } from 'react';
import { t } from '@/lib/translate';
import { BlobImage } from './blob-image';

type Size = { width: number; height: number };
const sizeOf = (image: HTMLImageElement): Size => ({
  width: image.naturalWidth,
  height: image.naturalHeight,
});

/** A slider when both images have the same shape, or just the result when they can't be compared. */
export function BeforeAfter({ before, after }: { before: Blob; after: Blob }) {
  const [position, setPosition] = useState(50);
  const [beforeSize, setBeforeSize] = useState<Size | null>(null);
  const [afterSize, setAfterSize] = useState<Size | null>(null);

  const comparable =
    beforeSize !== null &&
    afterSize !== null &&
    Math.abs(beforeSize.width / beforeSize.height / (afterSize.width / afterSize.height) - 1) <
      0.02;

  return (
    <div>
      <div className="relative mx-auto w-fit overflow-hidden rounded-lg border bg-surface">
        <BlobImage
          blob={after}
          alt={t('Result')}
          onLoad={(event) => setAfterSize(sizeOf(event.currentTarget))}
          className="block max-h-[60vh] max-w-full"
        />
        <BlobImage
          blob={before}
          alt={comparable ? t('Original') : ''}
          onLoad={(event) => setBeforeSize(sizeOf(event.currentTarget))}
          className="absolute inset-0 size-full bg-surface"
          style={{
            visibility: comparable ? 'visible' : 'hidden',
            clipPath: `inset(0 ${100 - position}% 0 0)`,
          }}
        />
        {comparable && (
          <div
            aria-hidden
            className="absolute inset-y-0 w-0.5 bg-primary"
            style={{ left: `${position}%` }}
          />
        )}
      </div>
      {comparable && (
        <label className="mx-auto mt-3 flex max-w-md items-center gap-3 text-sm">
          {t('Result')}
          <input
            type="range"
            min={0}
            max={100}
            value={position}
            onChange={(event) => setPosition(Number(event.target.value))}
            aria-label={t('Compare original and result')}
            className="h-6 flex-1 accent-primary"
          />
          {t('Original')}
        </label>
      )}
    </div>
  );
}
