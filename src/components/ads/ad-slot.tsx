'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ADSENSE_CLIENT, AD_UNITS, showsAd, type AdPlace } from '@/config/services';
import { NOTHING_YET, getConsent, onConsent } from '@/lib/consent';

type Props = {
  slot: AdPlace;
  format: 'wide' | 'tall';
  /** Kept free from the start, so nothing moves when the ad arrives. */
  reservedHeight: number;
};

/** Shows nothing until ads are switched on, except for a marker in development. */
export function AdSlot(props: Props) {
  if (showsAd(props.slot)) return <LiveAd {...props} />;
  if (process.env.NODE_ENV !== 'development') return null;
  return (
    <div
      aria-hidden
      style={{ minHeight: props.reservedHeight }}
      className="mt-8 flex items-center justify-center border border-dashed text-sm text-muted-foreground"
    >
      Ad space: {props.slot}
    </div>
  );
}

function LiveAd({ slot, format, reservedHeight }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const { choice } = useSyncExternalStore(onConsent, getConsent, () => NOTHING_YET);
  const show = near && choice?.ads === true;

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) setNear(true);
      },
      { rootMargin: '300px' },
    );
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!show) return;
    const scope = window as unknown as { adsbygoogle?: object[] };
    try {
      (scope.adsbygoogle ??= []).push({});
    } catch {
      // Google's script throws if it has no ad for this space.
    }
  }, [show]);

  return (
    <div ref={box} data-ad={slot} className="mt-10">
      <p className="mb-1 text-center text-xs text-muted-foreground">Advertisement</p>
      <div
        style={{ height: reservedHeight }}
        className={`mx-auto overflow-hidden ${format === 'tall' ? 'w-[300px]' : 'w-full max-w-3xl'}`}
      >
        {show && (
          <ins
            className="adsbygoogle"
            style={{ display: 'block', width: '100%', height: reservedHeight }}
            data-ad-client={ADSENSE_CLIENT}
            data-ad-slot={AD_UNITS[slot]}
          />
        )}
      </div>
    </div>
  );
}
