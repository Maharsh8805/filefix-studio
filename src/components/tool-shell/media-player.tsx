import { useCallback, useState, type RefObject } from 'react';
import { t } from '@/lib/translate';

type MediaElement = HTMLVideoElement & HTMLAudioElement;

type Props = {
  blob: Blob;
  kind: 'video' | 'audio';
  label: string;
  mediaRef?: RefObject<MediaElement | null>;
  onDuration?: (seconds: number) => void;
  onTime?: (seconds: number) => void;
  onFailed?: () => void;
};

/** Plays a local file. If the browser can't, it says so instead of showing a broken player. */
export function MediaPlayer({ blob, kind, label, mediaRef, onDuration, onTime, onFailed }: Props) {
  const [failed, setFailed] = useState(false);

  const attach = useCallback(
    (element: MediaElement | null) => {
      if (!element) return;
      const url = URL.createObjectURL(blob);
      element.src = url;
      if (mediaRef) mediaRef.current = element;
      return () => {
        // A player that is still reading would report the released URL as a missing file.
        element.removeAttribute('src');
        element.load();
        URL.revokeObjectURL(url);
        if (mediaRef) mediaRef.current = null;
      };
    },
    [blob, mediaRef],
  );

  if (failed) {
    return (
      <p className="rounded-lg bg-surface p-4">
        {t('Your browser can’t play this file here, but you can still use it.')}
      </p>
    );
  }
  const Player = kind;
  return (
    <Player
      ref={attach}
      controls
      playsInline
      preload="metadata"
      aria-label={label}
      onLoadedMetadata={(event) => onDuration?.(event.currentTarget.duration)}
      onTimeUpdate={(event) => onTime?.(event.currentTarget.currentTime)}
      onError={(event) => {
        if (!event.currentTarget.hasAttribute('src')) return;
        setFailed(true);
        onFailed?.();
      }}
      className={
        kind === 'video' ? 'mx-auto max-h-[60vh] max-w-full rounded-lg bg-black' : 'w-full'
      }
    />
  );
}
