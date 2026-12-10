'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Wand2, Loader2, Plus, Trash2, Copy, Download, RefreshCw, Info, AlertTriangle, CheckCircle2, FileJson, FileText, Terminal, Sparkles
} from 'lucide-react';
import { SKILLS, getSkillById } from '@/lib/skills/registry';
import { useApp } from '@/components/providers';
import { addHistoryItem } from '@/lib/storage/history';
import { isHistoryEnabled } from '@/lib/storage/local';
import { uid, safeFilename, downloadBlob, readJsonSafe } from '@/lib/utils';
import type { GeneratorFormData, GenerateResult } from '@/types';

const CATEGORIES = ['Education', 'Technology', 'Business', 'Science', 'History', 'Law', 'Health', 'Finance', 'Storytelling', 'Marketing', 'Others'];
const AUDIENCES = ['General', 'Students', 'Professionals', 'Children', 'Teenagers', 'Business Owners', 'Developers', 'Educators'];
const NARRATIVE_LANGS = ['Indonesian', 'English', 'Bilingual (ID/EN)', 'Custom'];
const VISUAL_STYLES = ['2D Animation', '3D Animation', 'Flat Vector', 'Minimalist', 'Cinematic', 'Cartoon', 'Isometric', 'Infographic', 'Explainer', 'Custom'];
const MOTION_OPTIONS = ['Fade In / Fade Out', 'Zoom In / Zoom Out', 'Slide', 'Rotate', 'Scale', 'Morph', 'Bounce', 'Parallax', 'Follow Path', 'Explode', 'Reveal', 'Custom'];
const CAMERA_OPTIONS = ['Static Camera', 'Pan', 'Tilt', 'Dolly', 'Tracking', 'Orbit', 'Zoom', 'POV'];
const TRANSITION_OPTIONS = ['Cut', 'Fade', 'Dissolve', 'Whip', 'Slide', 'Morph', 'Zoom Transition', 'Match Cut'];
const SPEEDS = ['Slow', 'Medium', 'Fast', 'Dynamic', 'Custom'];
const MOODS = ['Professional', 'Cinematic', 'Dramatic', 'Educational', 'Inspirational', 'Futuristic', 'Playful', 'Serious', 'Emotional', 'Minimalist'];
const TONES = ['Clean', 'Bold', 'Soft', 'Dark', 'Bright', 'Warm', 'Cool', 'Neutral', 'High Contrast'];
const ENGINES = ['Skill Default', 'GSAP', 'Three.js', 'Canvas', 'Custom'];
const DURATIONS = ['60', '90', '120', '180', '300', 'Custom'];
const FPS_OPTIONS = ['24', '25', '30', '60'];
const ASPECTS = ['9:16', '16:9', '1:1', '4:5', 'Custom'];
const RESOLUTIONS = ['720p', '1080p', '1440p', '4K'];
const FORMATS = ['Skill Default', 'HTML', 'JSON', 'MP4 (rendered by skill)', 'Custom'];
const LANGUAGES = ['Indonesian', 'English', 'Custom'];

function defaultForm(skillId: string): GeneratorFormData {
  const s = getSkillById(skillId) || SKILLS[0];
  return {
    title: '',
    topic: '',
    category: 'Education',
    targetAudience: 'General',
    objective: '',
    storyDescription: '',
    opening: '',
    mainContent: '',
    closing: '',
    scenes: [{ id: uid('scene'), description: '' }],
    narrativeLanguage: 'Indonesian',
    skillId: s.id,
    visualStyle: s.visualStyle,
    referenceDescription: '',
    customStyle: '',
    mainCharacter: '',
    characterDna: '',
    objects: [{ id: uid('obj'), name: '' }],
    background: '',
    keyInformation: '',
    textOnScreen: '',
    brandColor: '#6ea8ff',
    referenceAssets: '',
    motions: [],
    cameraMovements: [],
    transitions: [],
    speed: 'Medium',
    mood: 'Educational',
    visualTone: 'Clean',
    soundDirection: '',
    engine: 'Skill Default',
    duration: '60',
    fps: '30',
    aspectRatio: '9:16',
    resolution: '1080p',
    outputFormat: 'Skill Default',
    language: 'Indonesian',
    customDuration: '60',
  };
}

