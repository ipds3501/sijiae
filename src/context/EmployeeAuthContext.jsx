/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

const EmployeeAuthContext = createContext(null);
const STORAGE_KEY = 'sijiae_pegawai_auth';

function readStoredEmployee() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.nip ? parsed : null;
  } catch {
    return null;
  }
}

export function EmployeeAuthProvider({ children }) {
  const [employee, setEmployee] = useState(readStoredEmployee);
  const [adminSession, setAdminSession] = useState(null);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    supabase.auth.getSession().then(({ data }) => {
      setAdminSession(data.session ?? null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setAdminSession(nextSession ?? null);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  const loginEmployee = useCallback((username, fullName = '') => {
    const cleanUser = String(username || '').trim();
    if (!cleanUser) return;
    const payload = {
      nip: cleanUser,
      fullName: String(fullName || '').trim(),
      loggedInAt: new Date().toISOString(),
    };
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    setEmployee(payload);
  }, []);

  const logoutEmployee = useCallback(() => {
    sessionStorage.removeItem(STORAGE_KEY);
    setEmployee(null);
  }, []);

  const logoutAdmin = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) return;
    await supabase.auth.signOut();
    setAdminSession(null);
  }, []);

  const isAdmin = Boolean(adminSession);
  const isLoggedIn = Boolean(employee || adminSession);

  return (
    <EmployeeAuthContext.Provider
      value={{
        employee,
        adminSession,
        isAdmin,
        isLoggedIn,
        loginEmployee,
        logoutEmployee,
        logoutAdmin,
      }}
    >
      {children}
    </EmployeeAuthContext.Provider>
  );
}

export function useEmployeeAuth() {
  const ctx = useContext(EmployeeAuthContext);
  if (!ctx) throw new Error('useEmployeeAuth must be used inside EmployeeAuthProvider');
  return ctx;
}
