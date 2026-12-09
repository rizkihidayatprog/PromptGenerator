'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { 
  LayoutDashboard, Wand2, Library, History, Settings, Menu, X, Sparkles, KeyRound 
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

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { settings, apiKey, toasts } = useApp();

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
                <span className="truncate text-[#d7deea]">{settings.provider}{settings.model ? ` · ${settings.model}` : ''}</span>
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
