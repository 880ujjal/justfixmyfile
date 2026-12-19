'use client';

import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { invertPdfColors, InvertMode } from '@/lib/pdf-engine';
import { abortProcessingModal, startProcessingModal, triggerDownload } from '@/lib/download';
import { getChainedArtifact } from '@/lib/chain-store';

export default function InvertPdfPage() {
  const [file, setFile] = useState<File | null>(null);
  const [chainedNotice, setChainedNotice] = useState(false);
  const [mode, setMode] = useState<InvertMode>('dark');
  const [dpi, setDpi] = useState(150);
  const [busy, setBusy] = useState(false);

  // Auto-load chained PDF from RAM if user clicked "Chain into next tool"
  useEffect(() => {
    const art = getChainedArtifact();
    if (art && (art.mimeType.includes('pdf') || art.filename.toLowerCase().endsWith('.pdf'))) {
      setFile(new File([art.blob], art.filename, { type: 'application/pdf' }));
      setChainedNotice(true);
    }
  }, []);

  const run = async () => {
    if (!file) return;
    setBusy(true);
    startProcessingModal('Inverting PDF Colours', `De-flashbanging ${file.name} at ${dpi} DPI locally…`, 'pdf');
    try {
      const out = await invertPdfColors(file, mode, dpi);
      triggerDownload(out, `${mode}_${file.name}`, 'Invert PDF Colours', {
        kind: 'pdf',
        originalBytes: file.size,
        estimatedRupees: 50,
        estimatedMinutes: 15,
        preflight: [
          `${mode.toUpperCase()} Mode ✓`,
          mode === 'fast-blend' ? 'Vector Text Preserved ✓' : `${dpi} DPI Crisp ✓`,
          '0 Bytes Uploaded ✓',
        ],
      });
    } catch {
      abortProcessingModal();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-lavender-ink">Invert PDF Colours</h1>
        <p className="text-sm text-lavender-muted">
          Because opening a blinding pure-white 600-page scanned PDF at 2 AM should be classified as a flashbang. Switch to Dark Mode, Print-Safe Light, Sepia, or High Contrast locally.
        </p>
      </div>

      {chainedNotice && file && (
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-lavender-tint border border-lavender-accent/30 text-xs font-semibold text-lavender-accent">
          <Sparkles className="w-4 h-4 shrink-0" />
          Chained directly from your previous step ({file.name}) — zero re-uploading!
        </div>
      )}

      <div className="bg-white rounded-2xl border border-lavender-border p-6 space-y-4">
        <label className="block border-2 border-dashed border-lavender-border hover:border-lavender-accent rounded-xl p-8 text-center cursor-pointer">
          <input
            type="file"
            accept="application/pdf"
            className="hidden"
            onChange={(e) => {
              setFile(e.target.files?.[0] || null);
              setChainedNotice(false);
            }}
          />
          <div className="text-sm font-semibold">{file ? file.name : 'Drop your blindingly white PDF here'}</div>
          <div className="text-xs text-lavender-muted mt-1">0 bytes uploaded — even we don&apos;t want to read your syllabus notes</div>
        </label>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
          {(
            [
              ['dark', 'Dark Mode'],
              ['print-light', 'Print Light'],
              ['sepia', 'Sepia'],
              ['high-contrast', 'High Contrast'],
              ['fast-blend', 'Fast Text-Safe'],
            ] as [InvertMode, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setMode(id)}
              className={`py-2 px-2 rounded-xl border font-semibold ${
                mode === id ? 'bg-lavender-tint border-lavender-accent text-lavender-accent' : 'border-lavender-border text-lavender-muted'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {mode !== 'fast-blend' && (
          <div className="flex items-center gap-3 text-xs">
            <span className="font-semibold text-lavender-muted">Output DPI:</span>
            <select value={dpi} onChange={(e) => setDpi(Number(e.target.value))} className="px-3 py-1.5 rounded-lg border border-lavender-border bg-white">
              <option value={150}>150 DPI (Balanced)</option>
              <option value={200}>200 DPI (Sharp)</option>
              <option value={300}>300 DPI (Print HD — makes your fan spin)</option>
            </select>
          </div>
        )}

        <button
          disabled={!file || busy}
          onClick={run}
          className="w-full py-2.5 rounded-xl bg-lavender-accent hover:bg-lavender-accentHover disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-semibold"
        >
          {busy ? 'Rescuing your retinas…' : 'Invert & Download PDF (Free)'}
        </button>
      </div>
    </div>
  );
}
