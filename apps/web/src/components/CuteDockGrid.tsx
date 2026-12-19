'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { CuteDockIcon, CuteIconName } from './CuteDockIcons';

export interface CuteDockItem {
  id: string;
  label: string;
  href: string;
  icon: CuteIconName;
  badge?: string;
}

const SPRING_FAST = { type: 'spring' as const, stiffness: 420, damping: 25 };

export function CuteDockCard({ item, index = 0 }: { item: CuteDockItem; index?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay: index * 0.045, type: 'spring', stiffness: 320, damping: 24 }}
      whileHover={{ y: -5, scale: 1.015 }}
      whileTap={{ scale: 0.97 }}
    >
      <Link
        href={item.href}
        className="group relative flex items-center justify-between gap-3.5 p-3 pr-4 rounded-2xl bg-white dark:bg-slate-900 border border-lavender-border/80 dark:border-slate-800 shadow-[0_3px_12px_rgba(109,40,217,0.06)] hover:bg-[#FCF9FF] dark:hover:bg-slate-800/90 hover:shadow-[0_14px_28px_rgba(109,40,217,0.15)] hover:border-lavender-accent/55 transition-colors duration-200"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <motion.div
            whileHover={{ scale: 1.12, rotate: -6 }}
            transition={SPRING_FAST}
            className="w-12 h-12 rounded-xl bg-[#F5F2FC] dark:bg-slate-800/90 group-hover:bg-lavender-tint flex items-center justify-center shrink-0 transition-colors duration-200"
          >
            <CuteDockIcon name={item.icon} className="w-7 h-7" />
          </motion.div>
          <div className="min-w-0">
            <div className="font-semibold text-[15px] text-lavender-ink dark:text-slate-100 group-hover:text-lavender-accent transition-colors duration-200 truncate">
              {item.label}
            </div>
            {item.badge && (
              <div className="text-[11px] text-lavender-muted dark:text-slate-400 truncate mt-0.5">
                {item.badge}
              </div>
            )}
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-lavender-accent group-hover:translate-x-1 transition-all duration-200 shrink-0" />
      </Link>
    </motion.div>
  );
}

export function CuteDockGrid({
  title,
  items,
}: {
  title?: string;
  items: CuteDockItem[];
}) {
  return (
    <section className="space-y-3">
      {title && (
        <h2 className="text-xs font-bold uppercase tracking-wider text-lavender-muted">
          {title}
        </h2>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {items.map((item, idx) => (
          <CuteDockCard key={item.id} item={item} index={idx} />
        ))}
      </div>
    </section>
  );
}
