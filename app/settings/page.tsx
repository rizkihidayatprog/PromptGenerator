'use client';

import { useState } from 'react';
import { readJsonSafe } from '@/lib/utils';
import { Eye, EyeOff, CheckCircle2, XCircle, Loader2, Shield, Trash2, Save, RefreshCw } from 'lucide-react';
import { useApp } from '@/components/providers';
import type { ProviderId } from '@/types';
import { isHistoryEnabled, setHistoryEnabled } from '@/lib/storage/local';
import { clearHistory } from '@/lib/storage/history';

const PROVIDERS: { id: ProviderId; name: string; defaultBase: string; models: string[]; note: string }[] = [
  { id: 'openai', name: 'OpenAI', defaultBase: 'https://api.openai.com/v1', models: ['gpt-4o-mini', 'gpt-4o', 'gpt-4.1-mini', 'gpt-4.1'], note: 'Gunakan API key dari platform.openai.com.' },
  { id: 'anthropic', name: 'Anthropic', defaultBase: 'https://api.anthropic.com', models: ['claude-sonnet-4-20250514', 'claude-3-5-haiku-latest'], note: 'Gunakan API key dari console.anthropic.com.' },
  { id: 'gemini', name: 'Google Gemini', defaultBase: 'https://generativelanguage.googleapis.com', models: ['gemini-3.8-flash', 'gemini-2.5-flash', 'gemini-2.5-pro'], note: 'Gunakan API key dari Google AI Studio. Jika model lama tidak tersedia, pakai gemini-3.8-flash.' },
  { id: 'compatible', name: 'OpenAI-Compatible', defaultBase: '', models: [], note: 'Untuk endpoint kompatibel OpenAI. Isi Base URL dan nama model manual.' },
];

