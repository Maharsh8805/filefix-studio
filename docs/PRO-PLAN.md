# Pro plan: proposal

**Status: waiting for the product owner. Nothing here has been built.** Written on 24 December 2026.

## Recommendation

Sell **no ads** first, through a payment company that handles tax, with a signed licence that the browser checks by
itself. That needs one small Cloudflare Worker and one small database. It needs no user accounts, and files still
never leave the device.

Wait until the site has ads and regular visitors. Before that, there is nothing to remove and nobody to buy it.

## Decision to make first: what is Pro?

The plan was "no ads, bigger batches". Batches have **no limit** today, and "Batch processing" is one of the promises on
every tool page. Selling bigger batches means limiting free ones.

| Option                       | For                                          | Against                                             |
| ---------------------------- | -------------------------------------------- | --------------------------------------------------- |
| A. No ads only (recommended) | Breaks no promise. Simple to explain         | Worth less to people who already block ads          |
| B. No ads, and limit batches | A stronger reason to pay                     | Takes away a free feature. Easy to get around       |
| C. No ads, plus new extras   | A stronger reason, and nothing is taken away | The extras have to be built, such as saved settings |

Start with A, and add C if people ask for it.

## How it would work

1. The visitor pays on the payment company's own page. We never see card details.
2. The company tells our Worker, which checks that the message is genuine and records the purchase.
3. The visitor returns to the site. The Worker gives the browser a **licence**: a short text with an expiry date, signed with
   our private key.
4. The browser stores the licence and checks the signature with our public key. While it is valid, the ad code never
   loads.
5. Before it expires, the browser asks the Worker for a new one. If the subscription has ended, it doesn't get one.
6. On another device, the visitor enters the licence key from their receipt.

```
Payment page ──► Worker (/api/licence) ──► Database (D1)
                      │
Browser ◄── signed licence        Files: browser only, as now
```

### What we would store

A licence key, the payment company's customer number, the plan, its dates, and how many devices have used the key. No
names, no email addresses, no file details, and no record of which tools someone used.

### What changes in the site

- `src/lib/licence.ts`: stores and checks the licence.
- The ad and consent code looks at the licence first. This has to happen before Google's script loads.
- New pages: Pro, Enter your key, and Refunds. Terms and Privacy need changes.
- The site stays a static export. Only `/api/*` goes to the Worker.
- If the Worker is down, the tools still work, and a valid licence still works until it expires.

## Alternatives considered

| Option                                           | Why not                                                                         |
| ------------------------------------------------ | ------------------------------------------------------------------------------- |
| Accounts with a password or Google sign-in       | More personal data, more support and more risk, for the same benefit            |
| Asking the payment company's own licence service | No backend, but every check goes to a third party, and we depend on one company |
| Handling cards and tax ourselves                 | Sales tax rules differ in every country                                         |

## Limits to accept

- Someone technical can switch off an ad check in their own browser. That is true of every such site, and they could use an
  ad blocker anyway.
- Shared keys can be limited by counting devices, but not prevented.

## Costs

- **Cloudflare:** the free plan allows [100,000 Worker requests a day](https://developers.cloudflare.com/workers/platform/pricing/)
  and [500 MB for each D1 database](https://developers.cloudflare.com/d1/platform/limits/). A browser would ask only every few
  days, so this should be enough for a long time.
- **Payment company:** comparisons put Paddle and Lemon Squeezy at about 5% + $0.50 for each payment. These figures come
  from blogs, not from the companies. The fixed part matters: on a $3 payment it is about 22% in total, and on a $20
  yearly payment about 7.5%. **This favours a yearly price.**

## To check before building

- [ ] Which payment companies accept a seller in your country, pay out there, and support local payment methods. I found
      no reliable current source for this.
- [ ] Current fees, on each company's own pricing page.
- [ ] Whether Google's consent message is still needed for people who see no ads but allow analytics.
- [ ] Refund and automatic renewal rules, with someone qualified.

## Steps, if approved

1. Licence format, signing and checking, with tests. No payments yet.
2. Worker and database, tested with the payment company's test mode.
3. Pro, key and refund pages. Ads respect the licence.
4. A trial run with test payments, then with one real payment and refund.

Each step ends with a review, as before.

## Questions for you

1. Option A, B or C?
2. Yearly, monthly, or one payment for good? I suggest yearly.
3. Which country will you sell from?
4. Is a backend that stores only the details above acceptable?
