'use client';

import Link from 'next/link';
import { useSyncExternalStore } from 'react';
import { MODES } from '@/config/site';
import { STORAGE_KEYS, readStorage } from '@/lib/storage';

const subscribe = () => () => {};

/** Overlaid on reserved space by the home page, so appearing after hydration shifts nothing. */
export function ContinueToFormReady() {
  const lastMode = useSyncExternalStore(
    subscribe,
    () => readStorage(STORAGE_KEYS.lastMode),
    () => null,
  );
  if (lastMode !== 'formready') return null;
  return (
    <Link href={MODES.formready.homeUrl} className="text-sm font-semibold text-primary underline">
      Continue to FormReady →
    </Link>
  );
}
