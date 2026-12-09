import type { HistoryItem } from '@/types';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore';
import { getDb } from '@/lib/firebase/client';
import {
  addHistoryItem as addLocal,
  clearHistory as clearLocal,
  deleteHistoryItem as deleteLocal,
  isHistoryEnabled,
  loadHistory as loadLocal,
} from './local';

const COL = 'prompt_history';

function toMillis(v: unknown): number {
  if (typeof v === 'number') return v;
  if (v && typeof v === 'object' && 'toMillis' in (v as any) && typeof (v as any).toMillis === 'function') {
    return (v as any).toMillis();
  }
  if (typeof v === 'string') {
    const t = Date.parse(v);
    return Number.isNaN(t) ? Date.now() : t;
  }
  return Date.now();
}

export async function loadHistory(): Promise<HistoryItem[]> {
  // Prefer Firestore when available, fall back to local.
  try {
    const db = getDb();
    const q = query(collection(db, COL), orderBy('createdAtMs', 'desc'), limit(50));
    const snap = await getDocs(q);
    const items: HistoryItem[] = snap.docs.map((d) => {
      const data = d.data() as any;
      return {
        id: d.id,
        prompt: String(data.prompt || ''),
        json: data.json ?? null,
        jsonValid: !!data.jsonValid,
        jsonError: data.jsonError || undefined,
        instructions: String(data.instructions || ''),
        voiceover: String(data.voiceover || ''),
        skillId: String(data.skillId || ''),
        skillName: String(data.skillName || ''),
        title: String(data.title || 'Untitled'),
        createdAt: new Date(toMillis(data.createdAtMs ?? data.createdAt)).toISOString(),
      };
    });
    return items;
  } catch {
    return loadLocal();
  }
}

export async function addHistoryItem(item: HistoryItem): Promise<void> {
  if (!isHistoryEnabled()) return;
  // Always keep a local copy as fallback.
  try { addLocal(item); } catch { /* ignore */ }

  try {
    const db = getDb();
    await addDoc(collection(db, COL), {
      title: item.title,
      skillId: item.skillId,
      skillName: item.skillName,
      prompt: item.prompt,
      json: item.json ?? null,
      jsonValid: item.jsonValid,
      jsonError: item.jsonError ?? null,
      instructions: item.instructions,
      voiceover: item.voiceover || '',
      createdAt: serverTimestamp(),
      createdAtMs: Date.now(),
      // never store API keys
    });
  } catch {
    // Firestore unavailable; local copy already saved.
  }
}

export async function deleteHistoryItem(id: string): Promise<void> {
  // remove local copy if present
  try { deleteLocal(id); } catch { /* ignore */ }
  try {
    const db = getDb();
    await deleteDoc(doc(db, COL, id));
  } catch {
    // ignore (may be a local-only id or firestore unavailable)
  }
}

export async function clearHistory(): Promise<void> {
  try { clearLocal(); } catch { /* ignore */ }
  try {
    const db = getDb();
    const q = query(collection(db, COL), limit(100));
    const snap = await getDocs(q);
    await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
  } catch {
    // ignore
  }
}
