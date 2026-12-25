import { faqJsonLd } from '@/lib/json-ld';
import type { Faq } from '@/content/tools';
import { JsonLd } from './json-ld';

export function FaqSection({
  faqs,
  heading = 'Questions and answers',
}: {
  faqs: Faq[];
  heading?: string;
}) {
  if (faqs.length === 0) return null;
  return (
    <section aria-labelledby="faq" className="mt-12">
      <JsonLd data={faqJsonLd(faqs)} />
      <h2 id="faq" className="text-3xl font-extrabold">
        {heading}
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
