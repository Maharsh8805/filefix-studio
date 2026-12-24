'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import { HAS_SERVICES } from '@/config/services';
import { NOTHING_YET, getConsent, onConsent } from '@/lib/consent';

const useConsent = () => useSyncExternalStore(onConsent, getConsent, () => NOTHING_YET);

/** Starts ads and analytics, as far as the visitor allows. Loads nothing if both are off. */
export function Consent() {
  const { asking } = useConsent();
  const [Banner, setBanner] = useState<React.ComponentType | null>(null);

  useEffect(() => {
    if (HAS_SERVICES) void import('@/lib/services').then((services) => services.startServices());
  }, []);
  useEffect(() => {
    if (asking) void import('./banner').then((module) => setBanner(() => module.Banner));
  }, [asking]);

  return asking && Banner ? <Banner /> : null;
}

export function PrivacyChoicesButton() {
  return (
    <button
      type="button"
      onClick={() => void import('@/lib/services').then((services) => services.reopenChoices())}
      className="py-1 underline-offset-4 hover:underline"
    >
      Privacy choices
    </button>
  );
}