export default function SettingsPage() {
  const { settings, setSettings, apiKey, setApiKey, saveApiKey, rememberKeyForSession, setRememberKeyForSession, notify } = useApp();
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [localKey, setLocalKey] = useState('');
  const [historyOn, setHistoryOn] = useState<boolean>(() => (typeof window !== 'undefined' ? isHistoryEnabled() : true));
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [loadingModels, setLoadingModels] = useState(false);

  const provider = PROVIDERS.find((p) => p.id === settings.provider) || PROVIDERS[0];
  const modelOptions = availableModels.length ? availableModels : provider.models;

  const onProviderChange = (id: ProviderId) => {
    const p = PROVIDERS.find((x) => x.id === id)!;
    setSettings({ ...settings, provider: id, baseUrl: id === 'compatible' ? settings.baseUrl : '', model: p.models[0] || '' });
    setAvailableModels([]);
    setTestResult(null);
  };

  const saveKey = async () => {
    if (!localKey.trim()) { notify('Masukkan API key terlebih dahulu.', 'error'); return; }
    const key = localKey.trim();
    const r = await saveApiKey(key);
    setLocalKey('');
    setTestResult(null);
    notify(r.firebase ? 'API key disimpan ke Firebase. Mengambil model yang tersedia...' : 'API key disimpan lokal (Firebase belum bisa diakses). Mengambil model yang tersedia...', r.firebase ? 'success' : 'info');
    // auto fetch models for this key
    setLoadingModels(true);
    try {
      const res = await fetch('/api/models', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: settings.provider, apiKey: key, baseUrl: settings.baseUrl || undefined }),
      });
      const data = await readJsonSafe(res);
      if (res.ok && data.ok && Array.isArray(data.models) && data.models.length) {
        const models: string[] = data.models;
        setAvailableModels(models);
        if (!models.includes(settings.model)) {
          setSettings({ ...settings, model: models[0] });
        }
        notify('Model disesuaikan dengan API key (' + models.length + ' model ditemukan).', 'success');
      }
    } catch { /* ignore, user can fetch manually */ } finally { setLoadingModels(false); }
  };

  const clearKey = async () => {
    await saveApiKey('');
    setLocalKey('');
    sessionStorage.removeItem('apg_api_key');
    setTestResult(null);
    notify('API key dihapus (lokal & Firebase).', 'info');
  };

  const fetchModels = async (opts?: { silent?: boolean; autoSelect?: boolean }) => {
    const key = localKey.trim() || apiKey;
    if (!key) { if (!opts?.silent) notify('Masukkan API key terlebih dahulu.', 'error'); return; }
    setLoadingModels(true);
    try {
      const res = await fetch('/api/models', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: settings.provider, apiKey: key, baseUrl: settings.baseUrl || undefined }),
      });
      const data = await readJsonSafe(res);
      if (!res.ok || !data.ok) throw new Error(data?.error || 'Gagal mengambil daftar model.');
      const models: string[] = Array.isArray(data.models) ? data.models : [];
      setAvailableModels(models);
      if (models.length) {
        const current = settings.model.trim();
        const stillValid = current && models.includes(current);
        if (!stillValid && (opts?.autoSelect ?? true)) {
          setSettings({ ...settings, model: models[0] });
        }
      }
      if (!opts?.silent) notify('Daftar model berhasil dimuat dari API key.', 'success');
      return models;
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Gagal mengambil daftar model.';
      if (!opts?.silent) notify(msg, 'error');
      return null;
    } finally {
      setLoadingModels(false);
    }
  };

  const testConnection = async () => {
    const key = localKey.trim() || apiKey;
    if (!key) { notify('Masukkan API key terlebih dahulu.', 'error'); return; }
    if (!settings.model.trim()) { notify('Pilih/isi model terlebih dahulu.', 'error'); return; }
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch('/api/validate-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: settings.provider, apiKey: key, model: settings.model, baseUrl: settings.baseUrl || undefined }),
      });
      const data = await readJsonSafe(res);
      if (res.ok && data.ok) {
        setTestResult({ ok: true, message: data.message || 'Koneksi berhasil.' });
        if (localKey.trim()) { await saveApiKey(localKey.trim()); setLocalKey(''); }
        notify('Koneksi AI berhasil.', 'success');
      } else {
        setTestResult({ ok: false, message: data.error || 'Koneksi gagal.' });
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Tidak dapat menghubungi server.';
      setTestResult({ ok: false, message: msg });
    } finally {
      setTesting(false);
    }
  };

  const toggleHistory = (v: boolean) => {
    setHistoryOn(v);
    setHistoryEnabled(v);
    notify(v ? 'Riwayat lokal diaktifkan.' : 'Riwayat lokal dinonaktifkan.', 'info');
  };

  const handleClearHistory = async () => {
    if (!confirm('Hapus seluruh riwayat prompt (Firebase + lokal browser ini)?')) return;
    await clearHistory();
    notify('Riwayat dihapus.', 'success');
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-white">Settings</h1>
        <p className="mt-1 text-sm text-muted">Konfigurasi AI provider, model, dan preferensi lokal. Tidak ada database, tidak ada login.</p>
      </div>

      <section className="rounded-xl border border-border bg-panel p-5">
        <h2 className="text-base font-semibold text-white">AI Provider Configuration</h2>
        <p className="mt-1 text-sm text-muted">Gunakan API key milik Anda sendiri. Key tidak disimpan permanen dan tidak dikirim ke layanan selain provider yang dipilih.</p>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-sm text-[#d7deea]">Provider</span>
            <select
              value={settings.provider}
              onChange={(e) => onProviderChange(e.target.value as ProviderId)}
              className="w-full rounded-lg border border-border bg-[#0f1624] px-3 py-2.5 text-sm text-white outline-none focus:border-[#4f7fce]"
            >
              {PROVIDERS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <span className="mt-1 block text-xs text-muted">{provider.note}</span>
            {settings.provider === 'anthropic' && (
              <span className="mt-1 block text-xs text-[#f0d38a]">Untuk gateway Anthropic-compatible (mis. Bizkyy): Base URL = https://gateway.bizkyy.com/anthropic (tanpa /v1), API Key = token lisensi.</span>
            )}
          </label>

          <label className="block">
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <span className="block text-sm text-[#d7deea]">Model</span>
              <button type="button" onClick={() => void fetchModels()} disabled={loadingModels || (!localKey.trim() && !apiKey)} className="inline-flex items-center gap-1 rounded-md border border-border bg-[#141b29] px-2 py-1 text-[11px] text-[#cfe2ff] hover:bg-[#1a2335] disabled:opacity-50">
                {loadingModels ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
                {loadingModels ? 'Memuat...' : 'Ambil model dari API key'}
              </button>
            </div>
            <select
              value={modelOptions.includes(settings.model) ? settings.model : (settings.model ? '__custom__' : '')}
              onChange={(e) => {
                const v = e.target.value;
                if (v === '__custom__') return;
                setSettings({ ...settings, model: v });
              }}
              className="w-full rounded-lg border border-border bg-[#0f1624] px-3 py-2.5 text-sm text-white outline-none focus:border-[#4f7fce]"
            >
              <option value="" disabled>Pilih model...</option>
              {modelOptions.map((m) => <option key={m} value={m}>{m}</option>)}
              {settings.model && !modelOptions.includes(settings.model) && <option value="__custom__">{settings.model} (custom)</option>}
            </select>
            <input
              value={settings.model}
              onChange={(e) => setSettings({ ...settings, model: e.target.value })}
              placeholder="Atau ketik nama model manual"
              className="mt-2 w-full rounded-lg border border-border bg-[#0f1624] px-3 py-2.5 text-sm text-white outline-none placeholder:text-[#6f7a8d] focus:border-[#4f7fce]"
            />
            <span className="mt-1 block text-xs text-muted">
              {availableModels.length ? `${availableModels.length} model ditemukan dari API key. Pilih dari dropdown atau ketik manual.` : `Klik "Ambil model dari API key" agar daftar model menyesuaikan akun/key kamu.`}
            </span>
          </label>

          <label className="block md:col-span-2">
            <span className="mb-1.5 block text-sm text-[#d7deea]">API Key</span>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  type={showKey ? 'text' : 'password'}
                  value={localKey}
                  onChange={(e) => setLocalKey(e.target.value)}
                  placeholder={apiKey ? '******** (key sudah tersimpan, ketik untuk mengganti)' : 'Masukkan API key Anda'}
                  className="w-full rounded-lg border border-border bg-[#0f1624] px-3 py-2.5 pr-10 text-sm text-white outline-none placeholder:text-[#6f7a8d] focus:border-[#4f7fce]"
                  autoComplete="off"
                  spellCheck={false}
                />
                <button type="button" onClick={() => setShowKey((s) => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted hover:text-white" aria-label="Toggle API key visibility">
                  {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <button onClick={saveKey} className="inline-flex items-center gap-2 rounded-lg bg-[#2a5ea8] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#3470c2]">
                <Save size={16} /> Simpan
              </button>
              <button onClick={clearKey} className="inline-flex items-center gap-2 rounded-lg border border-border bg-[#161d2b] px-4 py-2.5 text-sm text-[#e6eaf2] hover:bg-[#1d2638]">
                <Trash2 size={16} /> Hapus
              </button>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
              <span className={apiKey ? 'text-[#7ee0b8]' : 'text-[#ffb0b0]'}>{apiKey ? 'Status: API key tersimpan (otomatis dimuat).' : 'Status: API key belum diisi.'}</span>
            </div>
          </label>

          <label className="block md:col-span-2">
            <span className="mb-1.5 block text-sm text-[#d7deea]">Base URL <span className="text-muted">(opsional, untuk provider kompatibel/proxy)</span></span>
            <input
              value={settings.baseUrl || ''}
              onChange={(e) => setSettings({ ...settings, baseUrl: e.target.value })}
              placeholder={provider.defaultBase || 'https://your-endpoint/v1'}
              className="w-full rounded-lg border border-border bg-[#0f1624] px-3 py-2.5 text-sm text-white outline-none placeholder:text-[#6f7a8d] focus:border-[#4f7fce]"
            />
          </label>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button onClick={testConnection} disabled={testing} className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#2a4f86] bg-[#16233a] px-4 py-2.5 text-sm font-medium text-[#cfe2ff] hover:bg-[#1b2c48] disabled:opacity-60 sm:w-auto">
            {testing ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
            {testing ? 'Menguji...' : 'Test Connection'}
          </button>
          {testResult && (
            <div className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${testResult.ok ? 'bg-[#102a22] text-[#8ae7bf]' : 'bg-[#2a1616] text-[#ffbcbc]'}`}>
              {testResult.ok ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
              <span>{testResult.message}</span>
            </div>
          )}
        </div>

        <div className="mt-5 rounded-lg border border-[#30405f] bg-[#101827] p-4 text-sm text-[#cfd8e6]">
          <div className="flex items-start gap-2">
            <Shield size={16} className="mt-0.5 shrink-0 text-[#7db3ff]" />
            <div>
              <div className="font-medium text-white">Catatan keamanan</div>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-muted">
                <li>API key <span className="text-[#dbe5f5]">disimpan ke Firebase</span> (collection <code className="text-[#cfe2ff]">app_settings</code>) dan juga disimpan lokal sebagai fallback.</li>
                <li>API key akan otomatis dimuat saat halaman dibuka (jika Firebase/local tersedia).</li>
                <li>Key tetap dipakai untuk request ke provider AI yang Anda pilih.</li>
                <li>Catatan: app ini tanpa login, jadi batasi akses Firebase/rules dan gunakan API key dengan limit.</li>
              </ul>
              <label className="mt-3 flex items-start gap-2 text-sm text-[#dbe5f5]">
                <input type="checkbox" checked={rememberKeyForSession} onChange={(e) => { setRememberKeyForSession(e.target.checked); notify(e.target.checked ? 'Key juga disimpan di sessionStorage tab ini.' : 'SessionStorage key dimatikan (key tersimpan tetap ada di Firebase/lokal).', 'info'); }} className="h-4 w-4 rounded border-border bg-[#0f1624]" />
                Simpan juga ke sessionStorage tab ini (opsional)
              </label>
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-panel p-5">
        <h2 className="text-base font-semibold text-white">Preferensi Lokal</h2>
        <p className="mt-1 text-sm text-muted">Riwayat dan API key disimpan ke Firebase Firestore (project: generator-2c000) dengan fallback localStorage.</p>
        <div className="mt-4 space-y-4">
          <label className="flex items-start justify-between gap-4 rounded-lg border border-border bg-[#101726] px-4 py-3">
            <div>
              <div className="text-sm text-white">Simpan Prompt History (Firebase + fallback lokal)</div>
              <div className="text-xs text-muted">Menyimpan hasil generate ke Firestore dan cadangan lokal browser. API key tidak ikut disimpan.</div>
            </div>
            <input type="checkbox" checked={historyOn} onChange={(e) => toggleHistory(e.target.checked)} className="h-4 w-4 rounded border-border bg-[#0f1624]" />
          </label>
          <div className="flex flex-col gap-3 rounded-lg border border-border bg-[#101726] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-sm text-white">Hapus semua riwayat</div>
              <div className="text-xs text-muted">Menghapus riwayat dari Firestore dan browser ini.</div>
            </div>
            <button onClick={() => void handleClearHistory()} className="rounded-lg border border-[#5a2a2a] bg-[#1d1212] px-3 py-2 text-sm text-[#ffcbcb] hover:bg-[#2a1616]">Hapus Riwayat</button>
          </div>
        </div>
      </section>
    </div>
  );
}


