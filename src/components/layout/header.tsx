import { Moon, Search, Sun } from 'lucide-react';
import Link from 'next/link';
import { MODES, type ModeId } from '@/config/site';
import { TOOLS_PATH, getNavLinks } from '@/lib/navigation';
import { Awning } from './awning';
import { ModeToggle } from './mode-toggle';
import { ThemeToggle } from './theme-toggle';

/** One row on a wide screen. On a phone, the switch and the menu each get a row of their own. */
export function Header({ mode }: { mode: ModeId }) {
  const { name, homeUrl } = MODES[mode];
  return (
    <header className="bg-paper">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 sm:gap-x-4">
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
        <nav aria-label="Tools" className="order-3 w-full lg:order-none lg:w-auto">
          <ul className="-mx-3 flex flex-wrap lg:mx-0">
            {getNavLinks(mode).map((link) => (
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
        <div className="order-2 flex w-full justify-center sm:order-none sm:ml-auto sm:w-auto">
          <ModeToggle mode={mode} />
        </div>
        <div className="ml-auto flex sm:ml-0">
          <Link
            href={TOOLS_PATH}
            aria-label="Find a tool"
            className="inline-flex size-11 items-center justify-center rounded-lg hover:bg-surface"
          >
            <Search aria-hidden className="size-5" />
          </Link>
          <ThemeToggle>
            <Moon aria-hidden className="size-5 dark:hidden" />
            <Sun aria-hidden className="hidden size-5 dark:block" />
          </ThemeToggle>
        </div>
      </div>
      <Awning />
    </header>
  );
}
