import { CONTACT_EMAIL } from '@/config/site';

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
