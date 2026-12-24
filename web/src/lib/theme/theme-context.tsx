'use client';

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import { readCookieConsent } from '@/lib/cookie-consent';

export type Theme = 'dark' | 'light' | 'system';
export type ResolvedTheme = 'dark' | 'light';

export interface ThemeTransitionOrigin {
  x: number;
  y: number;
}

interface ThemeContextValue {
  theme: Theme;
  resolvedTheme: ResolvedTheme;
  setTheme: (theme: Theme, origin?: ThemeTransitionOrigin) => void;
  toggleTheme: (origin?: ThemeTransitionOrigin) => void;
}

const THEME_STORAGE_KEY = 'sharpmind_theme_v1';

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

type ViewTransitionDocument = Document & {
  startViewTransition?: (updateCallback: () => void) => { finished: Promise<void> };
};

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<Theme>('dark');
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>('dark');

  const getSystemTheme = useCallback((): ResolvedTheme => {
    if (typeof window === 'undefined') return 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }, []);

  const applyThemeDom = useCallback(
    (targetTheme: Theme): ResolvedTheme => {
      const resolved: ResolvedTheme = targetTheme === 'system' ? getSystemTheme() : targetTheme;
      if (typeof document === 'undefined') return resolved;

      document.documentElement.setAttribute('data-theme', resolved);
      if (resolved === 'dark') {
        document.documentElement.classList.add('dark');
        document.documentElement.classList.remove('light');
      } else {
        document.documentElement.classList.add('light');
        document.documentElement.classList.remove('dark');
      }
      return resolved;
    },
    [getSystemTheme]
  );

  const commitTheme = useCallback(
    (targetTheme: Theme, origin?: ThemeTransitionOrigin, animate = true) => {
      const nextResolved: ResolvedTheme =
        targetTheme === 'system' ? getSystemTheme() : targetTheme;

      const doUpdate = () => {
        setThemeState(targetTheme);
        setResolvedTheme(applyThemeDom(targetTheme));
      };

      if (typeof document === 'undefined' || typeof window === 'undefined') {
        doUpdate();
        return;
      }

      const prefersReduced =
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
      const currentAttr = document.documentElement.getAttribute('data-theme');

      if (!animate || prefersReduced || currentAttr === nextResolved) {
        doUpdate();
        return;
      }

      const x = origin?.x ?? window.innerWidth / 2;
      const y = origin?.y ?? window.innerHeight / 2;
      const maxRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      document.documentElement.style.setProperty('--theme-wipe-x', `${x}px`);
      document.documentElement.style.setProperty('--theme-wipe-y', `${y}px`);
      document.documentElement.style.setProperty('--theme-wipe-r', `${maxRadius}px`);

      const doc = document as ViewTransitionDocument;
      if (typeof doc.startViewTransition === 'function') {
        try {
          doc.startViewTransition(() => {
            doUpdate();
          });
          return;
        } catch {
          // Fall through to CSS transition fallback
        }
      }

      document.documentElement.classList.add('theme-wiping');
      doUpdate();
      window.setTimeout(() => {
        document.documentElement.classList.remove('theme-wiping');
      }, 320);
    },
    [applyThemeDom, getSystemTheme]
  );

  useEffect(() => {
    try {
      const stored = localStorage.getItem(THEME_STORAGE_KEY) as Theme | null;
      const initialTheme =
        stored && ['dark', 'light', 'system'].includes(stored) ? stored : 'dark';
      commitTheme(initialTheme, undefined, false);
    } catch {
      commitTheme('dark', undefined, false);
    }
  }, [commitTheme]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => {
      if (theme === 'system') {
        commitTheme('system', undefined, true);
      }
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [theme, commitTheme]);

  const setTheme = useCallback(
    (newTheme: Theme, origin?: ThemeTransitionOrigin) => {
      try {
        const consent = readCookieConsent();
        if (consent?.functional !== false) {
          localStorage.setItem(THEME_STORAGE_KEY, newTheme);
          localStorage.setItem('theme', newTheme);
        }
      } catch {
        // Ignore storage errors
      }
      commitTheme(newTheme, origin, true);
    },
    [commitTheme]
  );

  const toggleTheme = useCallback(
    (origin?: ThemeTransitionOrigin) => {
      const next = resolvedTheme === 'dark' ? 'light' : 'dark';
      setTheme(next, origin);
    },
    [resolvedTheme, setTheme]
  );

  const contextValue = useMemo(
    () => ({ theme, resolvedTheme, setTheme, toggleTheme }),
    [theme, resolvedTheme, setTheme, toggleTheme]
  );

  return <ThemeContext.Provider value={contextValue}>{children}</ThemeContext.Provider>;
};

export const useTheme = (): ThemeContextValue => {
  const context = useContext(ThemeContext);
  if (!context) {
    return {
      theme: 'dark',
      resolvedTheme: 'dark',
      setTheme: () => {},
      toggleTheme: () => {},
    };
  }
  return context;
};
