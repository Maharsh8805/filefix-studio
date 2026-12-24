import { useEffect, useState, type Ref } from 'react';

type Props = {
  blob: Blob;
  kind: 'video' | 'audio';
  label: string;
  mediaRef?: Ref<HTMLVideoElement & HTMLAudioElement>;
  onDuration?: (seconds: number) => void;
  onTime?: (seconds: number) => void;
};

/** Plays a local file. If the browser can't, it says so instead of showing a broken player. */
export function MediaPlayer({ blob, kind, label, mediaRef, onDuration, onTime }: Props) {
  const [url, setUrl] = useState<string>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const created = URL.createObjectURL(blob);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the URL has to be released again
    setUrl(created);
    return () => URL.revokeObjectURL(created);
  }, [blob]);

  if (failed) {
    return (
      <p className="rounded-lg bg-surface p-4">
        Your browser can’t play this file here, but you can still use it.
      </p>
    );
  }
  const Player = kind;
  return (
    <Player
      ref={mediaRef}
      src={url}
      controls
      playsInline
      preload="metadata"
      aria-label={label}
      onLoadedMetadata={(event) => onDuration?.(event.currentTarget.duration)}
      onTimeUpdate={(event) => onTime?.(event.currentTarget.currentTime)}
      onError={() => url && setFailed(true)}
      className={
        kind === 'video' ? 'mx-auto max-h-[60vh] max-w-full rounded-lg bg-black' : 'w-full'
      }
    />
  );
}
