'use client';

import { useState } from 'react';
import { EXAMS_REGISTRY } from '@/data/exams-registry';
import { MultiExamWidget } from '@/components/MultiExamWidget';

export default function ExamsHubPage() {
  const [query, setQuery] = useState('');
  const filtered = EXAMS_REGISTRY.filter((e) =>
    `${e.name} ${e.category}`.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-lavender-ink">Indian Govt Exams Hub (Static Uploads Only)</h1>
        <p className="text-sm text-lavender-muted">
          Because every exam portal insists on a slightly different KB limit from 2004. All 22 NTA exams, UPSC, SSC, Banking, Defence/AFMC/Police, GATE, CAT, CLAT, CTET &amp; State PSCs.
        </p>
      </div>

      <MultiExamWidget />

      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Find the portal currently ruining your evening (NEET, CUET, UPSC, AFCAT, WBCS)…"
        className="w-full max-w-lg px-4 py-2.5 rounded-xl bg-white border border-lavender-border text-sm"
      />

      {filtered.length === 0 ? (
        <div className="p-8 rounded-2xl bg-white border border-lavender-border text-center text-sm text-lavender-muted">
          No exam matched &ldquo;{query}&rdquo;. Either you made it up or the notification dropped 30 seconds ago.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((exam) => (
            <div key={exam.id} className="bg-white rounded-2xl border border-lavender-border p-4 space-y-2">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-lavender-accent">{exam.category}</div>
              <div className="font-bold text-sm text-lavender-ink">{exam.name}</div>
              <ul className="space-y-1 text-xs text-lavender-muted">
                {exam.docs.map((d) => (
                  <li key={d.id} className="flex justify-between gap-2">
                    <span>{d.label}</span>
                    <span className="font-mono text-[11px] text-lavender-ink">{d.minKB}–{d.maxKB} KB</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
