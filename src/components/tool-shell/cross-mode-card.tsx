import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import type { ModeId } from '@/config/site';
import { t } from '@/lib/translate';
import { track } from '@/lib/track';

export type CrossLink = { mode: ModeId; question: string; name: string; href: string };

/** Suggests a tool from the other mode, in that mode's colour. */
export function CrossModeCard({ link }: { link: CrossLink }) {
  return (
    <aside
      data-mode={link.mode}
      aria-label={t('Suggested tool')}
      className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-2xl p-5 panel"
    >
      <p className="text-lg font-semibold">{link.question}</p>
      <Link
        href={link.href}
        onClick={() => track('cross_mode_click', { to: link.href })}
        className="inline-flex min-h-11 items-center gap-2 text-lg font-bold text-letters underline"
      >
        {link.name} <ArrowRight aria-hidden className="size-4" />
      </Link>
    </aside>
  );
}
