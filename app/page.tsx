'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight, Wand2, Library, KeyRound, Sparkles, Shield, FileJson, Database } from 'lucide-react';
import { SKILLS } from '@/lib/skills/registry';
import { useApp } from '@/components/providers';
import { loadHistory } from '@/lib/storage/history';
import type { HistoryItem } from '@/types';

export default function DashboardPage() {
  const { apiKey, settings } = useApp();
  const [recent, setRecent] = useState<HistoryItem[]>([]);

  useEffect(() => {
    (async () => {
      const items = await loadHistory();
      setRecent(items.slice(0, 4));
    })();
  }, []);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <section className="rounded-2xl border border-border bg-gradient-to-br from-[#121a2a] via-[#101726] to-[#0f1522] p-6 md:p-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#2a3f66] bg-[#16233a] px-3 py-1 text-xs text-[#b9d4ff]">
              <Sparkles size={14} /> Firebase History • No Login • Your AI API Key
            </div>
            <h1 className="text-3xl font-semibold tracking-tight text-white md:text-4xl">Animation Prompt Generator</h1>
            <p className="mt-3 text-sm leading-6 text-[#b7c3d8] md:text-base">
              Ubah topik atau ide cerita menjadi <span className="text-white">animation prompt</span>, <span className="text-white">JSON specification</span>, dan <span className="text-white">Claude Code instructions</span> berdasarkan skill animasi dari repo GitHub.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href="/generator" className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-medium text-white hover:bg-accent-hover">
                <Wand2 size={16} /> Mulai Generate
              </Link>
              <Link href="/skills" className="inline-flex items-center gap-2 rounded-lg border border-border bg-[#141b29] px-4 py-2.5 text-sm font-medium text-[#d9e3f3] hover:bg-[#1a2335]">
                <Library size={16} /> Lihat Skill Library
              </Link>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-2 md:w-[320px]">
            <div className="rounded-xl border border-border bg-[#121a27]/70 p-4">
              <div className="text-xs text-muted">Skills</div>
              <div className="mt-1 text-2xl font-semibold text-white">10</div>
            </div>
            <div className="rounded-xl border border-border bg-[#121a27]/70 p-4">
              <div className="text-xs text-muted">API Key</div>
              <div className={`mt-1 text-sm font-semibold ${apiKey ? 'text-[#8ee3a6]' : 'text-[#ffbf8f]'}`}>{apiKey ? 'Siap' : 'Belum diisi'}</div>
            </div>
            <div className="rounded-xl border border-border bg-[#121a27]/70 p-4">
              <div className="text-xs text-muted">Provider</div>
              <div className="mt-1 truncate text-sm font-medium text-white">{settings.provider}</div>
            </div>
            <div className="rounded-xl border border-border bg-[#121a27]/70 p-4">
              <div className="text-xs text-muted">Model</div>
              <div className="mt-1 truncate text-sm font-medium text-white">{settings.model || 'Default'}</div>
            </div>
          </div>
        </div>
      </section>

      {!apiKey && (
        <div className="flex flex-col gap-3 rounded-xl border border-[#5a4520] bg-[#1d1a12] p-4 text-sm text-[#f0d9a8] md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-3">
            <KeyRound size={18} className="mt-0.5 shrink-0" />
            <div>
              <div className="font-medium text-[#ffe7b0]">API key belum diatur</div>
              <div className="text-[#e7d2a5]">Isi API key milik Anda di Settings agar generator bisa memanggil model AI.</div>
            </div>
          </div>
          <Link href="/settings" className="inline-flex items-center gap-2 rounded-lg border border-[#6b5428] bg-[#2a2314] px-3 py-2 text-[#ffe7b0] hover:bg-[#352b18]">Buka Settings <ArrowRight size={14} /></Link>
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
        <div className="rounded-xl border border-border bg-panel p-5">
          <div className="mb-3 inline-flex rounded-lg bg-[#18243a] p-2 text-[#9ec0ff]"><FileJson size={18} /></div>
          <h3 className="font-medium text-white">Prompt + JSON + Instructions</h3>
          <p className="mt-1 text-sm text-muted">Output siap pakai untuk workflow Claude Code / Remotion, termasuk validasi JSON untuk skill yang mendukung.</p>
        </div>
        <div className="rounded-xl border border-border bg-panel p-5">
          <div className="mb-3 inline-flex rounded-lg bg-[#18243a] p-2 text-[#9ec0ff]"><Shield size={18} /></div>
          <h3 className="font-medium text-white">API key tidak disimpan server</h3>
          <p className="mt-1 text-sm text-muted">Key dipakai hanya untuk request generate. Default hanya di memori sesi; opsi simpan terbatas hanya di tab browser.</p>
        </div>
        <div className="rounded-xl border border-border bg-panel p-5">
          <div className="mb-3 inline-flex rounded-lg bg-[#18243a] p-2 text-[#9ec0ff]"><Database size={18} /></div>
          <h3 className="font-medium text-white">Riwayat tersimpan ke Firebase</h3>
          <p className="mt-1 text-sm text-muted">History prompt disimpan ke Firestore (dengan fallback lokal) agar mudah dibuka kembali.</p>
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">Skill Populer / Tersedia</h2>
          <Link href="/skills" className="text-sm text-[#8cbcff] hover:underline">Lihat semua</Link>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {SKILLS.slice(0, 6).map((skill) => (
            <Link key={skill.id} href={`/generator?skill=${encodeURIComponent(skill.id)}`} className="group rounded-xl border border-border bg-panel p-4 transition hover:border-[#35507d] hover:bg-panel-2">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-medium text-white group-hover:text-[#d7e8ff]">{skill.name}</div>
                  <div className="mt-1 text-xs text-muted">{skill.categoryLabel}</div>
                </div>
                <span className={`rounded-full px-2 py-0.5 text-[10px] ${skill.supportsJson ? 'bg-[#12301d] text-[#95e2af]' : 'bg-[#2a2414] text-[#f0d59a]'}`}>{skill.supportsJson ? 'JSON' : 'Prompt'}</span>
              </div>
              <p className="mt-3 line-clamp-2 text-sm text-[#b4c0d3]">{skill.description}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-border bg-panel p-5">
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-semibold text-white">Riwayat Terbaru</h2>
          <Link href="/history" className="text-sm text-[#8cbcff] hover:underline">Buka history</Link>
        </div>
        {recent.length === 0 ? (
          <p className="text-sm text-muted">Belum ada riwayat. Hasil generate akan muncul di sini (jika history diaktifkan).</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {recent.map((item) => (
              <div key={item.id} className="rounded-lg border border-border bg-[#101726] p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="truncate text-sm font-medium text-white">{item.title || 'Untitled'}</div>
                  <div className="shrink-0 text-[11px] text-muted">{new Date(item.createdAt).toLocaleString('id-ID')}</div>
                </div>
                <div className="mt-1 text-xs text-muted">{item.skillName}</div>
                <p className="mt-2 line-clamp-2 text-sm text-[#b4c0d3]">{item.prompt}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
