'use client';

import Link from 'next/link';
import { MODES, type ModeId } from '@/config/site';
import { STORAGE_KEYS, writeStorage } from '@/lib/storage';
import { track } from '@/lib/track';
import { clsx } from 'clsx';

export function ModeToggle({ mode }: { mode: ModeId }) {
  return (
    <nav aria-label="Switch section" className="flex rounded-full border bg-surface p-1">
      {Object.values(MODES).map((option) => {
        const active = option.id === mode;
        return (
          <Link
            key={option.id}
            href={option.homeUrl}
            aria-current={active ? 'true' : undefined}
            onClick={() => {
              writeStorage(STORAGE_KEYS.lastMode, option.id);
              if (!active) track('mode_switch', { to: option.id });
            }}
            className={clsx(
              'rounded-full px-3 py-1.5 text-sm font-semibold whitespace-nowrap transition-colors sm:px-4',
              active
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {option.name}
          </Link>
        );
      })}
    </nav>
  );
}
