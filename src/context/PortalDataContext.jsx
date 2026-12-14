/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { useTheme } from './ThemeContext';
import {
  INITIAL_CATEGORIES,
  INITIAL_INFO_CARDS,
  INITIAL_LINKS,
  INITIAL_RUNNING_TEXTS,
} from '../data/seedLinks';

const PortalDataContext = createContext(null);

async function loadSupabasePortalData() {
  const [catRes, linksRes, rtRes, icRes, settingRes] = await Promise.all([
    supabase
      .from('e_office_categories')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true }),
    supabase
      .from('e_office_links')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true }),
    supabase
      .from('running_texts')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true }),
    supabase
      .from('info_cards')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true }),
    supabase
      .from('portal_settings')
      .select('value')
      .eq('key', 'default_theme')
      .maybeSingle(),
  ]);

  if (linksRes.error) throw linksRes.error;
  if (rtRes.error) throw rtRes.error;
  if (icRes.error) throw icRes.error;

  const defaultTheme = settingRes?.data?.value?.theme || 'light';

  return {
    categories: catRes.data?.length ? catRes.data : INITIAL_CATEGORIES,
    links: linksRes.data?.length ? linksRes.data : INITIAL_LINKS,
    runningTexts: rtRes.data?.length ? rtRes.data : INITIAL_RUNNING_TEXTS,
    infoCards: icRes.data?.length ? icRes.data : INITIAL_INFO_CARDS,
    defaultTheme,
    source: linksRes.data?.length ? 'supabase' : 'supabase-empty',
  };
}

export function PortalDataProvider({ children }) {
  const { applyDefaultTheme } = useTheme();
  const [categories, setCategories] = useState(INITIAL_CATEGORIES);
  const [links, setLinks] = useState(INITIAL_LINKS);
  const [runningTexts, setRunningTexts] = useState(INITIAL_RUNNING_TEXTS);
  const [infoCards, setInfoCards] = useState(INITIAL_INFO_CARDS);
  const [defaultTheme, setDefaultTheme] = useState('light');
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [source, setSource] = useState(isSupabaseConfigured ? 'supabase' : 'local');
  const [error, setError] = useState(null);

  const refreshData = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setCategories(INITIAL_CATEGORIES);
      setLinks(INITIAL_LINKS);
      setRunningTexts(INITIAL_RUNNING_TEXTS);
      setInfoCards(INITIAL_INFO_CARDS);
      setSource('local');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await loadSupabasePortalData();
      setCategories(data.categories);
      setLinks(data.links);
      setRunningTexts(data.runningTexts);
      setInfoCards(data.infoCards);
      setDefaultTheme(data.defaultTheme);
      applyDefaultTheme(data.defaultTheme, false);
      setSource(data.source);
    } catch (err) {
      setError(err.message || 'Gagal memuat data dari server');
      setCategories(INITIAL_CATEGORIES);
      setLinks(INITIAL_LINKS);
      setRunningTexts(INITIAL_RUNNING_TEXTS);
      setInfoCards(INITIAL_INFO_CARDS);
      setSource('fallback');
    } finally {
      setLoading(false);
    }
  }, [applyDefaultTheme]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    let cancelled = false;
    loadSupabasePortalData()
      .then((data) => {
        if (cancelled) return;
        setCategories(data.categories);
        setLinks(data.links);
        setRunningTexts(data.runningTexts);
        setInfoCards(data.infoCards);
        setDefaultTheme(data.defaultTheme);
        applyDefaultTheme(data.defaultTheme, false);
        setSource(data.source);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message || 'Gagal memuat data dari server');
        setSource('fallback');
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [applyDefaultTheme]);

  return (
    <PortalDataContext.Provider
      value={{
        categories,
        links,
        runningTexts,
        infoCards,
        defaultTheme,
        loading,
        source,
        error,
        refreshData,
      }}
    >
      {children}
    </PortalDataContext.Provider>
  );
}

export function usePortalData() {
  const ctx = useContext(PortalDataContext);
  if (!ctx) throw new Error('usePortalData must be used inside PortalDataProvider');
  return ctx;
}
