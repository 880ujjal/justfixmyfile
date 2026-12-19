'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  LayoutGrid,
  Clock,
  Star,
  Search,
  Moon,
  Sun,
  Download,
  Megaphone,
  Heart,
  ChevronRight,
  ChevronDown,
  Trash2,
  PiggyBank,
  Menu,
  X,
} from 'lucide-react';
import { SponsorBookingModal } from './SponsorSlots';
import { SupportToast } from './SupportToast';
import { CommandPalette } from './CommandPalette';
import { readSavings, SavingsStats } from '@/lib/savings-store';
import { wipeChainedMemory } from '@/lib/chain-store';
import { clearRecentFiles, getRecentFiles } from '@/lib/recent-store';
import { getStarredIds } from '@/lib/starred-store';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const SIDEBAR_GROUPS = [
  {
    id: 'pdf',
    label: 'PDF Tools',
    count: '9',
    href: '/pdf',
    children: [
      { label: 'Merge PDF', href: '/pdf?tool=merge' },
      { label: 'Compress PDF', href: '/pdf?tool=compress' },
      { label: 'Split / Extract PDF', href: '/pdf?tool=split' },
      { label: 'Invert PDF Colours', href: '/pdf?tool=invert' },
      { label: 'Images to PDF', href: '/pdf?tool=img2pdf' },
      { label: 'PDF to Images', href: '/pdf?tool=pdf2img' },
      { label: 'Rotate PDF', href: '/pdf?tool=rotate' },
      { label: 'Watermark PDF', href: '/pdf?tool=watermark' },
      { label: 'Page Numbers', href: '/pdf?tool=numbers' },
    ],
  },
  {
    id: 'exams',
    label: 'Indian Govt Exams',
    count: '35+',
    href: '/exams',
    children: [
      { label: 'All Exams Hub', href: '/exams' },
      { label: 'NTA (22 Exams)', href: '/exams?cat=NTA' },
      { label: 'UPSC & SSC', href: '/exams?cat=UPSC' },
      { label: 'Banking & Insurance', href: '/exams?cat=Banking' },
      { label: 'Defence & Police', href: '/exams?cat=Defence' },
      { label: 'GATE, CAT & State PSCs', href: '/exams?cat=GATE' },
      { label: 'A4 8-Copy Print Sheet', href: '/exams?tool=a4' },
    ],
  },
  {
    id: 'media',
    label: 'Media Converter',
    count: '3',
    href: '/media',
    children: [
      { label: 'Image Converter & Resizer', href: '/media?tab=image' },
      { label: 'Video Frame & Clip', href: '/media?tab=video' },
      { label: 'Audio to WAV & Trim', href: '/media?tab=audio' },
    ],
  },
];

