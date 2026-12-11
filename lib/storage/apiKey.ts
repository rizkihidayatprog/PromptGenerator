import { doc, getDoc, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { getDb } from '@/lib/firebase/client';

const LOCAL_KEY = 'apg_api_key_saved_v1';
const DOC_ID = 'default';

function readLocal(): string {
  if (typeof window === 'undefined') return '';
  try { return localStorage.getItem(LOCAL_KEY) || ''; } catch { return ''; }
}
function writeLocal(v: string) {
  if (typeof window === 'undefined') return;
  try {
    if (v) localStorage.setItem(LOCAL_KEY, v);
    else localStorage.removeItem(LOCAL_KEY);
  } catch {}
}

export async function loadSavedApiKey(): Promise<string> {
  // Try Firebase first, fallback to localStorage.
  try {
    const ref = doc(getDb(), 'app_settings', DOC_ID);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data() as any;
      const key = typeof data?.apiKey === 'string' ? data.apiKey : '';
      if (key) {
        writeLocal(key); // keep local fallback in sync
        return key;
      }
    }
  } catch {
    // ignore and fallback
  }
  return readLocal();
}

export async function saveApiKey(key: string): Promise<{ firebase: boolean }> {
  const clean = (key || '').trim();
  writeLocal(clean); // always persist locally as fallback
  if (!clean) {
    try { await deleteDoc(doc(getDb(), 'app_settings', DOC_ID)); } catch {}
    return { firebase: false };
  }
  try {
    await setDoc(doc(getDb(), 'app_settings', DOC_ID), {
      apiKey: clean,
      updatedAt: serverTimestamp(),
    }, { merge: true });
    return { firebase: true };
  } catch {
    return { firebase: false };
  }
}

export async function clearSavedApiKey(): Promise<void> {
  writeLocal('');
  try { await deleteDoc(doc(getDb(), 'app_settings', DOC_ID)); } catch {}
}
