import { STORAGE_KEYS, readStorage, writeStorage } from './storage';

export type Choice = { analytics: boolean; ads: boolean };

/** Raise this when the services or their purposes change, and everyone is asked again. */
export const CONSENT_VERSION = 1;

export function parseChoice(stored: string | null): Choice | null {
  try {
    const { version, analytics, ads } = JSON.parse(stored ?? 'null') ?? {};
    if (version !== CONSENT_VERSION) return null;
    return { analytics: analytics === true, ads: ads === true };
  } catch {
    return null;
  }
}

export const readChoice = () => parseChoice(readStorage(STORAGE_KEYS.consent));

export function saveChoice(choice: Choice) {
  const date = new Date().toISOString().slice(0, 10);
  writeStorage(STORAGE_KEYS.consent, JSON.stringify({ version: CONSENT_VERSION, ...choice, date }));
}

/** Runs in <head> so that empty ad spaces don't show, then vanish, for people who said no. */
export const noAdsScript = `(function(){try{var c=JSON.parse(localStorage.getItem('${STORAGE_KEYS.consent}'));if(c&&c.version===${CONSENT_VERSION}&&!c.ads)document.documentElement.dataset.noAds=''}catch(e){}})()`;

type State = {
  /** The banner is showing. */
  asking: boolean;
  choice: Choice | null;
};

let state: State = { asking: false, choice: null };
const listeners = new Set<() => void>();
export const NOTHING_YET = state;

export const getConsent = () => state;

export function setConsent(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

export function onConsent(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
