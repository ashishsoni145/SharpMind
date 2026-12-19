'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  COOKIE_CONSENT_CHANGED_EVENT,
  COOKIE_PREFERENCES_OPEN_EVENT,
  applyConsentAttributes,
  readCookieConsent,
  writeCookieConsent,
  type CookieConsentPreferences,
} from '@/lib/cookie-consent';
import styles from './CookieConsent.module.css';

interface CookieConsentContextValue {
  consent: CookieConsentPreferences | null;
  hasDecided: boolean;
  isPreferencesOpen: boolean;
  openPreferences: () => void;
  closePreferences: () => void;
  acceptAll: () => void;
  rejectNonEssential: () => void;
  savePreferences: (prefs: { functional: boolean; analytics: boolean }) => void;
}

const CookieConsentContext = createContext<CookieConsentContextValue | undefined>(undefined);

export function CookieConsentProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [hydrated, setHydrated] = useState(false);
  const [consent, setConsent] = useState<CookieConsentPreferences | null>(null);
  const [isPreferencesOpen, setIsPreferencesOpen] = useState(false);
  const [draftFunctional, setDraftFunctional] = useState(true);
  const [draftAnalytics, setDraftAnalytics] = useState(false);

  useEffect(() => {
    const existing = readCookieConsent();
    setConsent(existing);
    if (existing) {
      setDraftFunctional(existing.functional);
      setDraftAnalytics(existing.analytics);
      applyConsentAttributes(existing);
    }
    setHydrated(true);

    const handleConsentChanged = (event: Event) => {
      const detail = (event as CustomEvent<CookieConsentPreferences | null>).detail ?? null;
      setConsent(detail);
      if (detail) {
        setDraftFunctional(detail.functional);
        setDraftAnalytics(detail.analytics);
      }
    };

    const handleOpenPreferences = () => {
      const latest = readCookieConsent();
      setDraftFunctional(latest ? latest.functional : true);
      setDraftAnalytics(latest ? latest.analytics : false);
      setIsPreferencesOpen(true);
    };

    window.addEventListener(COOKIE_CONSENT_CHANGED_EVENT, handleConsentChanged);
    window.addEventListener(COOKIE_PREFERENCES_OPEN_EVENT, handleOpenPreferences);
    return () => {
      window.removeEventListener(COOKIE_CONSENT_CHANGED_EVENT, handleConsentChanged);
      window.removeEventListener(COOKIE_PREFERENCES_OPEN_EVENT, handleOpenPreferences);
    };
  }, []);

  useEffect(() => {
    if (!isPreferencesOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsPreferencesOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isPreferencesOpen]);

  const openPreferences = useCallback(() => {
    const latest = readCookieConsent();
    setDraftFunctional(latest ? latest.functional : true);
    setDraftAnalytics(latest ? latest.analytics : false);
    setIsPreferencesOpen(true);
  }, []);

  const closePreferences = useCallback(() => {
    setIsPreferencesOpen(false);
  }, []);

  const acceptAll = useCallback(() => {
    const saved = writeCookieConsent({ functional: true, analytics: true });
    setConsent(saved);
    setIsPreferencesOpen(false);
  }, []);

  const rejectNonEssential = useCallback(() => {
    const saved = writeCookieConsent({ functional: false, analytics: false });
    setConsent(saved);
    setIsPreferencesOpen(false);
  }, []);

  const savePreferences = useCallback((prefs: { functional: boolean; analytics: boolean }) => {
    const saved = writeCookieConsent(prefs);
    setConsent(saved);
    setIsPreferencesOpen(false);
  }, []);

  const value = useMemo<CookieConsentContextValue>(
    () => ({
      consent,
      hasDecided: consent !== null,
      isPreferencesOpen,
      openPreferences,
      closePreferences,
      acceptAll,
      rejectNonEssential,
      savePreferences,
    }),
    [
      acceptAll,
      closePreferences,
      consent,
      isPreferencesOpen,
      openPreferences,
      rejectNonEssential,
      savePreferences,
    ]
  );

  const isProfileSetup = Boolean(pathname?.startsWith('/complete-profile'));
  const showBanner = hydrated && consent === null && !isPreferencesOpen && !isProfileSetup;

  return (
    <CookieConsentContext.Provider value={value}>
      {children}

      {showBanner && (
        <aside
          className={styles.banner}
          role="dialog"
          aria-labelledby="cookie-banner-title"
          aria-describedby="cookie-banner-desc"
          aria-live="polite"
        >
          <div className={styles.bannerHeader}>
            <h2 id="cookie-banner-title" className={styles.bannerTitle}>
              Cookie preferences
            </h2>
            <span className={styles.bannerBadge}>Privacy</span>
          </div>
          <p id="cookie-banner-desc" className={styles.bannerText}>
            SharpMind uses essential cookies and browser storage to keep your account secure
            and signed in. With your permission, we also use functional and analytics storage
            to remember preferences and improve learning performance. Read our{' '}
            <Link href="/cookies" className={styles.policyLink}>
              Cookie Policy
            </Link>
            .
          </p>
          <div className={styles.bannerActions}>
            <button type="button" className={styles.btnSecondary} onClick={rejectNonEssential}>
              Reject non-essential
            </button>
            <button type="button" className={styles.btnPrimary} onClick={acceptAll}>
              Accept all
            </button>
            <button type="button" className={styles.btnGhost} onClick={openPreferences}>
              Customize preferences
            </button>
          </div>
        </aside>
      )}

      {hydrated && isPreferencesOpen && (
        <div
          className={styles.backdrop}
          onClick={(event) => {
            if (event.target === event.currentTarget && consent !== null) {
              closePreferences();
            }
          }}
        >
          <div
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="cookie-modal-title"
            aria-describedby="cookie-modal-desc"
          >
            <div className={styles.modalHeader}>
              <div>
                <h2 id="cookie-modal-title" className={styles.modalTitle}>
                  Manage cookie preferences
                </h2>
                <p id="cookie-modal-desc" className={styles.modalSubtitle}>
                  Choose which optional cookies and storage categories SharpMind may use on this device.
                </p>
              </div>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={closePreferences}
                aria-label="Close cookie preferences"
              >
                ×
              </button>
            </div>

            <div className={styles.modalBody}>
              <div className={styles.categoryCard}>
                <div className={styles.categoryTop}>
                  <h3 className={styles.categoryTitle}>Strictly necessary</h3>
                  <span className={styles.alwaysOn}>Always active</span>
                </div>
                <p className={styles.categoryDesc}>
                  Required for authentication, session security, CSRF protection, and saving your
                  cookie consent choice. These cannot be turned off.
                </p>
                <p className={styles.categoryMeta}>
                  Includes: sharpmind_cookie_consent, Supabase session storage
                </p>
              </div>

              <div className={styles.categoryCard}>
                <div className={styles.categoryTop}>
                  <h3 className={styles.categoryTitle} id="cookie-functional-label">
                    Functional preferences
                  </h3>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={draftFunctional}
                    aria-labelledby="cookie-functional-label"
                    className={styles.toggle}
                    onClick={() => setDraftFunctional((prev) => !prev)}
                  >
                    <span className={styles.toggleThumb} aria-hidden="true" />
                  </button>
                </div>
                <p className={styles.categoryDesc}>
                  Remembers interface conveniences such as your theme (dark or light), collapsed
                  sidebar state, and workspace layout preferences.
                </p>
                <p className={styles.categoryMeta}>
                  Includes: sharpmind_theme_v1, sharpmind_sidebar_collapsed
                </p>
              </div>

              <div className={styles.categoryCard}>
                <div className={styles.categoryTop}>
                  <h3 className={styles.categoryTitle} id="cookie-analytics-label">
                    Privacy-respecting analytics
                  </h3>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={draftAnalytics}
                    aria-labelledby="cookie-analytics-label"
                    className={styles.toggle}
                    onClick={() => setDraftAnalytics((prev) => !prev)}
                  >
                    <span className={styles.toggleThumb} aria-hidden="true" />
                  </button>
                </div>
                <p className={styles.categoryDesc}>
                  Helps us understand feature usage and page performance in aggregate so we can
                  improve SharpMind. We never sell student data or run cross-site ad trackers.
                </p>
                <p className={styles.categoryMeta}>
                  Status: optional, off by default until you opt in
                </p>
              </div>
            </div>

            <div className={styles.modalFooter}>
              <p className={styles.modalFooterNote}>
                You can update your choice at any time from the footer or{' '}
                <Link href="/cookies" className={styles.policyLink} onClick={closePreferences}>
                  Cookie Policy
                </Link>
                .
              </p>
              <button type="button" className={styles.btnSecondary} onClick={rejectNonEssential}>
                Reject non-essential
              </button>
              <button
                type="button"
                className={styles.btnSecondary}
                onClick={() =>
                  savePreferences({ functional: draftFunctional, analytics: draftAnalytics })
                }
              >
                Save preferences
              </button>
              <button type="button" className={styles.btnPrimary} onClick={acceptAll}>
                Accept all
              </button>
            </div>
          </div>
        </div>
      )}
    </CookieConsentContext.Provider>
  );
}

export function useCookieConsent(): CookieConsentContextValue {
  const context = useContext(CookieConsentContext);
  if (!context) {
    throw new Error('useCookieConsent must be used within a CookieConsentProvider');
  }
  return context;
}
