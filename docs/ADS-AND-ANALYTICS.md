# Ads and analytics

Everything is off until its variable is set in Cloudflare Pages, and then needs a new build. With all of them
off, no banner appears and nothing outside the site is loaded.

| Variable                                 | Turns on                                                   |
| ---------------------------------------- | ---------------------------------------------------------- |
| `NEXT_PUBLIC_GA_ID`                      | Google Analytics 4, such as `G-XXXXXXX`                    |
| `NEXT_PUBLIC_CLOUDFLARE_ANALYTICS_TOKEN` | Cloudflare Web Analytics                                   |
| `NEXT_PUBLIC_ADS_ENABLED` = `1`          | Ads. Also needs the two below                              |
| `NEXT_PUBLIC_ADSENSE_CLIENT`             | Your publisher id, `ca-pub-...`                            |
| `NEXT_PUBLIC_AD_UNIT_*`                  | One ad unit number for each place. Empty means no ad there |

## Where ads go

| Place        | Position                                         | Space     |
| ------------ | ------------------------------------------------ | --------- |
| `PROCESSING` | Below the progress bar                           | 250 px    |
| `RESULT`     | Below the finished files and their buttons       | 250 px    |
| `CONTENT`    | After the page's text, on tool pages and guides  | 250 px    |
| `SIDEBAR`    | Beside tool pages on wide screens, stays in view | 300 × 600 |

`PROCESSING` and `RESULT` never show together, so a page has three at most. The space is kept free from the start.
Use responsive display units. Leave AdSense's Auto ads **off**: they add ads over content, which
the specification forbids.

## Before turning ads on

1. Get AdSense approval, and put Google's line in `public/ads.txt`.
2. In AdSense, open **Privacy & messaging** and publish the European message with consent mode support for
   advertising **and** analytics. Without it, visitors there aren't asked properly.
3. Run `node scripts/coep-ads-test.mjs --client=... --slot=...` on the approved domain.
4. Review the privacy and cookie pages. Their text changes with the variables above.

## Consent

- **EEA, UK and Switzerland, with ads on:** Google's certified message asks. The ad script must load first because
  the message is part of it. Analytics waits for the answer.
- **Everywhere else, or with only analytics on:** our banner asks. Nothing loads before a yes. A no means no ads
  at all, not merely less personal ones.
- The country comes from Cloudflare's `/cdn-cgi/trace`, or from the time zone if that fails.
- Consent Mode v2 starts with everything denied. Cloudflare's analytics follows the analytics choice too.
- "Privacy choices" in the footer changes the answer. A script that has already loaded stays until the next
  page load, but is told to stop.
- Raise `CONSENT_VERSION` in `src/lib/consent.ts` to ask everyone again.

## Events

`src/lib/track.ts` lists every event and what it may contain. Never add a file name or file contents. In Google
Analytics, switch off **File downloads** and **Form interactions** under enhanced measurement, because Google's
own code would decide what those send.

## Security policy

AdSense supports only a policy with a new nonce for each request, which a static site can't produce, and warns that
[lists of allowed domains will break](https://support.google.com/adsense/answer/16283098). It allows looser policies.
So with ads on, `scripts/apply-ad-headers.mjs` replaces the policy in `out/_headers` with one that allows
any https origin. With ads off, the strict policy in `public/_headers` stays.

## Testing

`pnpm build:services-test` makes `out-services/` with made-up ids. `tests/e2e/services.spec.ts` runs against it and
answers every outside request itself, so nothing reaches Google. It can't show that a real ad or a real
Google message appears. Check that by hand.
