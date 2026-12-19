'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ChevronRight, Star } from 'lucide-react';
import { CuteDockIcon, CuteIconName } from './CuteDockIcons';
import { getStarredIds, toggleStarredId } from '@/lib/starred-store';

export interface CuteDockItem {
  id: string;
  label: string;
  href: string;
  icon: CuteIconName;
  badge?: string;
}

export function CuteDockCard({
  item,
  starred,
  onToggleStar,
}: {
  item: CuteDockItem;
  starred?: boolean;
  onToggleStar?: (id: string) => void;
}) {
  return (
    <div className="group relative">
      <Link
        href={item.href}
        className="flex items-center justify-between gap-3 p-3 pr-4 rounded-2xl bg-white dark:bg-slate-900 border border-lavender-border/90 dark:border-slate-800 shadow-[0_2px_10px_rgba(109,40,217,0.04)] hover:bg-[#FCF9FF] dark:hover:bg-slate-800/90 hover:shadow-[0_10px_24px_rgba(109,40,217,0.12)] hover:border-lavender-accent/55 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-150"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-[#F5F2FC] dark:bg-slate-800/90 group-hover:bg-lavender-tint flex items-center justify-center shrink-0 transition-colors duration-150">
            <CuteDockIcon name={item.icon} className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="font-semibold text-[14px] text-lavender-ink dark:text-slate-100 group-hover:text-lavender-accent transition-colors truncate">
              {item.label}
            </div>
            {item.badge && (
              <div className="text-[11px] text-lavender-muted dark:text-slate-400 truncate mt-0.5">
                {item.badge}
              </div>
            )}
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-lavender-accent group-hover:translate-x-0.5 transition-all shrink-0" />
      </Link>

      {onToggleStar && (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onToggleStar(item.id);
          }}
          title={starred ? 'Remove from Starred' : 'Add to Starred'}
          aria-label={starred ? 'Remove from Starred' : 'Add to Starred'}
          className={`absolute top-2 right-2 p-1 rounded-lg transition-opacity ${
            starred
              ? 'opacity-100 text-amber-500'
              : 'opacity-0 group-hover:opacity-100 text-slate-300 hover:text-amber-500'
          }`}
        >
          <Star className={`w-3.5 h-3.5 ${starred ? 'fill-amber-400' : ''}`} />
        </button>
      )}
    </div>
  );
}

export function CuteDockGrid({
  title,
  items,
  allowStar = true,
}: {
  title?: string;
  items: CuteDockItem[];
  allowStar?: boolean;
}) {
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

  const handleToggle = (id: string) => {
    setStarredIds(toggleStarredId(id));
  };

  return (
    <section className="space-y-3">
      {title && (
        <h2 className="text-xs font-bold uppercase tracking-wider text-lavender-muted">
          {title}
        </h2>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {items.map((item) => (
          <CuteDockCard
            key={item.id}
            item={item}
            starred={starredIds.includes(item.id)}
            onToggleStar={allowStar ? handleToggle : undefined}
          />
        ))}
      </div>
    </section>
  );
}
