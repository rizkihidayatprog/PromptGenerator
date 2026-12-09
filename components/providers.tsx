'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { AISettings } from '@/types';
import { defaultSettings, loadPrefs, savePrefs } from '@/lib/storage/local';

type Toast = { id: string; message: string; type?: 'success' | 'error' | 'info' };

interface AppContextValue {
  settings: AISettings;
  setSettings: (s: AISettings) => void;
  apiKey: string;
  setApiKey: (k: string) => void;
  rememberKeyForSession: boolean;
  setRememberKeyForSession: (v: boolean) => void;
  toasts: Toast[];
  notify: (message: string, type?: Toast['type']) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettingsState] = useState<AISettings>(defaultSettings);
  const [apiKey, setApiKeyState] = useState('');
  const [rememberKeyForSession, setRememberKeyForSession] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const prefs = loadPrefs();
    setSettingsState(prefs);
    // Only restore key from sessionStorage if user explicitly opted in previously in this tab session.
    const opt = sessionStorage.getItem('apg_remember_key') === 'true';
    setRememberKeyForSession(opt);
    if (opt) {
      const k = sessionStorage.getItem('apg_api_key') || '';
      if (k) setApiKeyState(k);
    }
    setHydrated(true);
  }, []);

  const setSettings = (s: AISettings) => {
    setSettingsState(s);
    savePrefs(s);
  };

  const setApiKey = (k: string) => {
    setApiKeyState(k);
    if (rememberKeyForSession) sessionStorage.setItem('apg_api_key', k);
  };

  const setRemember = (v: boolean) => {
    setRememberKeyForSession(v);
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('apg_remember_key', String(v));
      if (v) sessionStorage.setItem('apg_api_key', apiKey);
      else { sessionStorage.removeItem('apg_api_key'); }
    }
  };

  const notify = (message: string, type: Toast['type'] = 'info') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  };

  const value = useMemo(() => ({
    settings, setSettings, apiKey, setApiKey,
    rememberKeyForSession, setRememberKeyForSession: setRemember,
    toasts, notify,
  }), [settings, apiKey, rememberKeyForSession, toasts]);

  // avoid hydration mismatch for prefs-dependent UI by rendering children anyway; fields sync after mount
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
