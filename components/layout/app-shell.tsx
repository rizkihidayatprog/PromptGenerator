'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { 
  LayoutDashboard, Wand2, Library, History, Settings, Menu, X, Sparkles, KeyRound, Lock 
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useApp } from '@/components/providers';

const nav = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/generator', label: 'Animation Generator', icon: Wand2 },
  { href: '/skills', label: 'Skill Library', icon: Library },
  { href: '/history', label: 'Prompt History', icon: History },
  { href: '/settings', label: 'Settings', icon: Settings },
];

const ACCESS_CODE = '110011';
const MAX_ATTEMPTS = 5;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { settings, apiKey, toasts } = useApp();

  const [mounted, setMounted] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [pin, setPin] = useState('');
  const [attemptsLeft, setAttemptsLeft] = useState(MAX_ATTEMPTS);
  const [gateError, setGateError] = useState('');

  useEffect(() => {
    const ok = sessionStorage.getItem('apg_unlocked') === 'true';
    const stored = localStorage.getItem('apg_pin_attempts_left');
    const left = stored === null ? MAX_ATTEMPTS : Number(stored);
    setAttemptsLeft(Number.isFinite(left) && left >= 0 && left <= MAX_ATTEMPTS ? left : MAX_ATTEMPTS);
    setUnlocked(ok);
    setMounted(true);
  }, []);

  const submitPin = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (attemptsLeft <= 0) return;
    if (pin.trim() === ACCESS_CODE) {
      sessionStorage.setItem('apg_unlocked', 'true');
      localStorage.setItem('apg_pin_attempts_left', String(MAX_ATTEMPTS));
      setAttemptsLeft(MAX_ATTEMPTS);
      setGateError('');
      setUnlocked(true);
      setPin('');
      return;
    }
    const next = Math.max(0, attemptsLeft - 1);
    setAttemptsLeft(next);
    localStorage.setItem('apg_pin_attempts_left', String(next));
    setGateError(next > 0 ? `Kode sandi salah. Sisa percobaan: ${next} kali.` : 'Akses dikunci. Percobaan sudah habis (5 kali).');
    setPin('');
  };

  const NavLinks = ({ onClick }: { onClick?: () => void }) => (
    <nav className="flex flex-col gap-1 p-3">
      {nav.map((item) => {
        const active = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onClick}
            className={cn(
              'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors',
              active ? 'bg-[#1a2740] text-white border border-[#2a3f66]' : 'text-[#aab4c5] hover:bg-[#151c2b] hover:text-white'
            )}
          >
            <Icon size={18} className={active ? 'text-[#7db3ff]' : ''} />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  if (!mounted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <div className="text-sm text-muted">Memuat...</div>
      </div>
    );
  }

  if (!unlocked) {
    const lockedOut = attemptsLeft <= 0;
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4 text-foreground">
        <div className="w-full max-w-md rounded-2xl border border-border bg-panel p-6 shadow-xl">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#16233a] text-[#7db3ff]">
            <Lock size={22} />
          </div>
          <h1 className="text-center text-xl font-semibold text-white">Akses Dilindungi</h1>
          <p className="mt-2 text-center text-sm text-muted">
            Masukkan kode sandi 6 angka untuk membuka Animation Prompt Generator.
          </p>

          <form onSubmit={submitPin} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-sm text-[#d7deea]">Kode Sandi (6 angka)</label>
              <input
                type="password"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                placeholder="Masukkan 6 digit kode"
                disabled={lockedOut}
                className="w-full rounded-lg border border-border bg-[#0f1624] px-3 py-3 text-center text-lg tracking-[0.35em] text-white outline-none placeholder:tracking-normal placeholder:text-[#6f7a8d] focus:border-[#4f7fce] disabled:opacity-50"
                autoFocus
              />
            </div>

            {gateError && (
              <div className={cn('rounded-lg border px-3 py-2 text-sm', lockedOut ? 'border-[#5a2a2a] bg-[#1d1212] text-[#ffcbcb]' : 'border-[#5a4a2a] bg-[#1d1912] text-[#ffdca8]')}>
                {gateError}
              </div>
            )}

            <button
              type="submit"
              disabled={lockedOut || pin.length !== 6}
              className="w-full rounded-lg bg-[#2a5ea8] px-4 py-3 text-sm font-medium text-white hover:bg-[#3470c2] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {lockedOut ? 'Akses Dikunci' : 'Buka Akses'}
            </button>
          </form>

          <div className="mt-4 flex items-center justify-between text-xs text-muted">
            <span>Percobaan tersisa: <span className={cn('font-medium', attemptsLeft <= 2 ? 'text-[#ffb0b0]' : 'text-[#d7deea]')}>{attemptsLeft}</span> / {MAX_ATTEMPTS}</span>
            <span className="flex items-center gap-1"><KeyRound size={12} /> 6 digit</span>
          </div>

          {lockedOut && (
            <p className="mt-4 text-center text-xs text-muted">
              Hubungi pemilik untuk mendapatkan akses.
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Mobile top bar */}
      <div className="sticky top-0 z-40 flex items-center justify-between border-b border-border bg-[#0d1320]/95 px-4 py-3 backdrop-blur md:hidden">
        <div className="flex items-center gap-2">
          <button onClick={() => setOpen(true)} className="rounded-md p-2 hover:bg-[#1a2233]" aria-label="Open menu">
            <Menu size={20} />
          </button>
          <div className="flex items-center gap-2 font-semibold">
            <Sparkles size={18} className="text-[#7db3ff]" />
            <span className="text-sm">Animation Prompt Generator</span>
          </div>
        </div>
        <div className={cn('flex items-center gap-1 rounded-full px-2.5 py-1 text-xs', apiKey ? 'bg-[#102a22] text-[#7ee0b8]' : 'bg-[#2a1a1a] text-[#ffb0b0]')}>
          <KeyRound size={12} />
          {apiKey ? 'Key set' : 'No key'}
        </div>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <div className="absolute left-0 top-0 h-full w-[280px] border-r border-border bg-[#0f1522]">
            <div className="flex items-center justify-between border-b border-border px-4 py-4">
              <div className="flex items-center gap-2 font-semibold">
                <Sparkles size={18} className="text-[#7db3ff]" />
                <span>APG</span>
              </div>
              <button onClick={() => setOpen(false)} className="rounded-md p-2 hover:bg-[#1a2233]" aria-label="Close menu"><X size={18} /></button>
            </div>
            <NavLinks onClick={() => setOpen(false)} />
          </div>
        </div>
      )}

      <div className="flex min-h-screen">
        {/* Sidebar */}
        <aside className="hidden w-[260px] shrink-0 border-r border-border bg-[#0f1522] md:flex md:flex-col">
          <div className="border-b border-border px-5 py-5">
            <Link href="/" className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#16233a] text-[#7db3ff]">
                <Sparkles size={18} />
              </div>
              <div>
                <div className="text-sm font-semibold leading-tight">Animation Prompt</div>
                <div className="text-xs text-muted">Generator</div>
              </div>
            </Link>
          </div>
          <NavLinks />
          <div className="mt-auto border-t border-border p-4">
            <div className="rounded-lg bg-[#121a29] p-3 text-xs">
              <div className="mb-1 text-muted">AI Status</div>
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-[#d7deea]">{settings.provider}{settings.model ? ` / ${settings.model}` : ''}</span>
                <span className={cn('rounded-full px-2 py-0.5', apiKey ? 'bg-[#102a22] text-[#7ee0b8]' : 'bg-[#2a1a1a] text-[#ffb0b0]')}>
                  {apiKey ? 'Ready' : 'No key'}
                </span>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-muted">No database. No login. API key milik Anda.</p>
            </div>
          </div>
        </aside>

        {/* Main */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="hidden items-center justify-between border-b border-border bg-[#0d1320]/70 px-6 py-4 backdrop-blur md:flex">
            <div>
              <div className="text-xs text-muted">Workspace</div>
              <div className="text-sm font-medium text-[#dce5f5]">Animation Prompt Generator</div>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-xs text-muted">{settings.model || 'Model belum dipilih'}</div>
              <div className={cn('flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs border', apiKey ? 'border-[#1f5a45] bg-[#102a22] text-[#7ee0b8]' : 'border-[#5a2a2a] bg-[#1f1212] text-[#ffb0b0]')}>
                <span className={cn('h-1.5 w-1.5 rounded-full', apiKey ? 'bg-[#4cd4a2]' : 'bg-[#ff6b6b]')} />
                {apiKey ? 'API Key siap (sesi ini)' : 'API Key belum diisi'}
              </div>
              <Link href="/settings" className="rounded-lg border border-border bg-[#141b29] px-3 py-1.5 text-xs hover:bg-[#1a2335]">Settings</Link>
            </div>
          </header>
          <main className="flex-1 p-4 md:p-6">{children}</main>
        </div>
      </div>

      {/* Toasts */}
      <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-[320px] flex-col gap-2">
        {toasts.map((t) => (
          <div key={t.id} className={cn('pointer-events-auto rounded-lg border px-4 py-3 text-sm shadow-lg',
            t.type === 'error' ? 'border-[#5a2a2a] bg-[#1d1212] text-[#ffcbcb]' :
            t.type === 'success' ? 'border-[#1f5a45] bg-[#10231d] text-[#c8f2df]' :
            'border-border bg-[#151c2a] text-[#e4e9f2]')}>
            {t.message}
          </div>
        ))}
      </div>
    </div>
  );
}
