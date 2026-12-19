'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  LayoutGrid,
  Search,
  Moon,
  Sun,
  Download,
  Megaphone,
  Heart,
  ChevronRight,
  Trash2,
  PiggyBank,
} from 'lucide-react';
import { SponsorBookingModal } from './SponsorSlots';
import { SupportToast } from './SupportToast';
import { readSavings, SavingsStats } from '@/lib/savings-store';
import { wipeChainedMemory } from '@/lib/chain-store';

const SIDEBAR_GROUPS = [
  { label: 'Govt Exams India', count: '35+', href: '/exams' },
  { label: 'NTA (22 Exams)', count: '22', href: '/exams' },
  { label: 'UPSC & SSC', count: '10', href: '/exams' },
  { label: 'Defence & Police', count: '12', href: '/exams' },
  { label: 'Edit & Invert PDF', count: '16', href: '/pdf/invert' },
  { label: 'Media Converter', count: '63', href: '/media' },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [dark, setDark] = useState(false);
  const [sponsorOpen, setSponsorOpen] = useState(false);
  const [savings, setSavings] = useState<SavingsStats>({ filesFixed: 0, rupeesSaved: 0, minutesSaved: 0 });
  const [wipedToast, setWipedToast] = useState(false);

  useEffect(() => {
    setSavings(readSavings());
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
    const onSavings = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail) setSavings(detail);
    };
    window.addEventListener('jfmf:savings-updated', onSavings);
    return () => window.removeEventListener('jfmf:savings-updated', onSavings);
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('dark', next);
  };

  const handleHeaderWipe = () => {
    wipeChainedMemory();
    setWipedToast(true);
    setTimeout(() => setWipedToast(false), 2400);
  };

  return (
    <div className="min-h-screen flex bg-lavender-canvas dark:bg-slate-950 text-lavender-ink dark:text-slate-100">
      {/* Left Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-lavender-sidebar dark:bg-slate-900 border-r border-lavender-border dark:border-slate-800 sticky top-0 h-screen">
        <div className="h-14 px-4 flex items-center gap-2.5 border-b border-lavender-border dark:border-slate-800">
          <img src="/logo.png" alt="JustFixMyFile" className="w-7 h-7 rounded-lg" />
          <span className="font-extrabold text-base tracking-tight">JustFixMyFile</span>
        </div>

        <div className="p-3">
          <Link
            href="/exams"
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-lavender-border dark:border-slate-700 text-xs text-lavender-muted"
          >
            <span className="flex items-center gap-2"><Search className="w-3.5 h-3.5" /> Search Tools</span>
            <kbd className="px-1.5 py-0.5 text-[10px] bg-lavender-sidebar border border-lavender-border rounded">Ctrl K</kbd>
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 space-y-1">
          <Link
            href="/"
            className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium ${
              pathname === '/' ? 'bg-lavender-tint text-lavender-accent font-semibold' : 'text-lavender-muted hover:bg-lavender-tint/50'
            }`}
          >
            <LayoutGrid className="w-4 h-4" /> Dashboard
          </Link>

          <div className="pt-4 pb-1 px-2 text-[11px] font-semibold text-lavender-muted uppercase tracking-wider">Fixers</div>
          {SIDEBAR_GROUPS.map((g) => (
            <Link
              key={g.label}
              href={g.href}
              className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-lavender-ink dark:text-slate-200 hover:bg-lavender-tint/60 transition-colors"
            >
              <span>{g.label}</span>
              <span className="flex items-center gap-1 text-[11px] text-lavender-muted">
                <span className="px-1.5 py-0.5 rounded-full bg-lavender-tint text-lavender-accent font-semibold">{g.count}</span>
                <ChevronRight className="w-3 h-3" />
              </span>
            </Link>
          ))}
        </nav>

        <div className="p-3 border-t border-lavender-border dark:border-slate-800 space-y-1 text-xs">
          <button
            onClick={() => window.dispatchEvent(new CustomEvent('jfmf:download-complete', { detail: { filename: 'JustFixMyFile PWA', ext: 'PWA', sizeBytes: 0, kind: 'general', preflight: ['Offline Ready ✓', '0 Bytes Uploaded ✓'] } }))}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-lavender-muted hover:bg-lavender-tint/60"
          >
            <Download className="w-4 h-4" /> Install app (works offline)
          </button>
          <button
            onClick={() => setSponsorOpen(true)}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-lavender-muted hover:bg-lavender-tint/60"
          >
            <Megaphone className="w-4 h-4" /> Sponsor a slot
          </button>
          <a
            href={process.env.NEXT_PUBLIC_BMC_URL || 'https://buymeacoffee.com'}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-rose-600 font-semibold hover:bg-rose-50"
          >
            <Heart className="w-4 h-4" /> Donate (saved your sanity?)
          </a>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 px-5 border-b border-lavender-border dark:border-slate-800 bg-lavender-canvas/80 dark:bg-slate-950/80 backdrop-blur sticky top-0 z-20 flex items-center justify-between gap-3">
          <span className="text-sm font-semibold truncate">
            Dashboard <span className="text-xs font-normal text-lavender-muted ml-1.5 hidden md:inline">· 0 bytes uploaded, 0 dignity lost</span>
          </span>
          <div className="flex items-center gap-2 shrink-0">
            {savings.filesFixed > 0 && (
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-lavender-tint text-lavender-accent text-xs font-bold">
                <PiggyBank className="w-3.5 h-3.5" />
                Saved ~₹{savings.rupeesSaved} vs cyber café
              </span>
            )}
            <button
              onClick={() => window.dispatchEvent(new CustomEvent('jfmf:replay-intro'))}
              className="hidden md:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-lavender-border hover:border-lavender-accent text-xs font-semibold text-lavender-muted hover:text-lavender-accent transition-colors"
              title="Replay the welcome envelope animation"
            >
              Replay intro
            </button>
            <button
              onClick={handleHeaderWipe}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-lavender-border hover:border-rose-300 text-xs font-semibold text-lavender-muted hover:text-rose-600 transition-colors"
              title="Wipe all files from browser RAM (great for shared PCs)"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{wipedToast ? 'RAM Wiped ✓' : 'Panic Wipe'}</span>
            </button>
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl hover:bg-lavender-tint dark:hover:bg-slate-800 text-lavender-muted"
              aria-label="Toggle dark mode"
              title="Protect your 2 AM retinas"
            >
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 p-5 lg:p-8 max-w-6xl w-full mx-auto">{children}</main>
      </div>

      <SponsorBookingModal open={sponsorOpen} defaultSlot="hero" onClose={() => setSponsorOpen(false)} />
      <SupportToast />
    </div>
  );
}
