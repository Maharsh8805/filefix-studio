import Link from 'next/link';
import { PrivacyChoicesButton } from '@/components/consent/consent';
import { HAS_SERVICES } from '@/config/services';
import { MODES, SITE_NAME } from '@/config/site';
import { SITE_LINKS, categoryMenus, type NavLink } from '@/lib/navigation';
import { toolPath, toolsInCategory } from '@/tools/registry';
import type { ToolDefinition } from '@/tools/types';
import { PrivacyLine } from './privacy-line';
import { TruckBorder } from './truck-border';

/** The full lists are one click away, so the footer keeps to the first few. */
const PER_COLUMN = 6;
const linksTo = (tools: ToolDefinition[]): NavLink[] =>
  tools.slice(0, PER_COLUMN).map((tool) => ({ label: tool.name, href: toolPath(tool) }));

const COLUMNS = [
  ...categoryMenus().map(({ label, tools, all }) => ({ title: label, links: linksTo(tools), all })),
  {
    title: MODES.formready.name,
    links: linksTo(toolsInCategory('formready')),
    all: { label: 'All form tools', href: MODES.formready.homeUrl },
  },
];

const link = 'inline-block py-1.5 underline-offset-4 hover:underline';

export function Footer() {
  return (
    <footer className="mt-20 panel [--field:#1b37b0] [--letters:#ffcf4a] [--on-field:#fff] [--shade:#0c1a63] in-data-[mode=formready]:[--field:#0a5230] in-data-[mode=formready]:[--shade:#052b19] dark:[--field:#141d4d] dark:in-data-[mode=formready]:[--field:#0a331f]">
      <TruckBorder />
      <div className="mx-auto max-w-6xl px-4 pt-12 pb-8">
        <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-5">
          <p className="painted text-[2.6rem] sm:text-6xl">Thank you. Visit again!</p>
          <div>
            <p className="text-lg font-bold">{MODES.filefix.tagline}</p>
            <div className="mt-1">
              <PrivacyLine />
            </div>
          </div>
        </div>
        <nav
          aria-label="Site"
          className="mt-10 grid grid-cols-2 gap-x-6 gap-y-9 border-t-2 border-current/20 pt-9 sm:grid-cols-3 lg:grid-cols-5"
        >
          {COLUMNS.map(({ title, links, all }) => (
            <div key={title}>
              <p className="text-lg font-bold">{title}</p>
              <ul className="mt-2">
                {links.map(({ label, href }, index) => (
                  <li key={href} className={index > 3 ? 'max-sm:hidden' : undefined}>
                    <Link href={href} className={link}>
                      {label}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link
                    href={all.href}
                    className="inline-block py-1.5 font-semibold underline underline-offset-4"
                  >
                    {all.label}
                  </Link>
                </li>
              </ul>
            </div>
          ))}
        </nav>
        <div className="mt-10 flex flex-wrap items-center justify-between gap-x-10 gap-y-3 border-t-2 border-current/20 pt-6">
          <p>
            © {new Date().getFullYear()} {SITE_NAME}
          </p>
          <ul className="flex flex-wrap items-center gap-x-6">
            {SITE_LINKS.map(({ label, href }) => (
              <li key={href}>
                <Link href={href} className={link}>
                  {label}
                </Link>
              </li>
            ))}
            {HAS_SERVICES && (
              <li>
                <PrivacyChoicesButton />
              </li>
            )}
          </ul>
        </div>
      </div>
    </footer>
  );
}
