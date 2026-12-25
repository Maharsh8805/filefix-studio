import { Search } from 'lucide-react';
import Link from 'next/link';
import { MODES, type ModeId } from '@/config/site';
import { HINDI_HOME } from '@/content/hi';
import { HINDI } from '@/content/hi/site';
import { TOOLS_PATH, getNavLinks, hindiNavLinks } from '@/lib/navigation';
import { Awning } from './awning';
import { ModeToggle } from './mode-toggle';
import { ThemeToggle } from './theme-toggle';

export function Header({ mode, language }: { mode: ModeId; language?: 'hi' }) {
  const links = language ? hindiNavLinks() : getNavLinks(mode);
  const { name } = MODES[mode];
  const homeUrl = language ? HINDI_HOME.path : MODES[mode].homeUrl;
  return (
    <header className="bg-paper">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
        <Link
          href={homeUrl}
          className="flex items-center gap-2 font-sign text-[1.6rem] leading-none text-primary"
        >
          <svg aria-hidden viewBox="0 0 32 32" className="size-9">
            <path
              fill="currentColor"
              d="M6 2h14l8 8v18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z"
            />
            <path
              className="stroke-primary-foreground"
              fill="none"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              d="m10 18 4.5 4.5L22 14"
            />
          </svg>
          {name}
        </Link>
        <div className="order-last flex w-full justify-center sm:order-none sm:ml-auto sm:w-auto">
          <ModeToggle mode={mode} />
        </div>
        <div className="ml-auto flex sm:ml-0">
          {!language && (
            <Link
              href={TOOLS_PATH}
              aria-label="Find a tool"
              className="inline-flex size-11 items-center justify-center rounded-lg hover:bg-surface"
            >
              <Search aria-hidden className="size-5" />
            </Link>
          )}
          <ThemeToggle />
        </div>
      </div>
      {links.length > 0 && (
        <nav aria-label={language ? HINDI.tools : 'Tools'} className="mx-auto max-w-6xl px-4 pb-2">
          <ul className="-mx-2 flex flex-wrap">
            {links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="block rounded-md px-3 py-2 font-semibold underline-offset-4 hover:text-primary hover:underline"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <Awning />
    </header>
  );
}
