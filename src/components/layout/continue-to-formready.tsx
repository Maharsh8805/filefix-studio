'use client';

import Link from 'next/link';
import { useSyncExternalStore } from 'react';
import { MODES } from '@/config/site';
import { STORAGE_KEYS, readStorage } from '@/lib/storage';

const subscribe = () => () => {};

/** Shows everyone the way to FormReady, and greets those who used it last. */
export function ContinueToFormReady() {
  const lastMode = useSyncExternalStore(
    subscribe,
    () => readStorage(STORAGE_KEYS.lastMode),
    () => null,
  );
  return (
    <Link
      href={MODES.formready.homeUrl}
      data-mode="formready"
      className="inline-flex min-h-10 items-center rounded-full px-4 font-bold panel underline-offset-4 hover:underline"
    >
      {lastMode === 'formready' ? 'Continue to FormReady →' : 'Files for a form? Use FormReady →'}
    </Link>
  );
}
