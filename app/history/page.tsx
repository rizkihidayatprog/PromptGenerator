'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Clock, Trash2, Search, Copy, Download, Eye, X, FileJson, FileText, Terminal, Database } from 'lucide-react';
import { clearHistory, deleteHistoryItem, loadHistory } from '@/lib/storage/history';
import type { HistoryItem } from '@/types';
import { downloadBlob, safeFilename } from '@/lib/utils';
import { useApp } from '@/components/providers';

export default function HistoryPage() {
  const { notify } = useApp();
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState<HistoryItem | null>(null);
  const [tab, setTab] = useState<'voiceover' | 'instructions'>('voiceover');
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    setLoading(true);
    try {
      const data = await loadHistory();
      setItems(data);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { void refresh(); }, []);

  const filtered = useMemo(() => {
    const term = q.toLowerCase().trim();
    if (!term) return items;
    return items.filter((i) => [i.title, i.skillName, i.prompt].join(' ').toLowerCase().includes(term));
  }, [items, q]);

  const onDelete = async (id: string) => {
    await deleteHistoryItem(id);
    await refresh();
    if (selected?.id === id) setSelected(null);
    notify('Riwayat dihapus.', 'info');
  };

  const onClear = async () => {
    if (!confirm('Hapus seluruh riwayat?')) return;
    await clearHistory();
    await refresh();
    setSelected(null);
    notify('Semua riwayat dihapus.', 'success');
  };

  const copyText = async (text: string, label: string) => {
    try { await navigator.clipboard.writeText(text); notify(`${label} disalin.`, 'success'); }
    catch { notify('Gagal menyalin.', 'error'); }
  };

  const exportItem = (item: HistoryItem) => {
    const md = `# ${item.title}\n\n- Skill: ${item.skillName}\n- Created: ${item.createdAt}\n\n## Voice Over (ElevenLabs)\n\n${item.voiceover || '_Tidak tersedia._'}\n\n## Claude Code Instructions\n\n${item.instructions}\n`;
    downloadBlob(`${safeFilename(item.title)}.md`, md, 'text/markdown;charset=utf-8');
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-white">Prompt History</h1>
          <p className="mt-1 text-sm text-muted">Riwayat hasil generator disimpan ke Firebase (Firestore) dengan fallback lokal di browser.</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari judul/skill..." className="w-full rounded-lg border border-border bg-[#0f1624] py-2.5 pl-9 pr-3 text-sm text-white outline-none placeholder:text-[#6f7a8d] focus:border-[#4f7fce] sm:w-[260px]" />
          </div>
          <button onClick={onClear} className="rounded-lg border border-[#5a2a2a] bg-[#1d1212] px-4 py-2.5 text-sm text-[#ffcbcb] hover:bg-[#2a1616]">Hapus Semua</button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="rounded-xl border border-border bg-panel p-4">
          <div className="mb-3 flex items-center justify-between text-sm text-muted">
            <span>{loading ? 'Memuat...' : `${filtered.length} item`}</span>
            <span className="inline-flex items-center gap-1 text-xs text-[#8ea0ba]"><Database size={12} /> Firebase</span>
          </div>
          <div className="space-y-3">
            {!loading && filtered.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border bg-[#101726] p-6 text-center text-sm text-muted">
                Belum ada riwayat. <Link href="/generator" className="text-[#8cbcff] hover:underline">Buat prompt baru</Link>.
              </div>
            ) : filtered.map((item) => (
              <div key={item.id} className={`rounded-lg border p-4 ${selected?.id === item.id ? 'border-[#3f6fb3] bg-[#132038]' : 'border-border bg-[#101726]'}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="truncate font-medium text-white">{item.title || 'Untitled'}</div>
                    <div className="mt-1 text-xs text-muted">{item.skillName}</div>
                    <div className="mt-1 flex items-center gap-1 text-[11px] text-muted"><Clock size={12} /> {new Date(item.createdAt).toLocaleString('id-ID')}</div>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button onClick={() => { setSelected(item); setTab('voiceover'); }} className="rounded-md border border-border bg-[#141b29] p-2 text-[#cfe2ff] hover:bg-[#1a2335]" aria-label="Lihat"><Eye size={14} /></button>
                    <button onClick={() => exportItem(item)} className="rounded-md border border-border bg-[#141b29] p-2 text-[#cfe2ff] hover:bg-[#1a2335]" aria-label="Export"><Download size={14} /></button>
                    <button onClick={() => void onDelete(item.id)} className="rounded-md border border-border bg-[#141b29] p-2 text-[#ffb0b0] hover:bg-[#221417]" aria-label="Hapus"><Trash2 size={14} /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-muted">Catatan: Jika aturan Firestore menolak akses, aplikasi akan memakai fallback riwayat lokal browser.</p>
        </div>

        <div className="rounded-xl border border-border bg-panel p-4">
          {!selected ? (
            <div className="flex min-h-[300px] items-center justify-center rounded-lg border border-dashed border-border bg-[#101726] p-6 text-center text-sm text-muted">
              Pilih item riwayat untuk melihat detail.
            </div>
          ) : (
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-white">{selected.title}</h2>
                  <p className="mt-1 text-sm text-muted">{selected.skillName} · {new Date(selected.createdAt).toLocaleString('id-ID')}</p>
                </div>
                <button onClick={() => setSelected(null)} className="rounded-md border border-border bg-[#141b29] p-2 text-muted hover:text-white" aria-label="Tutup"><X size={15} /></button>
              </div>

              <div className="mt-4 flex flex-col gap-1 rounded-lg border border-border bg-[#0f1624] p-1 sm:flex-row">
                {([
                  { id: 'voiceover', label: 'Voice Over', icon: FileText },
                  { id: 'instructions', label: 'Instructions', icon: Terminal },
                ] as const).map((t) => {
                  const Icon = t.icon;
                  return (
                    <button key={t.id} onClick={() => setTab(t.id)} className={`inline-flex flex-1 items-center justify-center gap-2 rounded-md px-3 py-2 text-sm ${tab === t.id ? 'bg-[#1a2942] text-white' : 'text-[#aab4c5] hover:text-white'}`}>
                      <Icon size={15} /> {t.label}
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:justify-end">
                {tab === 'voiceover' && selected.voiceover && <button onClick={() => copyText(selected.voiceover || '', 'Voice over')} className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-border bg-[#141b29] px-2.5 py-2 text-xs text-[#dbe5f5] hover:bg-[#1a2335] sm:w-auto"><Copy size={13} /> Copy</button>}
                {tab === 'instructions' && <button onClick={() => copyText(selected.instructions, 'Instructions')} className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-border bg-[#141b29] px-2.5 py-2 text-xs text-[#dbe5f5] hover:bg-[#1a2335] sm:w-auto"><Copy size={13} /> Copy</button>}
              </div>

              <div className="mt-3">
                {tab === 'voiceover' && (selected.voiceover ? <pre className="max-h-[520px] overflow-auto whitespace-pre-wrap rounded-lg border border-border bg-[#0b111b] p-4 text-sm leading-6 text-[#f2ead8]">{selected.voiceover}</pre> : <div className="rounded-lg border border-[#3a3520] bg-[#1b1a12] p-4 text-sm text-[#f0dea8]">Voice over belum tersedia untuk item ini (hasil generate lama).</div>)}
                {tab === 'instructions' && <pre className="max-h-[520px] overflow-auto whitespace-pre-wrap rounded-lg border border-border bg-[#0b111b] p-4 text-sm leading-6 text-[#dce5f2]">{selected.instructions}</pre>}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
