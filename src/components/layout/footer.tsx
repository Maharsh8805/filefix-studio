import Link from 'next/link';
import { PrivacyChoicesButton } from '@/components/consent/consent';
import { HAS_SERVICES } from '@/config/services';
import { SITE_NAME } from '@/config/site';
import { FOOTER_LINKS } from '@/lib/navigation';
import { PrivacyLine } from './privacy-line';

export function Footer() {
  return (
    <footer className="mt-16 border-t bg-surface">
      <div className="mx-auto max-w-6xl space-y-5 px-4 py-8">
        <PrivacyLine />
        <nav aria-label="Site">
          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            {FOOTER_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="inline-block py-1 underline-offset-4 hover:underline"
                >
                  {link.label}
                </Link>
              </li>
            ))}
            {HAS_SERVICES && (
              <li>
                <PrivacyChoicesButton />
              </li>
            )}
          </ul>
        </nav>
        <p className="text-sm text-muted-foreground">{SITE_NAME}</p>
      </div>
    </footer>
  );
}
