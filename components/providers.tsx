'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { AISettings } from '@/types';
import { defaultSettings, loadPrefs, savePrefs } from '@/lib/storage/local';
import { loadSavedApiKey, saveApiKey as saveApiKeyToStorage } from '@/lib/storage/apiKey';

type Toast = { id: string; message: string; type?: 'success' | 'error' | 'info' };

interface AppContextValue {
  settings: AISettings;
  setSettings: (s: AISettings) => void;
  apiKey: string;
  setApiKey: (k: string) => void;
  saveApiKey: (k: string) => Promise<{ firebase: boolean }>;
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

  useEffect(() => {
    const prefs = loadPrefs();
    setSettingsState(prefs);

    const opt = sessionStorage.getItem('apg_remember_key') === 'true';
    setRememberKeyForSession(opt);
    if (opt) {
      const k = sessionStorage.getItem('apg_api_key') || '';
      if (k) setApiKeyState(k);
    }

    // Load saved key from Firebase/local fallback (so it can persist across sessions/devices when rules allow)
    void (async () => {
      try {
        const saved = await loadSavedApiKey();
        if (saved) {
          setApiKeyState(saved);
          if (sessionStorage.getItem('apg_remember_key') === 'true') {
            sessionStorage.setItem('apg_api_key', saved);
          }
        }
      } catch {
        // ignore
      }
    })();
  }, []);

  const setSettings = (s: AISettings) => {
    setSettingsState(s);
    savePrefs(s);
  };

  const setApiKey = (k: string) => {
    setApiKeyState(k);
    if (rememberKeyForSession) sessionStorage.setItem('apg_api_key', k);
  };

  const saveApiKey = async (k: string) => {
    const clean = (k || '').trim();
    setApiKeyState(clean);
    if (rememberKeyForSession) {
      if (clean) sessionStorage.setItem('apg_api_key', clean);
      else sessionStorage.removeItem('apg_api_key');
    }
    return await saveApiKeyToStorage(clean);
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
    settings, setSettings, apiKey, setApiKey, saveApiKey,
    rememberKeyForSession, setRememberKeyForSession: setRemember,
    toasts, notify,
  }), [settings, apiKey, rememberKeyForSession, toasts]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
