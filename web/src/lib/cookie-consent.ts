export const COOKIE_CONSENT_COOKIE_NAME = 'sharpmind_cookie_consent';
export const COOKIE_CONSENT_STORAGE_KEY = 'sharpmind_cookie_consent_v1';
export const COOKIE_CONSENT_VERSION = '1.0';
export const COOKIE_CONSENT_MAX_AGE_SECONDS = 60 * 60 * 24 * 365; // 1 year

export const COOKIE_CONSENT_CHANGED_EVENT = 'sharpmind:cookie-consent-changed';
export const COOKIE_PREFERENCES_OPEN_EVENT = 'sharpmind:open-cookie-preferences';

export type CookieCategory = 'necessary' | 'functional' | 'analytics';

export interface CookieConsentPreferences {
  version: string;
  necessary: true;
  functional: boolean;
  analytics: boolean;
  updatedAt: string;
}

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof document !== 'undefined';
}

function parseConsentJson(raw: string | null | undefined): CookieConsentPreferences | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<CookieConsentPreferences>;
    if (
      parsed &&
      parsed.version === COOKIE_CONSENT_VERSION &&
      typeof parsed.functional === 'boolean' &&
      typeof parsed.analytics === 'boolean' &&
      typeof parsed.updatedAt === 'string'
    ) {
      return {
        version: COOKIE_CONSENT_VERSION,
        necessary: true,
        functional: parsed.functional,
        analytics: parsed.analytics,
        updatedAt: parsed.updatedAt,
      };
    }
    return null;
  } catch {
    return null;
  }
}

function readCookieValue(name: string): string | null {
  if (!isBrowser()) return null;
  try {
    const target = `${encodeURIComponent(name)}=`;
    const parts = document.cookie.split(';');
    for (const part of parts) {
      const trimmed = part.trim();
      if (trimmed.startsWith(target)) {
        return decodeURIComponent(trimmed.slice(target.length));
      }
    }
    return null;
  } catch {
    return null;
  }
}

function writeCookieValue(name: string, value: string, maxAgeSeconds: number): void {
  if (!isBrowser()) return;
  try {
    const secure = window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAgeSeconds}; SameSite=Lax${secure}`;
  } catch {
    // Ignore cookie write failures in restricted environments
  }
}

export function applyConsentAttributes(consent: CookieConsentPreferences | null): void {
  if (!isBrowser()) return;
  const root = document.documentElement;
  if (!consent) {
    delete root.dataset.cookieConsent;
    delete root.dataset.cookieFunctional;
    delete root.dataset.cookieAnalytics;
    return;
  }
  root.dataset.cookieConsent = consent.version;
  root.dataset.cookieFunctional = consent.functional ? 'granted' : 'denied';
  root.dataset.cookieAnalytics = consent.analytics ? 'granted' : 'denied';
}

export function readCookieConsent(): CookieConsentPreferences | null {
  if (!isBrowser()) return null;

  const fromCookie = parseConsentJson(readCookieValue(COOKIE_CONSENT_COOKIE_NAME));
  if (fromCookie) return fromCookie;

  try {
    const fromStorage = parseConsentJson(localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY));
    if (fromStorage) return fromStorage;
  } catch {
    // Ignore storage read failures
  }

  return null;
}

export function writeCookieConsent(input: {
  functional: boolean;
  analytics: boolean;
}): CookieConsentPreferences {
  const preferences: CookieConsentPreferences = {
    version: COOKIE_CONSENT_VERSION,
    necessary: true,
    functional: input.functional,
    analytics: input.analytics,
    updatedAt: new Date().toISOString(),
  };

  if (isBrowser()) {
    const serialized = JSON.stringify(preferences);
    writeCookieValue(COOKIE_CONSENT_COOKIE_NAME, serialized, COOKIE_CONSENT_MAX_AGE_SECONDS);
    try {
      localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, serialized);
    } catch {
      // Ignore storage write failures
    }
    applyConsentAttributes(preferences);
    window.dispatchEvent(
      new CustomEvent<CookieConsentPreferences>(COOKIE_CONSENT_CHANGED_EVENT, {
        detail: preferences,
      })
    );
  }

  return preferences;
}

export function clearCookieConsent(): void {
  if (!isBrowser()) return;
  writeCookieValue(COOKIE_CONSENT_COOKIE_NAME, '', 0);
  try {
    localStorage.removeItem(COOKIE_CONSENT_STORAGE_KEY);
  } catch {
    // Ignore
  }
  applyConsentAttributes(null);
  window.dispatchEvent(
    new CustomEvent<CookieConsentPreferences | null>(COOKIE_CONSENT_CHANGED_EVENT, {
      detail: null,
    })
  );
}

export function isCategoryAllowed(category: CookieCategory): boolean {
  if (category === 'necessary') return true;
  const consent = readCookieConsent();
  if (!consent) return false;
  return Boolean(consent[category]);
}

export function openCookiePreferences(): void {
  if (!isBrowser()) return;
  window.dispatchEvent(new CustomEvent(COOKIE_PREFERENCES_OPEN_EVENT));
}
