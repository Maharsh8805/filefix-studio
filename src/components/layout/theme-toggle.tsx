'use client';

import type { ReactNode } from 'react';
import { STORAGE_KEYS, writeStorage } from '@/lib/storage';

/** A plain button: the shared Button would add tailwind-merge and Radix to every page's JavaScript. */
export function ThemeToggle({
  children,
}: {
  /** The icons, drawn on the server so the icon library stays out of the download. */
  children: ReactNode;
}) {
  function toggle() {
    const dark = document.documentElement.classList.toggle('dark');
    writeStorage(STORAGE_KEYS.theme, dark ? 'dark' : 'light');
  }
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Switch light or dark theme"
      className="inline-flex size-11 items-center justify-center rounded-lg transition-colors hover:bg-surface"
    >
      {children}
    </button>
  );
}
