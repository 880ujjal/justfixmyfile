'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Clock, Download, Trash2, FileText } from 'lucide-react';
import { clearRecentFiles, getRecentFiles, RecentFileEntry } from '@/lib/recent-store';
import { formatBytes, saveBlobOnly } from '@/lib/download';

export default function RecentFilesPage() {
  const [items, setItems] = useState<RecentFileEntry[]>([]);

  useEffect(() => {
    setItems(getRecentFiles());
    const onUpdate = () => setItems([...getRecentFiles()]);
    window.addEventListener('jfmf:recent-updated', onUpdate);
    return () => window.removeEventListener('jfmf:recent-updated', onUpdate);
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-lavender-ink dark:text-white">Recent files</h1>
          <p className="text-sm text-lavender-muted dark:text-slate-400">
            Files you fixed in this browser session — kept strictly in local RAM and cleared automatically when you close the tab or click Panic Wipe.
          </p>
        </div>
        {items.length > 0 && (
          <button
            type="button"
            onClick={() => clearRecentFiles()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold"
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear Session History
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-lavender-border dark:border-slate-800 p-10 text-center space-y-3">
          <Clock className="w-8 h-8 text-lavender-accent mx-auto opacity-70" />
          <div className="font-bold text-sm text-lavender-ink dark:text-white">No files fixed yet in this session</div>
          <p className="text-xs text-lavender-muted max-w-md mx-auto">
            Fix any PDF, Indian exam photo, or media file and it will appear right here for instant re-download without re-running the tool.
          </p>
          <div className="flex justify-center gap-2 pt-2">
            <Link href="/pdf" className="px-4 py-2 rounded-xl bg-lavender-accent text-white text-xs font-semibold">
              Open PDF Tools
            </Link>
            <Link href="/exams" className="px-4 py-2 rounded-xl bg-lavender-tint text-lavender-accent text-xs font-semibold">
              Open Govt Exams
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 rounded-2xl border border-lavender-border dark:border-slate-800 px-4 py-3.5"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-lavender-tint text-lavender-accent font-bold text-[11px] flex items-center justify-center shrink-0">
                  {item.ext || <FileText className="w-4 h-4" />}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-lavender-ink dark:text-white truncate">
                    {item.filename}
                  </div>
                  <div className="text-xs text-lavender-muted">
                    {item.label} · {formatBytes(item.sizeBytes)}
                    {item.originalBytes && item.originalBytes > item.sizeBytes
                      ? ` (down from ${formatBytes(item.originalBytes)})`
                      : ''}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => saveBlobOnly(item.blob, item.filename)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-lavender-accent hover:bg-lavender-accentHover text-white text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5" /> Re-download
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
