'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Search, ExternalLink, ArrowRight, BookOpen, Sparkles, Info } from 'lucide-react';
import { SKILLS, SKILL_CATEGORIES } from '@/lib/skills/registry';

export default function SkillsPage() {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<string>('all');

  const filtered = useMemo(() => {
    const term = q.toLowerCase().trim();
    return SKILLS.filter((s) => {
      if (cat !== 'all' && s.category !== cat) return false;
      if (!term) return true;
      return [s.name, s.zhName || '', s.description, s.visualStyle, s.engine, s.categoryLabel, s.demo || '', s.id].join(' ').toLowerCase().includes(term);
    });
  }, [q, cat]);

  const activeCategoryLabel = cat === 'all' ? 'Semua kategori' : (SKILL_CATEGORIES.find((c) => c.id === cat)?.label || 'Kategori');

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="mb-2 inline-flex items-center gap-2 rounded-full border border-[#2a3f66] bg-[#111a2b] px-3 py-1 text-xs text-[#cfe2ff]">
            <Sparkles size={13} /> Katalog Style Video
          </p>
          <h1 className="text-2xl font-semibold text-white">Pilih Gaya Video yang Kamu Mau</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-muted">
            Ini adalah daftar gaya visual (style) dari <span className="text-[#dbe8fb]">lemo-opuscar</span>.
            Pilih satu style yang cocok, lalu pakai di Generator. Nanti AI akan membuatkan
            <span className="text-[#dbe8fb]"> naskah voice over</span> dan <span className="text-[#dbe8fb]">instruksi untuk Claude Code</span>.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari style... (mis. chalkboard, anime, peta)" className="w-full rounded-lg border border-border bg-[#0f1624] py-2.5 pl-9 pr-3 text-sm text-white outline-none placeholder:text-[#6f7a8d] focus:border-[#4f7fce] sm:w-[320px]" />
          </div>
          <select value={cat} onChange={(e) => setCat(e.target.value)} className="rounded-lg border border-border bg-[#0f1624] px-3 py-2.5 text-sm text-white outline-none focus:border-[#4f7fce]">
            <option value="all">Semua kategori ({SKILLS.length})</option>
            {SKILL_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-xl border border-border bg-[#101726] p-4">
          <div className="text-xs font-medium text-[#9fc5ff]">Langkah 1</div>
          <div className="mt-1 text-sm text-[#e6edf8]">Pilih style yang sesuai dengan konsep video kamu.</div>
        </div>
        <div className="rounded-xl border border-border bg-[#101726] p-4">
          <div className="text-xs font-medium text-[#9fc5ff]">Langkah 2</div>
          <div className="mt-1 text-sm text-[#e6edf8]">Klik <span className="text-white">Gunakan Style Ini</span> untuk masuk ke Generator.</div>
        </div>
        <div className="rounded-xl border border-border bg-[#101726] p-4">
          <div className="text-xs font-medium text-[#9fc5ff]">Langkah 3</div>
          <div className="mt-1 text-sm text-[#e6edf8]">Isi judul (cukup judul saja), lalu generate prompt-nya.</div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
        <div>Menampilkan <span className="text-[#dbe8fb]">{filtered.length}</span> style • <span className="text-[#dbe8fb]">{activeCategoryLabel}</span></div>
        {(q || cat !== 'all') && (
          <button onClick={() => { setQ(''); setCat('all'); }} className="rounded-md border border-border bg-[#141b29] px-3 py-1.5 text-xs text-[#dbe5f5] hover:bg-[#1a2335]">
            Reset filter
          </button>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((s) => (
          <div key={s.id} className="rounded-xl border border-border bg-panel p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-semibold text-white">{s.name}</h2>
                  {s.zhName && <span className="text-sm text-[#9db0c9]">{s.zhName}</span>}
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#13283f] px-2 py-0.5 text-[10px] font-medium text-[#9fd0ff]">{s.categoryLabel}</span>
                  {s.needsImage && <span className="rounded-full bg-[#3a2314] px-2 py-0.5 text-[10px] text-[#ffcf99]">Butuh image generator</span>}
                </div>
                <p className="mt-3 text-sm leading-6 text-muted">
                  Cocok untuk video bertema <span className="text-[#dbe8fb]">{s.categoryLabel}</span>.
                  {s.demo ? <> Contoh referensi: <span className="text-[#dbe8fb]">&quot;{s.demo}&quot;</span>.</> : null}
                  {s.needsImage ? ' Style ini butuh tool pembuat gambar saat produksi.' : ''}
                </p>
              </div>
            </div>

            <div className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
              <div className="rounded-lg bg-[#101726] p-3">
                <div className="mb-1 flex items-center gap-1.5 text-[#cfe2ff]"><BookOpen size={13} /> Hasil yang dibuat</div>
                <div className="text-muted">Instruksi Claude Code + naskah Voice Over (ElevenLabs) sesuai style ini.</div>
              </div>
              <div className="rounded-lg bg-[#101726] p-3">
                <div className="mb-1 flex items-center gap-1.5 text-[#cfe2ff]"><Info size={13} /> Cocok untuk</div>
                <div className="text-muted">{s.categoryLabel}{s.demo ? ` • Contoh: ${s.demo}` : ''}</div>
              </div>
            </div>

            {s.needsImage && (
              <div className="mt-3 rounded-lg border border-[#5a3a1f] bg-[#1a140f] px-3 py-2 text-xs text-[#ffd9ad]">
                Style ini biasanya butuh tool pembuat gambar saat proses produksi video. Kalau kamu belum punya, pilih style lain yang lebih mudah dulu.
              </div>
            )}

            <div className="mt-3">
              <div className="text-xs text-[#c9d5e8]">Contoh penggunaan:</div>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {s.demo && <span className="rounded-md border border-[#2a4f86] bg-[#122038] px-2 py-1 text-[11px] text-[#cfe2ff]">Demo: {s.demo}</span>}
                <span className="rounded-md border border-border bg-[#121a29] px-2 py-1 text-[11px] text-muted">{s.categoryLabel}</span>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
              <Link href={`/generator?skill=${s.id}`} className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#2a5ea8] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#3470c2]">
                Gunakan Style Ini <ArrowRight size={15} />
              </Link>
              <a href={s.docUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-[#141b29] px-4 py-2.5 text-sm text-[#dbe5f5] hover:bg-[#1a2335]">
                Lihat Panduan Style <ExternalLink size={14} />
              </a>
            </div>
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="rounded-xl border border-dashed border-border bg-panel p-8 text-center">
          <div className="text-sm font-medium text-white">Style tidak ditemukan</div>
          <p className="mt-1 text-sm text-muted">Coba kata kunci lain, atau pilih &quot;Semua kategori&quot;.</p>
        </div>
      )}

      <div className="rounded-xl border border-border bg-[#101726] p-4 text-sm text-muted">
        <span className="font-medium text-[#dbe5f5]">Tips cepat:</span> Kalau bingung, mulai dari style yang familier seperti <span className="text-[#dbe8fb]">Whiteboard</span>, <span className="text-[#dbe8fb]">Chalkboard</span>, atau <span className="text-[#dbe8fb]">Stick-figure Explainer</span>. Kamu tetap bisa ganti style nanti di halaman Generator.
      </div>
    </div>
  );
}
