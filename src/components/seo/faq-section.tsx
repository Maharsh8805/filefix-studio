import { faqJsonLd } from '@/lib/json-ld';
import type { Faq } from '@/content/tools';
import { JsonLd } from './json-ld';

/** `painted` suits pages where the other headings are signs. */
export function FaqSection({ faqs, painted }: { faqs: Faq[]; painted?: boolean }) {
  if (faqs.length === 0) return null;
  return (
    <section aria-labelledby="faq" className={painted ? 'mt-20' : 'mt-12'}>
      <JsonLd data={faqJsonLd(faqs)} />
      <h2
        id="faq"
        className={
          painted ? 'mb-7 painted text-4xl on-page sm:text-5xl' : 'text-3xl font-extrabold'
        }
      >
        Questions and answers
      </h2>
      <dl className="mt-5 grid gap-x-16 gap-y-7 md:grid-cols-2">
        {faqs.map((faq) => (
          <div key={faq.question}>
            <dt className="text-lg font-bold">{faq.question}</dt>
            <dd className="mt-1 max-w-prose text-muted-foreground">{faq.answer}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
