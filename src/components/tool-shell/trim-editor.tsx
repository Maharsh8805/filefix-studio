import { Play } from 'lucide-react';
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Button } from '@/components/ui/button';
import { audioPeaks } from '@/engines/media/client';
import { formatTime } from '@/lib/format';
import { t } from '@/lib/translate';
import type { EditorProps } from '@/tools/runtime/types';
import { MediaPlayer } from './media-player';

type Range = { start: number; end: number | null };
type Props = EditorProps<Range>;
type Handle = 'start' | 'end';

const SLICES = 300;
const SHORTEST = 0.1;
/** Some phones, when saving power, won't open a file until it is played. */
const LONGEST_WAIT_MS = 4000;
const round = (seconds: number) => Math.round(seconds * 10) / 10;

export const VideoTrimEditor = (props: Props) => <TrimEditor {...props} kind="video" />;
export const AudioTrimEditor = (props: Props) => <TrimEditor {...props} kind="audio" />;

function TrimEditor({ file, settings, onChange, kind }: Props & { kind: 'video' | 'audio' }) {
  const [duration, setDuration] = useState(0);
  const [time, setTime] = useState(0);
  const [peaks, setPeaks] = useState<Float32Array | null>(null);
  const [dragging, setDragging] = useState<Handle | null>(null);
  const [playerFailed, setPlayerFailed] = useState(false);
  const [soundFailed, setSoundFailed] = useState(false);
  const [waited, setWaited] = useState(false);
  const player = useRef<HTMLVideoElement & HTMLAudioElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const stopAt = useRef<number | null>(null);

  useEffect(() => {
    if (kind !== 'audio') return;
    const controller = new AbortController();
    audioPeaks(file, SLICES, controller.signal).then(
      (result) => {
        setPeaks(result.peaks);
        setDuration(result.duration);
      },
      // The timeline still works without a waveform. A bad file is reported when it's processed.
      () => controller.signal.aborted || setSoundFailed(true),
    );
    return () => controller.abort();
  }, [file, kind]);
  useEffect(() => {
    const timer = setTimeout(() => setWaited(true), LONGEST_WAIT_MS);
    return () => clearTimeout(timer);
  }, []);

  // The settings stay hidden meanwhile, so that the timeline doesn't push them from under a finger.
  const failed = playerFailed && (kind === 'video' || soundFailed);
  const opening = duration === 0 && !failed && !waited;

  const end = Math.min(settings.end ?? duration, duration);
  const start = Math.min(settings.start, end);

  useEffect(() => {
    if (!dragging) return;
    const move = (event: PointerEvent) => {
      const box = track.current?.getBoundingClientRect();
      if (!box) return;
      const at = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)) * duration;
      const value =
        dragging === 'start'
          ? round(Math.min(at, end - SHORTEST))
          : round(Math.max(at, start + SHORTEST));
      onChange({ [dragging]: Math.max(0, value) });
      if (player.current) player.current.currentTime = value;
    };
    const stop = () => setDragging(null);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
    };
  }, [dragging, duration, start, end, onChange]);

  function playSelection() {
    if (!player.current) return;
    player.current.currentTime = start;
    stopAt.current = end;
    void player.current.play();
  }

  function onTime(now: number) {
    setTime(now);
    if (stopAt.current !== null && now >= stopAt.current) {
      stopAt.current = null;
      player.current?.pause();
    }
  }

  const percent = (seconds: number) => `${duration ? (seconds / duration) * 100 : 0}%`;
  const grab = (handle: Handle) => (event: ReactPointerEvent) => {
    event.preventDefault();
    setDragging(handle);
  };

  return (
    <div className="space-y-4">
      <MediaPlayer
        blob={file}
        kind={kind}
        label={t('Original file')}
        mediaRef={player}
        onDuration={(seconds) => {
          if (Number.isFinite(seconds)) setDuration(seconds);
          else setPlayerFailed(true);
        }}
        onTime={onTime}
        onFailed={() => setPlayerFailed(true)}
      />
      {opening && (
        <p data-opening className="text-muted-foreground">
          {t(kind === 'video' ? 'Opening video…' : 'Opening audio…')}
        </p>
      )}
      {duration > 0 && (
        <>
          {/* The start and end fields below do the same job for keyboard and screen reader users. */}
          <div aria-hidden className="px-3">
            <div
              ref={track}
              data-testid="timeline"
              className="relative h-20 rounded-md bg-primary-soft select-none"
            >
              {peaks && (
                <svg
                  viewBox={`0 0 ${SLICES} 2`}
                  preserveAspectRatio="none"
                  className="absolute inset-0 size-full text-primary"
                >
                  <path
                    fill="currentColor"
                    d={Array.from(peaks, (peak, i) => {
                      const height = Math.max(0.03, peak * 0.95);
                      return `M${i} ${1 - height}h.7v${2 * height}h-.7z`;
                    }).join('')}
                  />
                </svg>
              )}
              <div
                className="absolute inset-y-0 left-0 rounded-l-md bg-background/75"
                style={{ width: percent(start) }}
              />
              <div
                className="absolute inset-y-0 right-0 rounded-r-md bg-background/75"
                style={{ width: percent(duration - end) }}
              />
              <div
                className="absolute inset-y-0 border-y-2 border-primary"
                style={{ left: percent(start), width: percent(end - start) }}
              />
              <div
                className="absolute inset-y-0 w-0.5 bg-foreground"
                style={{ left: percent(Math.min(time, duration)) }}
              />
              {(['start', 'end'] as const).map((handle) => (
                <div
                  key={handle}
                  data-testid={`trim-${handle}`}
                  onPointerDown={grab(handle)}
                  className="absolute inset-y-0 -ml-3 flex w-6 cursor-ew-resize touch-none justify-center"
                  style={{ left: percent(handle === 'start' ? start : end) }}
                >
                  <span className="h-full w-2.5 rounded bg-primary" />
                </div>
              ))}
            </div>
          </div>
          <p>
            {t(
              `Selected: ${formatTime(start)} to ${formatTime(end)} (${(end - start).toFixed(1)} seconds of ${duration.toFixed(1)})`,
            )}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={playSelection}>
              <Play aria-hidden /> {t('Play selection')}
            </Button>
            <Button
              variant="outline"
              disabled={time >= end}
              onClick={() => onChange({ start: round(time) })}
            >
              {t(`Start at ${formatTime(time)}`)}
            </Button>
            <Button
              variant="outline"
              disabled={time <= start}
              onClick={() => onChange({ end: round(time) })}
            >
              {t(`End at ${formatTime(time)}`)}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
