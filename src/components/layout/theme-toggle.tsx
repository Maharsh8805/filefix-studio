'use client';

import { Moon, Sun } from 'lucide-react';
import { STORAGE_KEYS, writeStorage } from '@/lib/storage';

/** A plain button: the shared Button would add tailwind-merge and Radix to every page's JavaScript. */
export function ThemeToggle() {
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
      <Moon aria-hidden className="size-4 dark:hidden" />
      <Sun aria-hidden className="hidden size-4 dark:block" />
    </button>
  );
}
