import type { ReactNode } from 'react';
import { Shopkeeper } from '@/components/art/shopkeeper';

/** The shopkeeper, with the upload box as the counter. */
export function Counter({
  ask,
  gotIt,
  children,
}: {
  ask: string;
  /** Replaces the question once a file has been chosen. */
  gotIt: string;
  children: ReactNode;
}) {
  return (
    <div className="counter">
      <div aria-hidden className="relative flex items-end justify-end">
        <p className="relative mr-1 mb-14 max-w-44 flex-1 rounded-2xl px-4 py-3 text-lg leading-snug font-bold on-paper sm:mr-3 sm:mb-20 sm:max-w-56 sm:text-xl">
          <span className="ask">{ask}</span>
          <span className="got-it">{gotIt}</span>
          <svg viewBox="0 0 30 24" className="absolute right-3 -bottom-4 h-6 w-8">
            <path d="M0 0h22c-1 9 2 16 8 23C16 21 5 14 0 0Z" fill="var(--paper)" />
          </svg>
        </p>
        <Shopkeeper className="relative z-10 -mb-1 w-36 shrink-0 min-[360px]:w-44 sm:mr-6 sm:w-64" />
      </div>
      {children}
    </div>
  );
}
