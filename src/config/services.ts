/** Everything here is off until its variable is set. See docs/ADS-AND-ANALYTICS.md. */
export const ADSENSE_CLIENT =
  process.env.NEXT_PUBLIC_ADS_ENABLED === '1' ? (process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? '') : '';
export const GA_ID = process.env.NEXT_PUBLIC_GA_ID ?? '';
export const CLOUDFLARE_TOKEN = process.env.NEXT_PUBLIC_CLOUDFLARE_ANALYTICS_TOKEN ?? '';

export const HAS_ADS = ADSENSE_CLIENT !== '';
export const HAS_ANALYTICS = GA_ID !== '' || CLOUDFLARE_TOKEN !== '';
export const HAS_SERVICES = HAS_ADS || HAS_ANALYTICS;

/** AdSense ad unit numbers. A place without one shows no ad. */
export const AD_UNITS = {
  processing: process.env.NEXT_PUBLIC_AD_UNIT_PROCESSING ?? '',
  result: process.env.NEXT_PUBLIC_AD_UNIT_RESULT ?? '',
  content: process.env.NEXT_PUBLIC_AD_UNIT_CONTENT ?? '',
  sidebar: process.env.NEXT_PUBLIC_AD_UNIT_SIDEBAR ?? '',
};
export type AdPlace = keyof typeof AD_UNITS;

export const showsAd = (place: AdPlace) => HAS_ADS && AD_UNITS[place] !== '';
