/** The EEA, UK and Switzerland, where Google requires a certified consent message to show ads. */
const COUNTRIES = new Set(
  'AT BE BG HR CY CZ DK EE FI FR DE GR HU IS IE IT LV LI LT LU MT NL NO PL PT RO SK SI ES SE GB CH'.split(
    ' ',
  ),
);
const ATLANTIC = /^Atlantic\/(Azores|Canary|Faroe|Madeira|Reykjavik)$/;

export const needsCertifiedMessage = (country: string) => COUNTRIES.has(country);

/** A guess that leans towards Europe: Google's message checks the real location itself. */
export const looksEuropean = (timeZone: string) =>
  timeZone.startsWith('Europe/') || timeZone === 'Asia/Nicosia' || ATLANTIC.test(timeZone);

/** Cloudflare reports the visitor's country at this address on every site that it serves. */
export async function isInEurope(): Promise<boolean> {
  try {
    const response = await fetch('/cdn-cgi/trace', { signal: AbortSignal.timeout(2000) });
    const country = response.ok && (await response.text()).match(/^loc=([A-Z]{2})$/m)?.[1];
    if (country) return needsCertifiedMessage(country);
  } catch {
    // Fall back to the clock.
  }
  return looksEuropean(Intl.DateTimeFormat().resolvedOptions().timeZone);
}
