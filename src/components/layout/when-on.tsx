import type { ReactNode } from 'react';
import { CLOUDFLARE_TOKEN, GA_ID, HAS_ADS, HAS_ANALYTICS, HAS_SERVICES } from '@/config/services';

const SERVICES = {
  ads: HAS_ADS,
  analytics: HAS_ANALYTICS,
  google: GA_ID !== '',
  cloudflare: CLOUDFLARE_TOKEN !== '',
  any: HAS_SERVICES,
  none: !HAS_SERVICES,
};

/** Keeps the legal pages true for whichever services are switched on in this build. */
export function WhenOn({
  service,
  children,
}: {
  service: keyof typeof SERVICES;
  children: ReactNode;
}) {
  return SERVICES[service] ? children : null;
}
