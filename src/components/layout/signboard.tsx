import type { ReactNode } from 'react';
import type { Crumb } from '@/lib/json-ld';
import { Breadcrumbs } from './breadcrumbs';

type Props = {
  title: ReactNode;
  lead?: ReactNode;
  crumbs?: Crumb[];
  /** Between the breadcrumbs and the title. */
  above?: ReactNode;
  art?: ReactNode;
  /** Leaves painted wall below for the next block to lie on. Wrap that block in `OnBoard`. */
  overlap?: boolean;
  children?: ReactNode;
};

/** The painted top of a page. Its colours come from the nearest `data-mode` or `data-kind`. */
export function Signboard({ title, lead, crumbs, above, art, overlap, children }: Props) {
  return (
    <header
      className={`-mt-8 pt-14 field sm:-mt-12 sm:pt-16 ${overlap ? 'pb-28 sm:pb-32' : 'mb-10 pb-10 sm:pb-12'}`}
    >
      <div className="flex items-end justify-between gap-10">
        <div className="min-w-0 flex-1">
          {crumbs && <Breadcrumbs crumbs={crumbs} />}
          {above}
          <h1 className="max-w-4xl painted text-[2.35rem] sm:text-6xl">{title}</h1>
          {lead && <p className="mt-4 max-w-2xl text-lg sm:text-xl">{lead}</p>}
          {children}
        </div>
        {art && <div className="hidden w-56 shrink-0 md:block">{art}</div>}
      </div>
    </header>
  );
}

/** Lies over the lower part of a signboard. */
export function OnBoard({ children }: { children: ReactNode }) {
  return <div className="relative -mt-22 sm:-mt-24">{children}</div>;
}
