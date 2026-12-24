import { ADSENSE_CLIENT, CLOUDFLARE_TOKEN, GA_ID, HAS_ADS } from '@/config/services';
import { readChoice, saveChoice, setConsent, type Choice } from './consent';
import { isInEurope } from './region';
import { setSender } from './track';

type GoogleFc = {
  callbackQueue: { push: (task: Record<string, () => void>) => void };
  getGoogleConsentModeValues: () => { analyticsStoragePurposeConsentStatus: number };
  ConsentModePurposeStatusEnum: { GRANTED: number; NOT_APPLICABLE: number };
  showRevocationMessage: () => void;
};
type Scope = Window & {
  dataLayer?: unknown[];
  googlefc?: Partial<GoogleFc>;
  [disableAnalytics: `ga-disable-${string}`]: boolean;
};
const scope = () => window as unknown as Scope;

/** Google's library reads the arguments object itself, so an array wouldn't work. */
const gtag: (...args: unknown[]) => void = function () {
  // eslint-disable-next-line prefer-rest-params
  (scope().dataLayer ??= []).push(arguments);
};

const loaded = new Set<string>();
function loadScript(src: string, attributes: Record<string, string> = {}) {
  if (loaded.has(src)) return;
  loaded.add(src);
  const script = document.createElement('script');
  Object.entries(attributes).forEach(([name, value]) => script.setAttribute(name, value));
  script.src = src;
  script.async = true;
  document.head.append(script);
}

const word = (allowed: boolean) => (allowed ? 'granted' : 'denied');
const signals = ({ analytics, ads }: Choice) => ({
  ad_storage: word(ads),
  ad_user_data: word(ads),
  ad_personalization: word(ads),
  analytics_storage: word(analytics),
});

function loadAds() {
  if (!HAS_ADS) return;
  loadScript(
    `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`,
    { crossorigin: 'anonymous' },
  );
}

let analyticsStarted = false;
function setAnalytics(allowed: boolean) {
  if (GA_ID) scope()[`ga-disable-${GA_ID}`] = !allowed;
  if (allowed && !analyticsStarted) {
    analyticsStarted = true;
    if (GA_ID) {
      loadScript(`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`);
      gtag('js', new Date());
      gtag('config', GA_ID);
    }
    if (CLOUDFLARE_TOKEN) {
      loadScript('https://static.cloudflareinsights.com/beacon.min.js', {
        'data-cf-beacon': JSON.stringify({ token: CLOUDFLARE_TOKEN }),
      });
    }
  }
  setSender(allowed && GA_ID ? (name, params) => gtag('event', name, params) : null);
}

function removeAnalyticsCookies() {
  const names = document.cookie.split('; ').map((cookie) => cookie.split('=')[0]!);
  const parts = location.hostname.split('.');
  const domains = parts.map((_, i) => `; domain=${parts.slice(i).join('.')}`);
  for (const name of names.filter((name) => name.startsWith('_ga'))) {
    for (const domain of ['', ...domains]) document.cookie = `${name}=; max-age=0; path=/${domain}`;
  }
}

/** Turns services on or off. A script that is already on the page stops being used. */
function apply(choice: Choice) {
  gtag('consent', 'update', signals(choice));
  setAnalytics(choice.analytics);
  if (choice.ads) loadAds();
  document.documentElement.toggleAttribute('data-no-ads', !choice.ads);
  setConsent({ choice, asking: false });
}

export function choose(choice: Choice) {
  saveChoice(choice);
  apply(choice);
  if (!choice.analytics) removeAnalyticsCookies();
}

function onGoogleMessage(event: string, task: (googlefc: GoogleFc) => void) {
  const googlefc = (scope().googlefc ??= {});
  googlefc.callbackQueue ??= [] as unknown as GoogleFc['callbackQueue'];
  googlefc.callbackQueue.push({ [event]: () => task(scope().googlefc as GoogleFc) });
}

/**
 * Google's certified message comes with its ad script, so that script has to load first. It asks
 * before it requests an ad. Analytics waits for the answer.
 */
function letGoogleAsk() {
  onGoogleMessage('CONSENT_MODE_DATA_READY', (googlefc) => {
    const answer = googlefc.getGoogleConsentModeValues().analyticsStoragePurposeConsentStatus;
    const { GRANTED, NOT_APPLICABLE } = googlefc.ConsentModePurposeStatusEnum;
    setAnalytics(answer === GRANTED || answer === NOT_APPLICABLE);
  });
  document.documentElement.removeAttribute('data-no-ads');
  loadAds();
  setConsent({ choice: { ads: true, analytics: false } });
}

let googleAsks = false;
let started = false;
export async function startServices() {
  if (started) return;
  started = true;
  gtag('consent', 'default', {
    ...signals({ analytics: false, ads: false }),
    wait_for_update: 500,
  });
  googleAsks = HAS_ADS && (await isInEurope());
  if (googleAsks) return letGoogleAsk();
  const choice = readChoice();
  if (choice) return apply(choice);
  setSender(null);
  setConsent({ asking: true });
}

export function reopenChoices() {
  if (googleAsks)
    onGoogleMessage('CONSENT_API_READY', (googlefc) => googlefc.showRevocationMessage());
  else setConsent({ asking: true });
}
