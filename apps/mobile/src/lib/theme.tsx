import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useColorScheme } from 'react-native';

export type ThemeMode = 'dark' | 'light';

export interface Palette {
  bg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  textMuted: string;
  accent: string;
  accentSoft: string;
  primaryBg: string;
  primaryFg: string;
  warning: string;
  danger: string;
  sky: string;
}

const DARK: Palette = {
  bg: '#090909',
  surface: '#141416',
  surfaceAlt: '#1c1c20',
  border: 'rgba(255,255,255,0.1)',
  text: '#ffffff',
  textMuted: '#9ca3af',
  accent: '#10b981',
  accentSoft: 'rgba(16,185,129,0.16)',
  primaryBg: '#ffffff',
  primaryFg: '#090909',
  warning: '#f59e0b',
  danger: '#fb7185',
  sky: '#38bdf8',
};

const LIGHT: Palette = {
  bg: '#f6f7f9',
  surface: '#ffffff',
  surfaceAlt: '#eef0f4',
  border: 'rgba(15,23,42,0.1)',
  text: '#0b0d12',
  textMuted: '#475061',
  accent: '#059669',
  accentSoft: 'rgba(16,185,129,0.14)',
  primaryBg: '#0b0d12',
  primaryFg: '#ffffff',
  warning: '#d97706',
  danger: '#e11d48',
  sky: '#0284c7',
};

interface ThemeCtx {
  mode: ThemeMode;
  colors: Palette;
  toggleTheme: () => void;
  setMode: (m: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeCtx>({
  mode: 'dark',
  colors: DARK,
  toggleTheme: () => {},
  setMode: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const sys = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>(sys === 'light' ? 'light' : 'dark');

  useEffect(() => {
    AsyncStorage.getItem('sharpmind_mobile_theme')
      .then((v) => {
        if (v === 'light' || v === 'dark') setModeState(v);
      })
      .catch(() => {});
  }, []);

  const setMode = (m: ThemeMode) => {
    setModeState(m);
    AsyncStorage.setItem('sharpmind_mobile_theme', m).catch(() => {});
  };

  const value = useMemo(
    () => ({
      mode,
      colors: mode === 'dark' ? DARK : LIGHT,
      toggleTheme: () => setMode(mode === 'dark' ? 'light' : 'dark'),
      setMode,
    }),
    [mode]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
