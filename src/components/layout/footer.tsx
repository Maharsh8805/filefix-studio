import Link from 'next/link';
import { PrivacyChoicesButton } from '@/components/consent/consent';
import { HAS_SERVICES } from '@/config/services';
import { MODES, SITE_NAME } from '@/config/site';
import { HINDI } from '@/content/hi/site';
import { FOOTER_LINKS, getNavLinks, type NavLink } from '@/lib/navigation';
import { PrivacyLine } from './privacy-line';

const COLUMNS: { title: string; links: NavLink[] }[] = [
  { title: MODES.filefix.name, links: getNavLinks('filefix') },
  { title: MODES.formready.name, links: getNavLinks('formready') },
  { title: 'More', links: FOOTER_LINKS },
];

/** The linked pages are in English, so their names are too. */
export function Footer({ language }: { language?: 'hi' }) {
  return (
    <footer className="mt-16 panel [--field:#1b37b0] [--on-field:#fff] in-data-[mode=formready]:[--field:#0a5230] dark:[--field:#141d4d] dark:in-data-[mode=formready]:[--field:#0a331f]">
      <div className="mx-auto grid max-w-6xl gap-x-12 gap-y-10 px-4 py-12 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,2fr)]">
        <div className="space-y-4">
          <p className="font-sign text-3xl text-[#ffcf4a]">{SITE_NAME}</p>
          <p lang="en" className="text-muted-foreground">
            {MODES.filefix.tagline}
          </p>
          <PrivacyLine text={language && HINDI.privacy} />
        </div>
        <nav aria-label="Site" lang="en" className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {COLUMNS.map(({ title, links }) => (
            <div key={title}>
              <p className="text-lg font-bold">{title}</p>
              <ul className="mt-2">
                {links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="inline-block py-1.5 text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
                {title === 'More' && HAS_SERVICES && (
                  <li>
                    <PrivacyChoicesButton />
                  </li>
                )}
              </ul>
            </div>
          ))}
        </nav>
      </div>
    </footer>
  );
}
