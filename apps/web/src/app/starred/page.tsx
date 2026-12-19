'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Star } from 'lucide-react';
import { TOOLS_CATALOG } from '@/data/tools-catalog';
import { CuteDockGrid } from '@/components/CuteDockGrid';
import { getStarredIds } from '@/lib/starred-store';

export default function StarredPage() {
  const [starredIds, setStarredIds] = useState<string[]>([]);

  useEffect(() => {
    setStarredIds(getStarredIds());
    const onUpdate = (e: Event) => {
      const ids = (e as CustomEvent).detail;
      if (Array.isArray(ids)) setStarredIds(ids);
    };
    window.addEventListener('jfmf:starred-updated', onUpdate);
    return () => window.removeEventListener('jfmf:starred-updated', onUpdate);
  }, []);

  const starredTools = TOOLS_CATALOG.filter((t) => starredIds.includes(t.id));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-lavender-ink dark:text-white">Starred</h1>
        <p className="text-sm text-lavender-muted dark:text-slate-400">
          Pin your most-used PDF, Exam, and Media tools for 1-click access — saved locally in your browser.
        </p>
      </div>

      {starredTools.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-lavender-border dark:border-slate-800 p-10 text-center space-y-3">
          <Star className="w-8 h-8 text-amber-400 mx-auto" />
          <div className="font-bold text-sm text-lavender-ink dark:text-white">No starred tools yet</div>
          <p className="text-xs text-lavender-muted max-w-md mx-auto">
            Hover over any tool card on the Dashboard and click the star icon in the top-right corner to bookmark it here.
          </p>
          <Link
            href="/"
            className="inline-block px-4 py-2 rounded-xl bg-lavender-accent text-white text-xs font-semibold"
          >
            Browse Dashboard Tools
          </Link>
        </div>
      ) : (
        <CuteDockGrid title="Your Starred Tools" items={starredTools} />
      )}
    </div>
  );
}
