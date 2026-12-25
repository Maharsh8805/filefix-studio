import Link from 'next/link';
import { PrivacyChoicesButton } from '@/components/consent/consent';
import { HAS_SERVICES } from '@/config/services';
import { MODES, SITE_NAME } from '@/config/site';
import { FOOTER_LINKS, getNavLinks, type NavLink } from '@/lib/navigation';
import { PrivacyLine } from './privacy-line';
import { TruckBorder } from './truck-border';

const COLUMNS: { title: string; links: NavLink[] }[] = [
  { title: MODES.filefix.name, links: getNavLinks('filefix') },
  { title: MODES.formready.name, links: getNavLinks('formready') },
  { title: 'More', links: FOOTER_LINKS },
];

export function Footer() {
  return (
    <footer className="mt-20 panel [--field:#1b37b0] [--letters:#ffcf4a] [--on-field:#fff] [--shade:#0c1a63] in-data-[mode=formready]:[--field:#0a5230] in-data-[mode=formready]:[--shade:#052b19] dark:[--field:#141d4d] dark:in-data-[mode=formready]:[--field:#0a331f]">
      <TruckBorder />
      <div className="mx-auto grid max-w-6xl gap-x-12 gap-y-10 px-4 py-14 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,2fr)]">
        <div>
          <p className="painted text-[2.6rem] sm:text-6xl lg:text-[3.4rem]">
            Thank you. <br />
            Visit again!
          </p>
          <p className="mt-6 text-lg font-bold">{SITE_NAME}</p>
          <p>{MODES.filefix.tagline}</p>
          <div className="mt-3">
            <PrivacyLine />
          </div>
        </div>
        <nav aria-label="Site" className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {COLUMNS.map(({ title, links }, index) => (
            <div key={title} className={index === 2 ? 'col-span-2 sm:col-span-1' : undefined}>
              <p className="text-lg font-bold">{title}</p>
              <ul className={`mt-2 ${index === 2 ? 'grid grid-cols-2 gap-x-8 sm:block' : ''}`}>
                {links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="inline-block py-1.5 underline-offset-4 hover:underline"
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
