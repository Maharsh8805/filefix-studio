import Link from 'next/link';

/** Offers the same page in the other language, named in that language. */
export function LanguageLink({ to, href }: { to: 'en' | 'hi'; href: string }) {
  return (
    <p className="mb-4 text-sm">
      <Link
        href={href}
        hrefLang={to}
        lang={to}
        className="inline-block py-1 font-medium text-primary underline"
      >
        {to === 'hi' ? 'हिन्दी में पढ़ें' : 'Read in English'}
      </Link>
    </p>
  );
}
