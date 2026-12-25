import Link from 'next/link';
import type { ReactNode } from 'react';

type Props = {
  title: string;
  links: { name: string; href: string; icon?: ReactNode }[];
  className?: string;
};

/** A painted board of links beside something long to read. */
export function SidePanel({ title, links, className = '' }: Props) {
  return (
    <aside
      aria-labelledby="side-panel"
      className={`self-start rounded-3xl p-6 panel sm:p-7 ${className}`}
    >
      <h2 id="side-panel" className="painted text-3xl">
        {title}
      </h2>
      <ul className="mt-4 divide-y-2 divide-current/20">
        {links.map(({ name, href, icon }) => (
          <li key={href}>
            <Link
              href={href}
              className="group flex min-h-14 items-center gap-3 py-2 text-xl font-bold"
            >
              {icon}
              <span className="decoration-2 underline-offset-4 group-hover:underline">{name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </aside>
  );
}