function Field({ label, required, hint, children }: { label: string; required?: boolean; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm text-[#d7deea]">
        {label} {required && <span className="text-[#ff9b9b]">*</span>}
      </span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

const inputCls = 'w-full rounded-lg border border-border bg-[#0f1624] px-3 py-2.5 text-sm text-white outline-none placeholder:text-[#6f7a8d] focus:border-[#4f7fce]';
const textareaCls = inputCls + ' min-h-[96px] resize-y';

function ChipSelect({ options, value, onChange }: { options: string[]; value: string[]; onChange: (v: string[]) => void }) {
  const toggle = (opt: string) => {
    onChange(value.includes(opt) ? value.filter((x) => x !== opt) : [...value, opt]);
  };
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => {
        const active = value.includes(opt);
        return (
          <button
            type="button"
            key={opt}
            onClick={() => toggle(opt)}
            className={`rounded-md border px-2.5 py-1.5 text-xs transition-colors ${active ? 'border-[#3f6fb3] bg-[#183056] text-[#d7e8ff]' : 'border-border bg-[#121a29] text-[#aeb9cb] hover:bg-[#182133] hover:text-white'}`}
          >
            {opt}
          </button>
        );
      })}
    </div>
  );
}

function GeneratorInner() {
  const searchParams = useSearchParams();
  const initialSkill = searchParams.get('skill') || 'kurzgesagt';
  const { settings, apiKey, notify } = useApp();
  const [form, setForm] = useState<GeneratorFormData>(() => defaultForm(getSkillById(initialSkill) ? initialSkill : 'kurzgesagt'));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GenerateResult | null>(null);
  const [tab, setTab] = useState<'all' | 'voiceover' | 'instructions'>('all');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [autofilling, setAutofilling] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [expectedSec, setExpectedSec] = useState(45);

  const skill = useMemo(() => getSkillById(form.skillId) || SKILLS[0], [form.skillId]);

  useEffect(() => {
    const sid = searchParams.get('skill');
    if (sid && getSkillById(sid)) {
      const s = getSkillById(sid)!;
      setForm((f) => ({ ...f, skillId: s.id, visualStyle: s.visualStyle }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const set = <K extends keyof GeneratorFormData>(key: K, val: GeneratorFormData[K]) => setForm((f) => ({ ...f, [key]: val }));

  const onSkillChange = (id: string) => {
    const s = getSkillById(id);
    if (!s) return;
    setForm((f) => ({ ...f, skillId: id, visualStyle: s.visualStyle, engine: 'Skill Default', outputFormat: 'Skill Default' }));
  };

  const addScene = () => set('scenes', [...form.scenes, { id: uid('scene'), description: '' }]);
  const removeScene = (id: string) => set('scenes', form.scenes.length > 1 ? form.scenes.filter((s) => s.id !== id) : form.scenes);
  const updateScene = (id: string, description: string) => set('scenes', form.scenes.map((s) => (s.id === id ? { ...s, description } : s)));

  const addObject = () => set('objects', [...form.objects, { id: uid('obj'), name: '' }]);
  const removeObject = (id: string) => set('objects', form.objects.length > 1 ? form.objects.filter((o) => o.id !== id) : form.objects);
  const updateObject = (id: string, name: string) => set('objects', form.objects.map((o) => (o.id === id ? { ...o, name } : o)));


  useEffect(() => {
    if (!loading && !autofilling) return;
    const t = setInterval(() => {
      setProgress((p) => {
        const cap = 95;
        if (p >= cap) return p;
        const step = p < 40 ? 3 : p < 70 ? 2 : p < 85 ? 1 : 0.5;
        return Math.min(cap, +(p + step).toFixed(1));
      });
    }, 1000);
    return () => clearInterval(t);
  }, [loading, autofilling]);

  useEffect(() => {
    if (!startedAt || (!loading && !autofilling)) return;
    const t = setInterval(() => setElapsedSec(Math.max(0, Math.floor((Date.now() - startedAt) / 1000))), 250);
    return () => clearInterval(t);
  }, [startedAt, loading, autofilling]);

  const beginProgress = (label: string, expected = 45) => {
    setStartedAt(Date.now());
    setElapsedSec(0);
    setExpectedSec(expected);
    setProgress(8);
    setProgressLabel(label);
  };
  const validate = (): string | null => {
    if (!apiKey.trim()) return 'API key belum diisi. Buka Settings untuk memasukkan API key.';
    if (!settings.model.trim()) return 'Model belum dipilih. Buka Settings untuk memilih model.';
    if (!form.title.trim()) return 'Judul animasi wajib diisi.';
    if (!form.skillId) return 'Pilih style.';
    return null;
  };

  const autoFillFromTitle = async () => {
    if (!apiKey.trim()) { const m='API key belum diisi. Buka Settings dulu.'; setError(m); notify(m,'error'); return; }
    if (!settings.model.trim()) { const m='Model belum dipilih. Buka Settings dulu.'; setError(m); notify(m,'error'); return; }
    if (!form.title.trim()) { const m='Isi judul animasi dulu.'; setError(m); notify(m,'error'); return; }
    setAutofilling(true);
    setError(null);
    beginProgress('Membuat ide & alur dari judul...', 20);
    try {
      const res = await fetch('/api/autofill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: settings.provider,
          apiKey,
          model: settings.model,
          baseUrl: settings.baseUrl || undefined,
          skillId: form.skillId,
          title: form.title,
          category: form.category,
          targetAudience: form.targetAudience,
          objective: form.objective,
          language: form.language,
          duration: form.duration === 'Custom' ? (String(form.customDuration || '60')) : form.duration,
          mood: form.mood,
        }),
      });
      const data = await readJsonSafe(res);
      if (!res.ok || !data.ok) throw new Error(data?.error || 'Gagal membuat ide otomatis.');
      setForm((f) => ({
        ...f,
        topic: data.topic || f.topic,
        storyDescription: data.storyDescription || f.storyDescription,
        opening: data.opening || f.opening,
        mainContent: data.mainContent || f.mainContent,
        closing: data.closing || f.closing,
        scenes: Array.isArray(data.scenes) && data.scenes.length
          ? data.scenes.map((d: string) => ({ id: uid('scene'), description: d }))
          : f.scenes,
      }));
      setProgressLabel('Selesai.');
      setProgress(100);
      notify('Ide & alur cerita berhasil dibuat dari judul.', 'success');
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Gagal membuat ide otomatis.';
      setError(msg);
      notify(msg, 'error');
    } finally {
      endProgress();
    }
  };


  const endProgress = () => {
    setProgress(100);
    setProgressLabel('Selesai.');
    setTimeout(() => {
      setLoading(false);
      setAutofilling(false);
      setProgress(0);
      setProgressLabel('');
      setStartedAt(null);
      setElapsedSec(0);
    }, 450);
  };

  const generate = async () => {
    const v = validate();
    if (v) { setError(v); notify(v, 'error'); return; }
    setLoading(true);
    setError(null);
    setResult(null);
    beginProgress('Menyiapkan...', (!form.topic.trim() || !form.storyDescription.trim()) ? 55 : 40);
    try {
      let formToSend = form;
      // Auto-generate topic & story from title when left empty
      if (!form.topic.trim() || !form.storyDescription.trim()) {
        setProgressLabel('Membuat ide & alur otomatis dari judul...');
        setProgress((p) => Math.max(p, 15));
        notify('Membuat ide & alur otomatis dari judul...', 'info');
        const af = await fetch('/api/autofill', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            provider: settings.provider,
            apiKey,
            model: settings.model,
            baseUrl: settings.baseUrl || undefined,
            skillId: form.skillId,
            title: form.title,
            category: form.category,
            targetAudience: form.targetAudience,
            objective: form.objective,
            language: form.language,
            duration: form.duration,
            mood: form.mood,
          }),
        });
        const ad = await readJsonSafe(af);
        if (!af.ok || !ad.ok) throw new Error(ad?.error || 'Gagal membuat ide otomatis dari judul.');
        formToSend = {
          ...form,
          topic: form.topic.trim() || ad.topic || form.topic,
          storyDescription: form.storyDescription.trim() || ad.storyDescription || form.storyDescription,
          opening: form.opening.trim() || ad.opening || '',
          mainContent: form.mainContent.trim() || ad.mainContent || '',
          closing: form.closing.trim() || ad.closing || '',
          scenes: (form.scenes.some(s => s.description.trim()) ? form.scenes : (Array.isArray(ad.scenes) && ad.scenes.length ? ad.scenes.map((d: string) => ({ id: uid('scene'), description: String(d) })) : form.scenes)),
        };
        setForm(formToSend);
        setProgress((p) => Math.max(p, 45));
      }

      setProgressLabel('Menghasilkan prompt, JSON, instruksi, dan voice over...'); setExpectedSec((e)=>Math.max(e,40));
      setProgress((p) => Math.max(p, form.topic.trim() && form.storyDescription.trim() ? 20 : 55));
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: settings.provider,
          apiKey,
          model: settings.model,
          baseUrl: settings.baseUrl || undefined,
          skillId: formToSend.skillId,
          form: formToSend,
        }),
      });
      const data = await readJsonSafe(res);
      if (!res.ok) throw new Error(data?.error || 'Gagal menghasilkan prompt.');
      const r: GenerateResult = {
        prompt: data.prompt || '',
        json: data.json ?? null,
        jsonValid: !!data.jsonValid,
        jsonError: data.jsonError || undefined,
        instructions: data.instructions || '',
        voiceover: data.voiceover || '',
        skillId: data.skillId || form.skillId,
        skillName: data.skillName || skill.name,
        title: data.title || form.title,
        createdAt: data.createdAt || new Date().toISOString(),
      };
      setResult(r);
      setTab('voiceover');
      setProgressLabel('Menyimpan riwayat...');
      setProgress((p) => Math.max(p, 92));
      if (isHistoryEnabled()) await addHistoryItem({ ...r, id: uid('hist') });
      notify('Prompt berhasil dihasilkan.', 'success');
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Terjadi kesalahan.';
      setError(msg);
      notify(msg, 'error');
    } finally {
      endProgress();
    }
  };

  const copyText = async (text: string, label: string) => {
    try { await navigator.clipboard.writeText(text); notify(`${label} disalin.`, 'success'); }
    catch { notify('Gagal menyalin ke clipboard.', 'error'); }
  };

  const exportAllMd = () => {
    if (!result) return;
    const md = `# ${result.title}\n\n- Skill: ${result.skillName}\n- Created: ${result.createdAt}\n\n## Animation Prompt\n\n${result.prompt}\n\n## JSON Specification\n\n${result.json ? '```json\n' + result.json + '\n```' : '_Tidak tersedia untuk skill ini._'}\n\n## Claude Code Instructions\n\n${result.instructions}\n`;
    downloadBlob(`${safeFilename(result.title)}.md`, md, 'text/markdown;charset=utf-8');
  };

  return (
    <div className="mx-auto max-w-[1500px] space-y-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-white">Animation Generator</h1>
          <p className="mt-1 text-sm text-muted">Isi judul saja (topik & alur bisa otomatis), lalu hasilkan Voice Over + Claude Code Instructions.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className={`rounded-full px-3 py-1 ${apiKey ? 'bg-[#102a22] text-[#7ee0b8]' : 'bg-[#2a1a1a] text-[#ffb0b0]'}`}>{apiKey ? 'API key siap' : 'API key belum diisi'}</span>
          <span className="rounded-full border border-border bg-[#141c2b] px-3 py-1 text-[#b8c6dc]">{settings.provider}{settings.model ? ` Â· ${settings.model}` : ' Â· model belum dipilih'}</span>
          <Link href="/settings" className="rounded-full border border-border bg-[#141b29] px-3 py-1 text-[#dbe5f5] hover:bg-[#1a2335]">Settings</Link>
        </div>
      </div>

      {!apiKey && (
        <div className="flex items-start gap-3 rounded-xl border border-[#5a3a1a] bg-[#21180f] p-4 text-sm text-[#ffd9a8]">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          <div>
            <div className="font-medium">API key belum diatur.</div>
            <div className="mt-1 text-[#e7cfae]">Generator tetap bisa diisi, tapi untuk menghasilkan prompt Anda perlu memasukkan API key di <Link href="/settings" className="underline">Settings</Link>.</div>
          </div>
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        <div className="space-y-4">
          <section className="rounded-xl border border-border bg-panel p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1a2a44] text-xs text-[#9fc5ff]">1</span><h2 className="font-semibold text-white">Buat Prompt</h2></div>
              <span className="text-xs text-muted">Input simpel, hasil lengkap</span>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Animation Skill" required hint="Menentukan gaya & format output.">
                <select className={inputCls} value={form.skillId} onChange={(e) => onSkillChange(e.target.value)}>
                  {SKILLS.map((sk) => <option key={sk.id} value={sk.id}>{sk.name} ({sk.category === 'quick-spec' ? 'Quick Spec' : 'Explainer'})</option>)}
                </select>
              </Field>
              <Field label="Bahasa Voice Over" required>
                <select className={inputCls} value={form.language} onChange={(e) => { set('language', e.target.value); set('narrativeLanguage', e.target.value); }}>
                  {LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
                </select>
              </Field>

              <div className="md:col-span-2">
                <div className="rounded-lg border border-[#2a3a55] bg-[#101827] p-3 text-xs">
                  <div className="flex items-center gap-2 font-medium text-[#cfe2ff]"><Info size={14} /> {skill.name}</div>
                  <p className="mt-1 text-muted">{skill.description}</p>
                  <div className="mt-1 text-[#8fd4b5]">Output: Claude Code instructions + voice over (lemo-opuscar style).</div>
              {skill.needsImage && <div className="mt-1 text-[#ffcf99]">Style ini butuh image generator saat produksi.</div>}
                </div>
              </div>

              <Field label="Judul Animasi" required>
                <input className={inputCls} value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="Contoh: Cara Kerja AI" />
              </Field>
              <Field label="Tujuan (opsional)">
                <input className={inputCls} value={form.objective} onChange={(e) => set('objective', e.target.value)} placeholder="Contoh: Bikin audiens paham konsep dasar" />
              </Field>

              <div className="md:col-span-2">
                <Field label="Character DNA / Main Karakter (opsional)" hint="Isi DNA karakter biar konsisten (nama, usia, wajah/rambut, pakaian, warna khas, sifat, gaya gerak/suara).">
                  <textarea className={textareaCls + ' min-h-[110px]'} value={form.characterDna} onChange={(e) => set('characterDna', e.target.value)} placeholder="Contoh: Nama Raka, pria 25 th, rambut hitam ikal, hoodie hitam, mata tajam, tenang, percaya diri, gerak tangan ekspresif..." />
                </Field>
              </div>

              <div className="md:col-span-2 flex flex-wrap items-center gap-3">
                <button type="button" onClick={() => void autoFillFromTitle()} disabled={autofilling} className="inline-flex items-center gap-2 rounded-lg border border-[#2a4f86] bg-[#16233a] px-3 py-2 text-sm text-[#cfe2ff] hover:bg-[#1b2c48] disabled:opacity-60">
                  {autofilling ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
                  {autofilling ? 'Membuat ide...' : 'Auto-generate Ide & Alur dari Judul'}
                </button>
                <span className="text-xs text-muted">Cukup isi judul saja. Topik & alur akan dibuat otomatis saat Generate (atau klik tombol ini untuk preview/edit).</span>
              </div>

              <div className="md:col-span-2">
                <Field label="Topik / Ide Utama (otomatis)" hint="Kosongkan saja — akan dibuat otomatis dari judul saat Generate. Bisa juga diisi/edit manual.">
                  <textarea className={textareaCls} value={form.topic} onChange={(e) => set('topic', e.target.value)} placeholder="(Otomatis dari judul) atau tulis manual..." />
                </Field>
              </div>
              <div className="md:col-span-2">
                <Field label="Alur Cerita Singkat (otomatis)" hint="Kosongkan saja — akan dibuat otomatis dari judul saat Generate. Bisa juga diisi/edit manual.">
                  <textarea className={textareaCls + ' min-h-[120px]'} value={form.storyDescription} onChange={(e) => set('storyDescription', e.target.value)} placeholder="(Otomatis dari judul) alur cerita lengkap akan dibuat di sini..." />
                </Field>
              </div>

              <Field label="Mood">
                <select className={inputCls} value={form.mood} onChange={(e) => set('mood', e.target.value)}>{MOODS.map((m) => <option key={m} value={m}>{m}</option>)}</select>
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Durasi (min. 60 detik)">
                  <div className="space-y-2">
                    <select className={inputCls} value={form.duration} onChange={(e) => set('duration', e.target.value)}>{DURATIONS.map((d) => <option key={d} value={d}>{d === 'Custom' ? 'Custom' : d + ' detik'}</option>)}</select>
                    {form.duration === 'Custom' && <input type="number" min={60} step={5} className={inputCls} value={form.customDuration} onChange={(e) => set('customDuration', e.target.value)} placeholder="Contoh: 75 (detik)" />}
                  </div>
                </Field>
                <Field label="Aspect Ratio">
                  <select className={inputCls} value={form.aspectRatio} onChange={(e) => set('aspectRatio', e.target.value)}>{ASPECTS.map((a) => <option key={a} value={a}>{a}</option>)}</select>
                </Field>
              </div>
            </div>

            <div className="mt-4">
              <button type="button" onClick={() => setShowAdvanced((v) => !v)} className="text-sm text-[#8cbcff] hover:underline">
                {showAdvanced ? 'Sembunyikan opsi lanjutan' : '+ Tampilkan opsi lanjutan (opsional)'}
              </button>
              <p className="mt-1 text-xs text-muted">Opsional: detail scene, aset, gaya, motion, dan teknis. Tidak wajib diisi.</p>
            </div>
          </section>

          {showAdvanced && (
            <>
              <section className="rounded-xl border border-border bg-panel p-5">
                <div className="mb-4 flex items-center gap-2"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1a2a44] text-xs text-[#9fc5ff]">2</span><h2 className="font-semibold text-white">Detail Cerita (Opsional)</h2></div>
                <div className="grid gap-4">
                  <div className="grid gap-4 md:grid-cols-3">
                    <Field label="Opening"><textarea className={textareaCls} value={form.opening} onChange={(e) => set('opening', e.target.value)} placeholder="Pembukaan..." /></Field>
                    <Field label="Isi Utama"><textarea className={textareaCls} value={form.mainContent} onChange={(e) => set('mainContent', e.target.value)} placeholder="Isi utama..." /></Field>
                    <Field label="Closing"><textarea className={textareaCls} value={form.closing} onChange={(e) => set('closing', e.target.value)} placeholder="Penutup..." /></Field>
                  </div>
                  <div>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span className="text-sm text-[#d7deea]">Scene Sequence</span>
                      <button type="button" onClick={addScene} className="inline-flex items-center gap-1 rounded-md border border-border bg-[#141b29] px-2 py-1 text-xs text-[#dbe5f5] hover:bg-[#1a2335]"><Plus size={13} /> Tambah Scene</button>
                    </div>
                    <div className="space-y-2">
                      {form.scenes.map((scene, i) => (
                        <div key={scene.id} className="flex gap-2">
                          <div className="flex h-10 w-8 shrink-0 items-center justify-center rounded-md bg-[#121a29] text-xs text-muted">{i + 1}</div>
                          <input className={inputCls} value={scene.description} onChange={(e) => updateScene(scene.id, e.target.value)} placeholder={`Deskripsi scene ${i + 1}...`} />
                          <button type="button" onClick={() => removeScene(scene.id)} className="rounded-md border border-border bg-[#141b29] px-2 text-muted hover:text-[#ffb0b0]" aria-label="Hapus scene" disabled={form.scenes.length === 1}><Trash2 size={15} /></button>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <Field label="Target Audience"><select className={inputCls} value={form.targetAudience} onChange={(e) => set('targetAudience', e.target.value)}><option value="">(Opsional)</option>{AUDIENCES.map((a) => <option key={a} value={a}>{a}</option>)}</select></Field>
                    <Field label="Kategori"><select className={inputCls} value={form.category} onChange={(e) => set('category', e.target.value)}>{CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}</select></Field>
                  </div>
                </div>
              </section>

              <section className="rounded-xl border border-border bg-panel p-5">
                <div className="mb-4 flex items-center gap-2"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1a2a44] text-xs text-[#9fc5ff]">3</span><h2 className="font-semibold text-white">Gaya & Aset (Opsional)</h2></div>
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label="Visual Style"><select className={inputCls} value={form.visualStyle} onChange={(e) => set('visualStyle', e.target.value)}>{[skill.visualStyle, ...VISUAL_STYLES.filter((v) => v !== skill.visualStyle)].map((v) => <option key={v} value={v}>{v}</option>)}</select></Field>
                  <Field label="Narrative Language"><select className={inputCls} value={form.narrativeLanguage} onChange={(e) => set('narrativeLanguage', e.target.value)}>{NARRATIVE_LANGS.map((l) => <option key={l} value={l}>{l}</option>)}</select></Field>
                  <Field label="Karakter Utama"><input className={inputCls} value={form.mainCharacter} onChange={(e) => set('mainCharacter', e.target.value)} placeholder="Opsional" /></Field>
                  <Field label="Latar / Background"><input className={inputCls} value={form.background} onChange={(e) => set('background', e.target.value)} placeholder="Opsional" /></Field>
                  <div className="md:col-span-2">
                    <Field label="Poin Penting / Key Info"><textarea className={textareaCls} value={form.keyInformation} onChange={(e) => set('keyInformation', e.target.value)} placeholder="Fakta/data yang harus muncul (opsional)..." /></Field>
                  </div>
                  <Field label="Teks di Layar"><input className={inputCls} value={form.textOnScreen} onChange={(e) => set('textOnScreen', e.target.value)} placeholder="Opsional" /></Field>
                  <Field label="Warna Brand"><div className="flex gap-2"><input type="color" value={form.brandColor || '#6ea8ff'} onChange={(e) => set('brandColor', e.target.value)} className="h-10 w-12 rounded border border-border bg-[#0f1624] p-1" /><input className={inputCls} value={form.brandColor} onChange={(e) => set('brandColor', e.target.value)} placeholder="#6ea8ff" /></div></Field>
                </div>
              </section>

              <section className="rounded-xl border border-border bg-panel p-5">
                <div className="mb-4 flex items-center gap-2"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1a2a44] text-xs text-[#9fc5ff]">4</span><h2 className="font-semibold text-white">Motion & Teknis (Opsional)</h2></div>
                <div className="space-y-4">
                  <div><div className="mb-2 text-sm text-[#d7deea]">Motion</div><ChipSelect options={MOTION_OPTIONS} value={form.motions} onChange={(v) => set('motions', v)} /></div>
                  <div className="grid gap-4 md:grid-cols-3">
                    <Field label="Speed"><select className={inputCls} value={form.speed} onChange={(e) => set('speed', e.target.value)}>{SPEEDS.map((s) => <option key={s} value={s}>{s}</option>)}</select></Field>
                    <Field label="Tone"><select className={inputCls} value={form.visualTone} onChange={(e) => set('visualTone', e.target.value)}>{TONES.map((s) => <option key={s} value={s}>{s}</option>)}</select></Field>
                    <Field label="FPS"><select className={inputCls} value={form.fps} onChange={(e) => set('fps', e.target.value)}>{FPS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}</select></Field>
                  </div>
                  <Field label="Arah suara / musik (opsional)"><input className={inputCls} value={form.soundDirection} onChange={(e) => set('soundDirection', e.target.value)} placeholder="Contoh: musik lembut, voice over hangat" /></Field>
                </div>
              </section>
            </>
          )}

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <button onClick={generate} disabled={loading || autofilling} className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#2a5ea8] px-5 py-3 text-sm font-medium text-white hover:bg-[#3470c2] disabled:opacity-60 sm:w-auto">
              {loading ? <Loader2 size={16} className="animate-spin" /> : <Wand2 size={16} />}
              {loading ? `Generating... ${Math.round(progress)}%` : 'Generate Animation Prompt'}
            </button>
            <button onClick={() => { setForm(defaultForm(form.skillId)); setResult(null); setError(null); }} className="w-full rounded-lg border border-border bg-[#141b29] px-4 py-3 text-sm text-[#dbe5f5] hover:bg-[#1a2335] sm:w-auto">Reset Form</button>
            {result && <button onClick={generate} disabled={loading || autofilling} className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-border bg-[#141b29] px-4 py-3 text-sm text-[#dbe5f5] hover:bg-[#1a2335] disabled:opacity-60 sm:w-auto"><RefreshCw size={15} /> Regenerate</button>}
          </div>

          {(loading || autofilling) && (
            <div className="rounded-lg border border-[#2a3f66] bg-[#101a2b] px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="text-[#d7e8ff]">{progressLabel || 'Memproses...'}</span>
                <span className="text-xs text-muted">{Math.round(progress)}% • {elapsedSec}s berlalu{Math.max(0, expectedSec - elapsedSec) > 0 ? ` • perkiraan sisa ~${Math.max(0, expectedSec - elapsedSec)}s` : ' • hampir selesai...'}</span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#0b1220]">
                <div className="h-full rounded-full bg-[#4f8fe6] transition-all duration-500" style={{ width: `${Math.min(100, Math.max(5, progress))}%` }} />
              </div>
              <p className="mt-2 text-[11px] text-muted">Estimasi waktu tergantung model/provider & beban API. Model Flash biasanya lebih cepat.</p>
            </div>
          )}

          {error && <div className="rounded-lg border border-[#5a2a2a] bg-[#1d1212] px-4 py-3 text-sm text-[#ffcbcb]"><div className="flex items-start gap-2"><AlertTriangle size={16} className="mt-0.5 shrink-0" /> <span>{error}</span></div></div>}
        </div>

        <div className="space-y-4 xl:sticky xl:top-4 xl:self-start">
          <section className="rounded-xl border border-border bg-panel p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="font-semibold text-white">Hasil Generate</h2>
                <p className="mt-1 text-sm text-muted">Output: Claude Code Instructions + Teks VO (bisa dipisah atau 1 paste gabungan).</p>
              </div>
              {result && <button onClick={exportAllMd} className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-border bg-[#141b29] px-3 py-2 text-xs text-[#dbe5f5] hover:bg-[#1a2335] sm:w-auto"><Download size={14} /> Export .md</button>}
            </div>

            <div className="mt-4 flex flex-col gap-1 rounded-lg border border-border bg-[#0f1624] p-1 sm:flex-row">
              {([
                { id: 'all', label: 'Gabungan (1 Paste)', icon: Sparkles },
                { id: 'instructions', label: 'Claude Code Instructions', icon: Terminal },
                { id: 'voiceover', label: 'Voice Over (ElevenLabs)', icon: FileText },
              ] as const).map((t) => {
                const Icon = t.icon;
                return (
                  <button key={t.id} onClick={() => setTab(t.id)} className={`inline-flex flex-1 items-center justify-center gap-2 rounded-md px-3 py-2.5 text-xs sm:text-sm ${tab === t.id ? 'bg-[#1a2942] text-white' : 'text-[#aab4c5] hover:text-white'}`}>
                    <Icon size={15} /> <span className="sm:hidden">{t.id === 'all' ? 'Gabungan' : t.id === 'voiceover' ? 'Voice Over' : 'Claude Code'}</span><span className="hidden sm:inline">{t.label}</span>
                  </button>
                );
              })}
            </div>

            {!result && !loading && !autofilling && (
              <div className="mt-4 rounded-lg border border-dashed border-border bg-[#101726] p-8 text-center">
                <Sparkles size={28} className="mx-auto text-[#5f7ea8]" />
                <p className="mt-3 text-sm text-muted">Hasil akan muncul di sini setelah Anda klik <span className="text-[#dbe5f5]">Generate Animation Prompt</span>.</p>
                <p className="mt-1 text-xs text-muted">Pastikan API key & model sudah diatur di Settings.</p>
              </div>
            )}

            {(loading || autofilling) && !result && (
              <div className="mt-4 rounded-lg border border-border bg-[#101726] p-8 text-center">
                <Loader2 size={28} className="mx-auto animate-spin text-[#7db3ff]" />
                <p className="mt-3 text-sm text-[#dbe5f5]">Menghasilkan prompt animasi...</p>
                <p className="mt-1 text-xs text-muted">AI sedang membaca brief dan aturan skill yang dipilih.</p>
              </div>
            )}

            {result && !loading && (
              <div className="mt-4">
                {tab === 'all' && (
                  <div>
                    <div className="mb-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div className="text-xs text-muted">Versi siap paste 1 kali: instruksi Claude + teks VO. (VO lokal tetap dipakai; teks VO ini untuk dibaca/sinkronisasi.)</div>
                      <button onClick={() => copyText(`# Claude Code Instructions\n\n${result.instructions}\n\n---\n\n# Voice Over Text (untuk dibaca/sinkronisasi)\n> Catatan: Voice over sudah ada di lokal. Jangan generate/dubbing ulang VO. Gunakan file VO lokal.\n\n${result.voiceover || ''}`, 'Gabungan')} className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-border bg-[#141b29] px-2.5 py-2 text-xs text-[#dbe5f5] hover:bg-[#1a2335] sm:w-auto"><Copy size={13} /> Copy Semua</button>
                    </div>
                    <pre className="max-h-[560px] overflow-auto whitespace-pre-wrap rounded-lg border border-border bg-[#0b111b] p-4 text-sm leading-6 text-[#dce5f2]">{`# Claude Code Instructions\n\n${result.instructions}\n\n---\n\n# Voice Over Text (untuk dibaca/sinkronisasi)\n> Catatan: Voice over sudah ada di lokal. Jangan generate/dubbing ulang VO. Gunakan file VO lokal.\n\n${result.voiceover || '(Voice over tidak tersedia pada hasil ini.)'}`}</pre>
                  </div>
                )}
                {tab === 'instructions' && (
                  <div>
                    <div className="mb-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div className="text-xs text-muted">Instruksi Claude Code detail (karakter, environment, suasana, scene) untuk style {result.skillName}</div>
                      <button onClick={() => copyText(result.instructions, 'Instructions')} className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-border bg-[#141b29] px-2.5 py-2 text-xs text-[#dbe5f5] hover:bg-[#1a2335] sm:w-auto"><Copy size={13} /> Copy</button>
                    </div>
                    <pre className="max-h-[560px] overflow-auto whitespace-pre-wrap rounded-lg border border-border bg-[#0b111b] p-4 text-sm leading-6 text-[#dce5f2]">{result.instructions}</pre>
                  </div>
                )}
                {tab === 'voiceover' && (
                  <div>
                    <div className="mb-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div className="text-xs text-muted">Teks voice over (untuk dibaca AI/sinkronisasi). Target 990-1000 karakter. {result.voiceover ? <span className={result.voiceover.length >= 990 && result.voiceover.length <= 1000 ? 'text-[#8ae7bf]' : 'text-[#ffcf99]'}>({result.voiceover.length}/1000 karakter)</span> : null}</div>
                      <button onClick={() => copyText(result.voiceover, 'Voice over')} className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-border bg-[#141b29] px-2.5 py-2 text-xs text-[#dbe5f5] hover:bg-[#1a2335] sm:w-auto"><Copy size={13} /> Copy</button>
                    </div>
                    <pre className="max-h-[560px] overflow-auto whitespace-pre-wrap rounded-lg border border-border bg-[#0b111b] p-4 text-sm leading-6 text-[#f2ead8]">{result.voiceover || '(Voice over tidak tersedia pada hasil ini.)'}</pre>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
      <p className="text-xs text-muted">MVP note: hasil disesuaikan dengan skill yang dipilih. Voice over dibuat natural untuk ElevenLabs. API key tidak disimpan server.</p>
    </div>
  );
}

export default function GeneratorPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-muted">Memuat generator...</div>}>
      <GeneratorInner />
    </Suspense>
  );
}