function getPageTitle(pathname: string): string {
  if (pathname.startsWith('/pdf')) return 'PDF Tools';
  if (pathname.startsWith('/exams')) return 'Indian Govt Exams';
  if (pathname.startsWith('/media')) return 'Media Converter';
  if (pathname.startsWith('/recent')) return 'Recent files';
  if (pathname.startsWith('/starred')) return 'Starred';
  return 'Dashboard';
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [dark, setDark] = useState(false);
  const [sponsorOpen, setSponsorOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({ pdf: true });
  const [savings, setSavings] = useState<SavingsStats>({ filesFixed: 0, rupeesSaved: 0, minutesSaved: 0 });
  const [recentCount, setRecentCount] = useState(0);
  const [starredCount, setStarredCount] = useState(0);
  const [wipedToast, setWipedToast] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installNotice, setInstallNotice] = useState<string | null>(null);

  useEffect(() => {
    setSavings(readSavings());
    setRecentCount(getRecentFiles().length);
    setStarredCount(getStarredIds().length);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    const onSavings = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail) setSavings(detail);
    };
    const onRecent = (e: Event) => {
      const count = (e as CustomEvent).detail;
      setRecentCount(typeof count === 'number' ? count : getRecentFiles().length);
    };
    const onStarred = (e: Event) => {
      const ids = (e as CustomEvent).detail;
      setStarredCount(Array.isArray(ids) ? ids.length : getStarredIds().length);
    };
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    const onOpenSearch = () => setSearchOpen(true);

    window.addEventListener('jfmf:savings-updated', onSavings);
    window.addEventListener('jfmf:recent-updated', onRecent);
    window.addEventListener('jfmf:starred-updated', onStarred);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('jfmf:open-search', onOpenSearch);

    return () => {
      window.removeEventListener('jfmf:savings-updated', onSavings);
      window.removeEventListener('jfmf:recent-updated', onRecent);
      window.removeEventListener('jfmf:starred-updated', onStarred);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('jfmf:open-search', onOpenSearch);
    };
  }, []);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('dark', next);
  };

  const handleHeaderWipe = () => {
    wipeChainedMemory();
    clearRecentFiles();
    setWipedToast(true);
    setTimeout(() => setWipedToast(false), 2400);
  };

  const handleInstallApp = async () => {
    if (installPrompt) {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setInstallPrompt(null);
        setInstallNotice('Installed!');
        setTimeout(() => setInstallNotice(null), 2500);
      }
      return;
    }
    setInstallNotice('Use browser menu → Install App / Add to Home Screen');
    setTimeout(() => setInstallNotice(null), 4000);
  };

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const SidebarContent = (
    <div className="flex flex-col h-full">
      {/* Clickable Brand Logo -> Always Home */}
      <div className="h-14 px-4 flex items-center justify-between border-b border-lavender-border dark:border-slate-800 shrink-0">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-lg hover:opacity-85 transition-opacity"
          title="Go to Dashboard"
        >
          <img src="/logo.png" alt="JustFixMyFile" className="w-7 h-7 rounded-lg" />
          <span className="font-extrabold text-base tracking-tight text-lavender-ink dark:text-white">
            JustFixMyFile
          </span>
        </Link>
        <button
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-lavender-muted hover:bg-lavender-tint"
          aria-label="Close menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Real Ctrl+K Search Trigger */}
      <div className="p-3 shrink-0">
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-lavender-border dark:border-slate-700 text-xs text-lavender-muted hover:border-lavender-accent transition-colors"
        >
          <span className="flex items-center gap-2">
            <Search className="w-3.5 h-3.5" /> Search Tools
          </span>
          <kbd className="px-1.5 py-0.5 text-[10px] bg-lavender-sidebar dark:bg-slate-900 border border-lavender-border dark:border-slate-700 rounded">
            Ctrl K
          </kbd>
        </button>
      </div>

      {/* Main Nav */}
      <nav className="flex-1 overflow-y-auto px-3 space-y-1 pb-4">
        <Link
          href="/"
          className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
            pathname === '/'
              ? 'bg-lavender-tint text-lavender-accent font-semibold'
              : 'text-lavender-ink dark:text-slate-200 hover:bg-lavender-tint/50'
          }`}
        >
          <LayoutGrid className="w-4 h-4" /> Dashboard
        </Link>

        <Link
          href="/recent"
          className={`flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
            pathname.startsWith('/recent')
              ? 'bg-lavender-tint text-lavender-accent font-semibold'
              : 'text-lavender-ink dark:text-slate-200 hover:bg-lavender-tint/50'
          }`}
        >
          <span className="flex items-center gap-2.5">
            <Clock className="w-4 h-4" /> Recent files
          </span>
          {recentCount > 0 && (
            <span className="text-[11px] px-1.5 py-0.5 rounded-full bg-lavender-tint text-lavender-accent font-semibold">
              {recentCount}
            </span>
          )}
        </Link>

        <Link
          href="/starred"
          className={`flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
            pathname.startsWith('/starred')
              ? 'bg-lavender-tint text-lavender-accent font-semibold'
              : 'text-lavender-ink dark:text-slate-200 hover:bg-lavender-tint/50'
          }`}
        >
          <span className="flex items-center gap-2.5">
            <Star className="w-4 h-4" /> Starred
          </span>
          {starredCount > 0 && (
            <span className="text-[11px] px-1.5 py-0.5 rounded-full bg-lavender-tint text-lavender-accent font-semibold">
              {starredCount}
            </span>
          )}
        </Link>

        {/* Tools Section (ihatepdf.cv style) */}
        <div className="pt-4 pb-1 px-2 text-[11px] font-semibold text-lavender-muted uppercase tracking-wider">
          Tools
        </div>

        {SIDEBAR_GROUPS.map((group) => {
          const expanded = !!openGroups[group.id];
          return (
            <div key={group.id} className="space-y-0.5">
              <div className="flex items-center justify-between rounded-xl hover:bg-lavender-tint/60 transition-colors">
                <Link
                  href={group.href}
                  className="flex-1 px-3 py-2 text-xs font-semibold text-lavender-ink dark:text-slate-200"
                >
                  {group.label}
                </Link>
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  className="flex items-center gap-1 px-2.5 py-2 text-[11px] text-lavender-muted hover:text-lavender-accent"
                  aria-label={`Toggle ${group.label}`}
                >
                  <span className="px-1.5 py-0.5 rounded-full bg-lavender-tint text-lavender-accent font-semibold">
                    {group.count}
                  </span>
                  {expanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                </button>
              </div>

              {expanded && (
                <div className="pl-3 ml-3 border-l border-lavender-border dark:border-slate-800 space-y-0.5 py-1">
                  {group.children.map((child) => (
                    <Link
                      key={child.href}
                      href={child.href}
                      className="block px-2.5 py-1.5 rounded-lg text-xs text-lavender-muted dark:text-slate-400 hover:text-lavender-accent hover:bg-lavender-tint/50 transition-colors"
                    >
                      {child.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Footer Actions */}
      <div className="p-3 border-t border-lavender-border dark:border-slate-800 space-y-1 text-xs shrink-0">
        <button
          type="button"
          onClick={handleInstallApp}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-lavender-muted hover:bg-lavender-tint/60 text-left transition-colors"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span className="truncate">{installNotice || 'Install app'}</span>
        </button>
        <button
          type="button"
          onClick={() => setSponsorOpen(true)}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-lavender-muted hover:bg-lavender-tint/60 text-left transition-colors"
        >
          <Megaphone className="w-4 h-4 shrink-0" /> Sponsor a slot
        </button>
        <a
          href={process.env.NEXT_PUBLIC_BMC_URL || 'https://buymeacoffee.com'}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-rose-600 font-semibold hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
        >
          <Heart className="w-4 h-4 shrink-0" /> Donate
        </a>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-lavender-canvas dark:bg-slate-950 text-lavender-ink dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-lavender-sidebar dark:bg-slate-900 border-r border-lavender-border dark:border-slate-800 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden bg-lavender-ink/40 backdrop-blur-xs"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="w-72 max-w-[85vw] h-full bg-lavender-sidebar dark:bg-slate-900 border-r border-lavender-border dark:border-slate-800 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 px-4 lg:px-6 border-b border-lavender-border dark:border-slate-800 bg-lavender-canvas/85 dark:bg-slate-950/85 backdrop-blur sticky top-0 z-20 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 rounded-lg text-lavender-ink dark:text-slate-200 hover:bg-lavender-tint"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <Link href="/" className="lg:hidden flex items-center gap-2">
              <img src="/logo.png" alt="JustFixMyFile" className="w-6 h-6 rounded-md" />
            </Link>
            <span className="text-sm font-semibold truncate">{getPageTitle(pathname)}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {savings.filesFixed > 0 && (
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-lavender-tint text-lavender-accent text-xs font-bold">
                <PiggyBank className="w-3.5 h-3.5" />
                Saved ~₹{savings.rupeesSaved}
              </span>
            )}
            <button
              type="button"
              onClick={handleHeaderWipe}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-lavender-border dark:border-slate-700 hover:border-rose-300 text-xs font-semibold text-lavender-muted hover:text-rose-600 transition-colors"
              title="Wipe all session files from browser RAM"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{wipedToast ? 'RAM Wiped ✓' : 'Panic Wipe'}</span>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-xl hover:bg-lavender-tint dark:hover:bg-slate-800 text-lavender-muted"
              aria-label="Toggle dark mode"
            >
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 p-5 lg:p-8 max-w-6xl w-full mx-auto">{children}</main>
      </div>

      <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
      <SponsorBookingModal open={sponsorOpen} defaultSlot="hero" onClose={() => setSponsorOpen(false)} />
      <SupportToast />
    </div>
  );
}
