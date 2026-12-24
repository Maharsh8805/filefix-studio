import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { HAS_ADS, HAS_ANALYTICS } from '@/config/services';
import { readChoice } from '@/lib/consent';
import { choose } from '@/lib/services';

const SERVICES = [
  {
    id: 'analytics' as const,
    offered: HAS_ANALYTICS,
    name: 'Analytics',
    text: 'Shows us which tools are used and where they fail. Never includes your files or their names.',
  },
  {
    id: 'ads' as const,
    offered: HAS_ADS,
    name: 'Ads',
    text: 'Google and its partners use cookies to show and measure ads, which pay for the site.',
  },
];

export function Banner() {
  const [custom, setCustom] = useState(false);
  const [choice, setChoice] = useState(() => readChoice() ?? { analytics: false, ads: false });
  const purposes = [HAS_ADS && 'show ads', HAS_ANALYTICS && 'see which tools are used'];
  return (
    <section
      aria-label="Cookie choices"
      data-consent-banner
      className="fixed inset-x-0 bottom-0 z-40 max-h-[80dvh] overflow-y-auto border-t bg-background shadow-lg"
    >
      <div className="mx-auto max-w-6xl space-y-4 p-4 sm:py-5">
        <div className="max-w-prose">
          <h2 className="font-bold">Your choice on cookies</h2>
          <p className="mt-1 text-sm">
            We’d like to use cookies to {purposes.filter(Boolean).join(' and ')}. Your files stay on
            your device whatever you choose.{' '}
            <Link href="/cookies" className="underline">
              Cookie policy
            </Link>
          </p>
        </div>
        {custom && (
          <div className="grid gap-3 sm:grid-cols-2">
            {SERVICES.filter(({ offered }) => offered).map(({ id, name, text }) => (
              <label key={id} className="flex cursor-pointer gap-3 rounded-lg border p-3">
                <input
                  type="checkbox"
                  checked={choice[id]}
                  onChange={(event) => setChoice({ ...choice, [id]: event.target.checked })}
                  className="mt-1 size-4 accent-primary"
                />
                <span>
                  <span className="block font-semibold">{name}</span>
                  <span className="block text-sm">{text}</span>
                </span>
              </label>
            ))}
          </div>
        )}
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => choose({ analytics: HAS_ANALYTICS, ads: HAS_ADS })}>Accept</Button>
          <Button onClick={() => choose({ analytics: false, ads: false })}>Reject</Button>
          {custom ? (
            <Button variant="outline" onClick={() => choose(choice)}>
              Save my choice
            </Button>
          ) : (
            <Button variant="outline" onClick={() => setCustom(true)}>
              Customise
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}
