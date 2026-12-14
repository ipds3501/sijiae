/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext(null);

export const THEMES = [
  { id: 'light', label: 'Light', metaColor: '#fbfdf7' },
  { id: 'dark', label: 'Dark', metaColor: '#0d111d' },
  { id: 'terracotta', label: 'Terracotta', metaColor: '#fdf8f5' },
  { id: 'ocean', label: 'Ocean', metaColor: '#f0f6ff' },
];

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => {
    const saved = localStorage.getItem('sijiae_theme');
    return THEMES.some((t) => t.id === saved) ? saved : 'light';
  });

  const setTheme = useCallback((nextTheme) => {
    if (!THEMES.some((t) => t.id === nextTheme)) return;
    localStorage.setItem('sijiae_theme', nextTheme);
    localStorage.setItem('sijiae_theme_manual', '1');
    setThemeState(nextTheme);
  }, []);

  const applyDefaultTheme = useCallback((defaultId, force = false) => {
    if (!THEMES.some((t) => t.id === defaultId)) return;
    if (!force && localStorage.getItem('sijiae_theme_manual') === '1') return;
    localStorage.setItem('sijiae_theme', defaultId);
    setThemeState(defaultId);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);

    const meta = document.querySelector('meta[name="theme-color"]');
    const current = THEMES.find((t) => t.id === theme);
    if (meta && current) {
      meta.setAttribute('content', current.metaColor);
    }
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, applyDefaultTheme, themes: THEMES }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
