import type { AISettings, HistoryItem } from '@/types';

const PREFS_KEY = 'apg_prefs_v1';
const HISTORY_KEY = 'apg_history_v1';
const HISTORY_ENABLED_KEY = 'apg_history_enabled_v1';

export const defaultSettings: AISettings = {
  provider: 'openai',
  model: '',
  baseUrl: '',
};

export function loadPrefs(): AISettings {
  if (typeof window === 'undefined') return defaultSettings;
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return defaultSettings;
    const p = JSON.parse(raw);
    return {
      provider: p.provider || 'openai',
      model: typeof p.model === 'string' ? p.model : '',
      baseUrl: typeof p.baseUrl === 'string' ? p.baseUrl : '',
    };
  } catch { return defaultSettings; }
}

export function savePrefs(prefs: AISettings) {
  if (typeof window === 'undefined') return;
  // NEVER store api key
  const safe = { provider: prefs.provider, model: prefs.model || '', baseUrl: prefs.baseUrl || '' };
  localStorage.setItem(PREFS_KEY, JSON.stringify(safe));
}

export function isHistoryEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  const v = localStorage.getItem(HISTORY_ENABLED_KEY);
  return v === null ? true : v === 'true';
}
export function setHistoryEnabled(v: boolean) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(HISTORY_ENABLED_KEY, String(v));
}

export function loadHistory(): HistoryItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch { return []; }
}

export function saveHistory(items: HistoryItem[]) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(HISTORY_KEY, JSON.stringify(items.slice(0, 50)));
}

export function addHistoryItem(item: HistoryItem) {
  if (!isHistoryEnabled()) return;
  const items = loadHistory();
  items.unshift(item);
  saveHistory(items);
}

export function deleteHistoryItem(id: string) {
  saveHistory(loadHistory().filter(i => i.id !== id));
}

export function clearHistory() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(HISTORY_KEY);
}
