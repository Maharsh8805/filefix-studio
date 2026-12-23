import { useCallback, type ComponentProps } from 'react';

/** An image shown from memory. Its URL is released when the image is removed. */
export function BlobImage({ blob, alt, ...props }: { blob: Blob } & ComponentProps<'img'>) {
  const ref = useCallback(
    (element: HTMLImageElement | null) => {
      if (!element) return;
      const url = URL.createObjectURL(blob);
      element.src = url;
      return () => URL.revokeObjectURL(url);
    },
    [blob],
  );
  // eslint-disable-next-line @next/next/no-img-element -- next/image can't optimise in-memory files
  return <img ref={ref} alt={alt} {...props} />;
}
