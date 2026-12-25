import type { ReactNode } from 'react';
import { CONTACT_EMAIL } from '@/config/site';

/** For sentences that point to the contact page, which has nothing to offer without an address. */
export const IfContact = ({ children }: { children: ReactNode }) =>
  CONTACT_EMAIL ? children : null;

export function ContactDetails() {
  if (!CONTACT_EMAIL) return <p className="mt-4">Our contact address is coming soon.</p>;
  return (
    <p className="mt-4">
      Email{' '}
      <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-primary underline">
        {CONTACT_EMAIL}
      </a>
      .
    </p>
  );
}
