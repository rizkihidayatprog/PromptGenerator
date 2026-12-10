'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Search, ExternalLink, ArrowRight, Code2, Braces } from 'lucide-react';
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

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-white">Style Library (lemo-opuscar)</h1>
          <p className="mt-1 text-sm text-muted">{SKILLS.length} film styles dari repository <code className="rounded bg-[#162033] px-1.5 py-0.5 text-[#cfe2ff]">lemomo-ai/lemo-opuscar</code>. Pilih style untuk dipakai di generator.</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari skill..." className="w-full rounded-lg border border-border bg-[#0f1624] py-2.5 pl-9 pr-3 text-sm text-white outline-none placeholder:text-[#6f7a8d] focus:border-[#4f7fce] sm:w-[260px]" />
          </div>
          <select value={cat} onChange={(e) => setCat(e.target.value)} className="rounded-lg border border-border bg-[#0f1624] px-3 py-2.5 text-sm text-white outline-none focus:border-[#4f7fce]">
            <option value="all">Semua kategori ({SKILLS.length})</option>
            {SKILL_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((s) => (
          <div key={s.id} className="rounded-xl border border-border bg-panel p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-semibold text-white">{s.name}</h2>
                  {s.zhName && <span className="text-sm text-[#9db0c9]">{s.zhName}</span>}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#13283f] px-2 py-0.5 text-[10px] font-medium text-[#9fd0ff]">{s.categoryLabel}</span>
                  {s.needsImage && <span className="rounded-full bg-[#3a2314] px-2 py-0.5 text-[10px] text-[#ffcf99]">Needs image generator</span>}
                </div>
                <p className="mt-2 text-sm leading-6 text-muted">{s.description}</p>
              </div>
            </div>

            <div className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
              <div className="rounded-lg bg-[#101726] p-3">
                <div className="mb-1 flex items-center gap-1.5 text-[#cfe2ff]"><Code2 size={13} /> Engine / Output</div>
                <div className="text-muted">{s.engine}</div>
                <div className="mt-1 text-muted">{s.outputFormat}</div>
              </div>
              <div className="rounded-lg bg-[#101726] p-3">
                <div className="mb-1 flex items-center gap-1.5 text-[#cfe2ff]"><Braces size={13} /> Schema / Format</div>
                <div className="break-words text-muted">{s.schemaSummary}</div>
              </div>
            </div>

            <div className="mt-3">
              <div className="text-xs text-[#c9d5e8]">Demo / Cocok untuk:</div>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {s.demo && <span className="rounded-md border border-[#2a4f86] bg-[#122038] px-2 py-1 text-[11px] text-[#cfe2ff]">Demo: {s.demo}</span>}
                {s.useCases.filter(u => !u.startsWith('Demo:')).map((u) => <span key={u} className="rounded-md border border-border bg-[#121a29] px-2 py-1 text-[11px] text-muted">{u}</span>)}
              </div>
            </div>

            <div className="mt-3 text-xs text-muted">
              <span className="text-[#c9d5e8]">Kebutuhan:</span> {s.requirements.join(' · ')}
              {s.aliasOf && <span className="ml-2 text-[#f0d38a]">(alias: {s.aliasOf})</span>}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Link href={`/generator?skill=${s.id}`} className="inline-flex items-center gap-2 rounded-lg bg-[#2a5ea8] px-3 py-2 text-sm font-medium text-white hover:bg-[#3470c2]">
                Pakai Style Ini <ArrowRight size={15} />
              </Link>
              <a href={s.docUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-lg border border-border bg-[#141b29] px-3 py-2 text-sm text-[#dbe5f5] hover:bg-[#1a2335]">
                STYLE.md <ExternalLink size={14} />
              </a>
            </div>
          </div>
        ))}
      </div>
      {filtered.length === 0 && <div className="rounded-xl border border-dashed border-border bg-panel p-8 text-center text-sm text-muted">Tidak ada style yang cocok.</div>}

      <div className="rounded-xl border border-border bg-[#101726] p-4 text-sm text-muted">
        <span className="font-medium text-[#dbe5f5]">Catatan:</span> Style bersumber dari <code className="text-[#cfe2ff]">lemomo-ai/lemo-opuscar</code> (99 film styles). Style bertanda <span className="text-[#ffcf99]">Needs image generator</span> butuh image tool (mis. Codex image tool) saat produksi.
      </div>
    </div>
  );
}
