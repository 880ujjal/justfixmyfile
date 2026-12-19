'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, X, ArrowRight, FileText, GraduationCap, Image as ImageIcon } from 'lucide-react';
import { TOOLS_CATALOG } from '@/data/tools-catalog';
import { EXAMS_REGISTRY } from '@/data/exams-registry';

interface SearchEntry {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  group: 'PDF Tools' | 'Media Converter' | 'Indian Govt Exams';
}

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const allEntries = useMemo<SearchEntry[]>(() => {
    const tools: SearchEntry[] = TOOLS_CATALOG.map((t) => ({
      id: `tool:${t.id}`,
      title: t.label,
      subtitle: t.badge,
      href: t.href,
      group: t.category,
    }));
    const exams: SearchEntry[] = EXAMS_REGISTRY.map((e) => ({
      id: `exam:${e.id}`,
      title: e.name,
      subtitle: `${e.category} · ${e.docs.length} document presets`,
      href: `/exams?exam=${encodeURIComponent(e.id)}`,
      group: 'Indian Govt Exams',
    }));
    return [...tools, ...exams];
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allEntries.slice(0, 14);
    return allEntries
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.group.toLowerCase().includes(q)
      )
      .slice(0, 16);
  }, [allEntries, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((i) => Math.min(results.length - 1, i + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) => Math.max(0, i - 1));
      } else if (e.key === 'Enter' && results[activeIdx]) {
        e.preventDefault();
        router.push(results[activeIdx].href);
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, results, activeIdx, router, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-lavender-ink/40 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl bg-white dark:bg-slate-900 border border-lavender-border dark:border-slate-700 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-lavender-border dark:border-slate-800">
          <Search className="w-4 h-4 text-lavender-accent shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(0);
            }}
            placeholder="Search PDF tools, Media converter, or any Indian exam (NEET, UPSC, SSC)…"
            className="flex-1 bg-transparent text-sm text-lavender-ink dark:text-white placeholder:text-lavender-muted outline-none"
          />
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-lavender-muted hover:bg-lavender-tint dark:hover:bg-slate-800"
            aria-label="Close search"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2">
          {results.length === 0 ? (
            <div className="py-10 text-center text-sm text-lavender-muted">
              No tool or exam matched &ldquo;{query}&rdquo;.
            </div>
          ) : (
            results.map((item, idx) => {
              const active = idx === activeIdx;
              const Icon =
                item.group === 'PDF Tools'
                  ? FileText
                  : item.group === 'Media Converter'
                  ? ImageIcon
                  : GraduationCap;
              return (
                <button
                  key={item.id}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => {
                    router.push(item.href);
                    onClose();
                  }}
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition-colors ${
                    active
                      ? 'bg-lavender-tint dark:bg-slate-800 text-lavender-accent'
                      : 'text-lavender-ink dark:text-slate-100 hover:bg-lavender-sidebar dark:hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-lavender-sidebar dark:bg-slate-800 border border-lavender-border/70 dark:border-slate-700 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4 text-lavender-accent" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">{item.title}</div>
                      <div className="text-[11px] text-lavender-muted dark:text-slate-400 truncate">
                        {item.subtitle}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="hidden sm:inline text-[10px] font-semibold px-2 py-0.5 rounded-full bg-lavender-sidebar dark:bg-slate-800 text-lavender-muted">
                      {item.group}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 opacity-60" />
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="px-4 py-2 border-t border-lavender-border dark:border-slate-800 bg-lavender-sidebar/60 dark:bg-slate-950/60 flex items-center justify-between text-[11px] text-lavender-muted">
          <span>Use ↑ ↓ to navigate · Enter to open</span>
          <span>ESC to close</span>
        </div>
      </div>
    </div>
  );
}
