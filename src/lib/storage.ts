/** localStorage can throw (private mode, blocked cookies, full quota), so failures are ignored. */
export function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // The preference just won't be remembered.
  }
}

export const STORAGE_KEYS = { lastMode: 'last-mode', theme: 'theme', consent: 'consent' } as const;
