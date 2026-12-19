'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  Upload,
  Download,
  CheckCircle2,
  Printer,
  ArrowLeft,
  Search,
  SlidersHorizontal,
  FileText,
} from 'lucide-react';
import { EXAMS_REGISTRY, ExamDocSpec, ExamPreset } from '@/data/exams-registry';
import { MultiExamWidget } from '@/components/MultiExamWidget';
import { loadImageElement, renderDocImage } from '@/lib/exam-engine';
import { compressCertificateToPdf } from '@/lib/pdf-engine';
import { generateA4PassportSheet } from '@/lib/a4-sheet';
import { abortProcessingModal, formatBytes, startProcessingModal, triggerDownload } from '@/lib/download';

const CATEGORY_FILTERS = [
  { id: 'ALL', label: 'All Exams' },
  { id: 'NTA', label: 'NTA (22)' },
  { id: 'UPSC', label: 'UPSC & SSC' },
  { id: 'Banking', label: 'Banking' },
  { id: 'Defence', label: 'Defence & Police' },
  { id: 'GATE', label: 'GATE / CAT / PSC' },
];

function ExamStudioPanel({ exam, onClose }: { exam: ExamPreset; onClose: () => void }) {
  const [activeDocId, setActiveDocId] = useState<string>(exam.docs[0]?.id || 'photo');
  const [file, setFile] = useState<File | null>(null);
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [outputBytes, setOutputBytes] = useState<number | null>(null);

  const [fit, setFit] = useState<'cover' | 'contain' | 'stretch'>('cover');
  const [cleanupStrength, setCleanupStrength] = useState(40);
  const [stampName, setStampName] = useState('');
  const [stampDate, setStampDate] = useState('');
  const [slateMode, setSlateMode] = useState<'none' | 'white' | 'black-slate'>('none');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const activeDoc: ExamDocSpec = useMemo(
    () => exam.docs.find((d) => d.id === activeDocId) || exam.docs[0],
    [exam, activeDocId]
  );

  // Reset controls when switching exam or doc tab
  useEffect(() => {
    setActiveDocId(exam.docs[0]?.id || 'photo');
    setFile(null);
    setImgEl(null);
    setPreviewUrl(null);
    setOutputBytes(null);
    setErrorMsg('');
  }, [exam]);

  useEffect(() => {
    setFit(activeDoc.id === 'photo' || activeDoc.id === 'postcard' ? 'cover' : 'contain');
    setSlateMode(activeDoc.slateMode || 'none');
    setPreviewUrl(null);
    setOutputBytes(null);
    setErrorMsg('');
  }, [activeDoc]);

  const handleUpload = async (picked: File | undefined) => {
    if (!picked) return;
    setErrorMsg('');
    setFile(picked);
    setPreviewUrl(null);
    setOutputBytes(null);
    if (activeDoc.format === 'jpg') {
      try {
        const loaded = await loadImageElement(picked);
        setImgEl(loaded);
      } catch {
        setErrorMsg('Could not read that image file. Please upload a JPG, PNG, or WebP.');
      }
    } else {
      setImgEl(null);
    }
  };

  const handleProcess = async () => {
    if (!file) return;
    setBusy(true);
    setErrorMsg('');
    startProcessingModal(
      `${exam.shortName} · ${activeDoc.label}`,
      `Formatting to ${activeDoc.minKB}–${activeDoc.maxKB} KB locally…`,
      'exam'
    );

    try {
      if (activeDoc.format === 'pdf') {
        const pdfBlob = await compressCertificateToPdf(file, activeDoc.maxKB);
        setOutputBytes(pdfBlob.size);
        triggerDownload(
          pdfBlob,
          `${exam.shortName.replace(/\s+/g, '_')}_${activeDoc.filename}`,
          `${exam.shortName} ${activeDoc.label}`,
          {
            kind: 'exam',
            originalBytes: file.size,
            preflight: [
              `≤ ${activeDoc.maxKB} KB PDF ✓`,
              `${formatBytes(pdfBlob.size)} Output ✓`,
              '0 Bytes Uploaded ✓',
            ],
          }
        );
        return;
      }

      if (!imgEl) {
        abortProcessingModal();
        setErrorMsg('Please upload an image first.');
        return;
      }

      const blob = await renderDocImage(imgEl, activeDoc, {
        fit,
        cleanupStrength:
          activeDoc.id.includes('sig') || activeDoc.id === 'declaration' ? cleanupStrength : 0,
        stampName: stampName.trim() || undefined,
        stampDate: stampDate.trim() || undefined,
        slateMode: activeDoc.id === 'photo' || activeDoc.id === 'postcard' ? slateMode : 'none',
        tripleStack: activeDoc.id === 'triple_sig',
      });

      const url = URL.createObjectURL(blob);
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return url;
      });
      setOutputBytes(blob.size);

      triggerDownload(
        blob,
        `${exam.shortName.replace(/\s+/g, '_')}_${activeDoc.filename}`,
        `${exam.shortName} ${activeDoc.label}`,
        {
          kind: 'exam',
          originalBytes: file.size,
          preflight: [
            `${activeDoc.widthPx}×${activeDoc.heightPx} px ✓`,
            `${activeDoc.dpi} DPI ✓`,
            `${formatBytes(blob.size)} (${activeDoc.minKB}–${activeDoc.maxKB} KB) ✓`,
          ],
        }
      );
    } catch (err) {
      abortProcessingModal();
      setErrorMsg(err instanceof Error ? err.message : 'Failed to process document.');
    } finally {
      setBusy(false);
    }
  };

  const handleA4Sheet = async () => {
    if (!imgEl) return;
    setBusy(true);
    startProcessingModal('Building A4 8-Copy Print Sheet', 'Tiling 8× 3.5×4.5 cm photos at 300 DPI…', 'exam');
    try {
      const sheet = await generateA4PassportSheet(imgEl);
      triggerDownload(sheet, `${exam.shortName.replace(/\s+/g, '_')}_a4_8copy_sheet.jpg`, 'A4 8-Copy Sheet', {
        kind: 'exam',
        preflight: ['300 DPI A4 ✓', '8× 3.5×4.5 cm ✓', 'Scissor Guides ✓'],
      });
    } catch {
      abortProcessingModal();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border-2 border-lavender-accent/50 p-6 space-y-5 shadow-md">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-lavender-accent">
            {exam.category} · Verified {exam.lastVerified}
          </div>
          <h2 className="text-xl font-extrabold text-lavender-ink dark:text-white">{exam.name}</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-lavender-border dark:border-slate-700 text-xs font-semibold text-lavender-muted hover:text-lavender-ink"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Close Studio
        </button>
      </div>

      {/* Document Tabs for this Exam */}
      <div className="flex flex-wrap gap-2">
        {exam.docs.map((doc) => {
          const active = doc.id === activeDoc.id;
          return (
            <button
              key={doc.id}
              type="button"
              onClick={() => setActiveDocId(doc.id)}
              className={`px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                active
                  ? 'bg-lavender-tint border-lavender-accent text-lavender-accent'
                  : 'bg-lavender-sidebar/60 dark:bg-slate-800 border-lavender-border dark:border-slate-700 text-lavender-muted hover:border-lavender-accent'
              }`}
            >
              {doc.label}{' '}
              <span className="font-mono text-[10px] opacity-80">
                ({doc.minKB}–{doc.maxKB} KB)
              </span>
            </button>
          );
        })}
      </div>

      {/* Spec Summary */}
      <div className="flex flex-wrap items-center gap-2 text-xs bg-lavender-sidebar/70 dark:bg-slate-950 px-4 py-3 rounded-xl border border-lavender-border/80 dark:border-slate-800">
        <span className="font-bold text-lavender-ink dark:text-white">{activeDoc.label}:</span>
        <span className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-lavender-border font-mono">
          {activeDoc.format.toUpperCase()}
        </span>
        <span className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-lavender-border font-mono">
          {activeDoc.minKB}–{activeDoc.maxKB} KB
        </span>
        {activeDoc.format === 'jpg' && (
          <span className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-lavender-border font-mono">
            {activeDoc.widthPx}×{activeDoc.heightPx} px · {activeDoc.dpi} DPI
          </span>
        )}
        <span className="text-lavender-muted dark:text-slate-400">{activeDoc.note}</span>
      </div>

      {/* Upload + Options Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 space-y-4">
          <label className="block border-2 border-dashed border-lavender-border dark:border-slate-700 hover:border-lavender-accent rounded-2xl p-7 text-center cursor-pointer bg-lavender-sidebar/40 dark:bg-slate-950/40 transition-colors">
            <input
              type="file"
              accept={activeDoc.format === 'pdf' ? 'application/pdf,image/*' : 'image/*'}
              className="hidden"
              onChange={(e) => handleUpload(e.target.files?.[0])}
            />
            {activeDoc.format === 'pdf' ? (
              <FileText className="w-7 h-7 text-lavender-accent mx-auto mb-2" />
            ) : (
              <Upload className="w-7 h-7 text-lavender-accent mx-auto mb-2" />
            )}
            <div className="text-sm font-semibold text-lavender-ink dark:text-white">
              {file ? `${file.name} (${formatBytes(file.size)})` : `Upload ${activeDoc.label}`}
            </div>
            <div className="text-xs text-lavender-muted mt-1">
              {activeDoc.format === 'pdf'
                ? 'Accepts PDF or Image — auto-compressed to portal KB limit'
                : 'Accepts JPG, PNG, WebP — resized & DPI-patched in your browser'}
            </div>
          </label>

          {/* Image Controls */}
          {activeDoc.format === 'jpg' && (
            <div className="space-y-3 text-xs bg-lavender-sidebar/40 dark:bg-slate-950/40 p-4 rounded-xl border border-lavender-border/80 dark:border-slate-800">
              <div className="flex items-center gap-1.5 font-bold text-lavender-ink dark:text-white">
                <SlidersHorizontal className="w-3.5 h-3.5 text-lavender-accent" /> Fine-Tune Options
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-lavender-muted font-semibold">Crop / Fit:</span>
                {(['cover', 'contain', 'stretch'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setFit(m)}
                    className={`px-2.5 py-1 rounded-lg border font-semibold capitalize ${
                      fit === m
                        ? 'bg-lavender-tint border-lavender-accent text-lavender-accent'
                        : 'bg-white dark:bg-slate-900 border-lavender-border text-lavender-muted'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>

              {(activeDoc.id.includes('sig') || activeDoc.id === 'declaration') && (
                <div className="space-y-1">
                  <div className="flex justify-between font-semibold text-lavender-muted">
                    <span>Paper Whitening &amp; Ink Contrast</span>
                    <span>{cleanupStrength}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={90}
                    value={cleanupStrength}
                    onChange={(e) => setCleanupStrength(Number(e.target.value))}
                    className="w-full accent-lavender-accent"
                  />
                </div>
              )}

              {(activeDoc.id === 'photo' || activeDoc.id === 'postcard') && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                  <select
                    value={slateMode}
                    onChange={(e) => setSlateMode(e.target.value as 'none' | 'white' | 'black-slate')}
                    className="px-2.5 py-1.5 rounded-lg border border-lavender-border bg-white dark:bg-slate-900"
                  >
                    <option value="none">No Name/DOP Strip</option>
                    <option value="white">White Strip (UPSC/SSC)</option>
                    <option value="black-slate">Black Slate (Defence)</option>
                  </select>
                  <input
                    value={stampName}
                    onChange={(e) => setStampName(e.target.value)}
                    placeholder="Candidate Name"
                    disabled={slateMode === 'none'}
                    className="px-2.5 py-1.5 rounded-lg border border-lavender-border bg-white dark:bg-slate-900 disabled:opacity-50"
                  />
                  <input
                    value={stampDate}
                    onChange={(e) => setStampDate(e.target.value)}
                    placeholder="DOP: 19-12-2026"
                    disabled={slateMode === 'none'}
                    className="px-2.5 py-1.5 rounded-lg border border-lavender-border bg-white dark:bg-slate-900 disabled:opacity-50"
                  />
                </div>
              )}
            </div>
          )}

          {errorMsg && (
            <div className="px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {errorMsg}
            </div>
          )}

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              disabled={!file || busy}
              onClick={handleProcess}
              className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-lavender-accent hover:bg-lavender-accentHover disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 text-white text-sm font-semibold transition-colors"
            >
              <Download className="w-4 h-4" />
              {busy ? 'Formatting locally…' : `Fix & Download ${activeDoc.label}`}
            </button>

            {imgEl && activeDoc.id === 'photo' && (
              <button
                type="button"
                disabled={busy}
                onClick={handleA4Sheet}
                className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-lavender-tint hover:bg-purple-200/70 text-lavender-accent text-xs font-semibold"
              >
                <Printer className="w-4 h-4" /> A4 8-Copy Sheet
              </button>
            )}
          </div>
        </div>

        {/* Live Output Preview */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center rounded-2xl border border-lavender-border dark:border-slate-800 bg-lavender-sidebar/50 dark:bg-slate-950 p-4 min-h-[240px]">
          {previewUrl ? (
            <div className="space-y-3 text-center">
              <img
                src={previewUrl}
                alt="Formatted output preview"
                className="max-h-56 mx-auto rounded-lg border border-lavender-border shadow-sm bg-white"
              />
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Ready · {outputBytes ? formatBytes(outputBytes) : ''} · {activeDoc.widthPx}×{activeDoc.heightPx}px
              </div>
            </div>
          ) : outputBytes && activeDoc.format === 'pdf' ? (
            <div className="text-center space-y-2">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
              <div className="text-sm font-bold text-lavender-ink dark:text-white">PDF Compressed &amp; Downloaded!</div>
              <div className="text-xs text-lavender-muted">Final size: {formatBytes(outputBytes)}</div>
            </div>
          ) : (
            <div className="text-center text-xs text-lavender-muted space-y-1">
              <div className="font-semibold text-lavender-ink dark:text-slate-200">Output Preview</div>
              <p>Upload your file and click Fix &amp; Download to inspect the exact portal-ready output here.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ExamsHubInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState('ALL');
  const [selectedExam, setSelectedExam] = useState<ExamPreset | null>(null);
  const [a4Photo, setA4Photo] = useState<HTMLImageElement | null>(null);
  const [a4Name, setA4Name] = useState('');

  useEffect(() => {
    const examId = searchParams.get('exam');
    const cat = searchParams.get('cat');
    if (examId) {
      const found = EXAMS_REGISTRY.find((e) => e.id === examId);
      if (found) setSelectedExam(found);
    }
    if (cat) {
      setCatFilter(cat);
    }
  }, [searchParams]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return EXAMS_REGISTRY.filter((e) => {
      const catMatch =
        catFilter === 'ALL' ||
        e.category.toLowerCase().includes(catFilter.toLowerCase()) ||
        (catFilter === 'GATE' && (e.category.includes('GATE') || e.category.includes('State PSCs')));
      const qMatch = !q || `${e.name} ${e.shortName} ${e.category}`.toLowerCase().includes(q);
      return catMatch && qMatch;
    });
  }, [query, catFilter]);

  const openExam = (exam: ExamPreset) => {
    setSelectedExam(exam);
    router.replace(`/exams?exam=${encodeURIComponent(exam.id)}`, { scroll: false });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const showA4Quick = searchParams.get('tool') === 'a4';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-lavender-ink dark:text-white">
          Indian Govt Exams Hub (Static Uploads Only)
        </h1>
        <p className="text-sm text-lavender-muted dark:text-slate-400">
          Click any exam below to open its interactive resizer (photo, postcard, signature, UPSC triple-sig, thumbprint, declaration &amp; certificate PDF), or pack multiple exams into 1 ZIP.
        </p>
      </div>

      {/* Active Exam Interactive Studio */}
      {selectedExam && (
        <ExamStudioPanel
          exam={selectedExam}
          onClose={() => {
            setSelectedExam(null);
            router.replace('/exams', { scroll: false });
          }}
        />
      )}

      {/* Standalone A4 8-Copy Sheet Builder when opened via /exams?tool=a4 */}
      {showA4Quick && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border-2 border-lavender-accent/50 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-lavender-ink dark:text-white">A4 8-Copy Passport Print Sheet (300 DPI)</h2>
              <p className="text-xs text-lavender-muted">Upload one passport photo to tile 8 crisp 3.5×4.5 cm copies with scissor cut guides.</p>
            </div>
            <button
              type="button"
              disabled={!a4Photo}
              onClick={async () => {
                if (!a4Photo) return;
                startProcessingModal('Building A4 8-Copy Sheet', 'Tiling 8 copies at 300 DPI…', 'exam');
                const sheet = await generateA4PassportSheet(a4Photo);
                triggerDownload(sheet, 'justfixmyfile_a4_8copy_sheet.jpg', 'A4 8-Copy Sheet', {
                  kind: 'exam',
                  preflight: ['300 DPI A4 ✓', '8 Copies ✓', 'Scissor Guides ✓'],
                });
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-lavender-accent disabled:bg-slate-200 text-white text-xs font-semibold"
            >
              <Printer className="w-3.5 h-3.5" /> Generate A4 Sheet
            </button>
          </div>
          <label className="block border-2 border-dashed border-lavender-border hover:border-lavender-accent rounded-xl p-5 text-center cursor-pointer text-xs">
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setA4Photo(await loadImageElement(f));
                setA4Name(f.name);
              }}
            />
            {a4Name || 'Click to upload your passport photo'}
          </label>
        </div>
      )}

      {/* Multi-Exam Quick Packet */}
      <MultiExamWidget />

      {/* Search & Category Filter */}
      <div className="space-y-3">
        <div className="relative max-w-lg">
          <Search className="w-4 h-4 text-lavender-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search exam (NEET, JEE, CUET, UPSC, SSC, IBPS, AFCAT, GATE, WBCS)…"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-lavender-border dark:border-slate-700 text-sm outline-none focus:border-lavender-accent"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {CATEGORY_FILTERS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCatFilter(c.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                catFilter === c.id
                  ? 'bg-lavender-tint border-lavender-accent text-lavender-accent'
                  : 'bg-white dark:bg-slate-900 border-lavender-border dark:border-slate-800 text-lavender-muted hover:border-lavender-accent'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* Clickable Exam Cards Grid */}
      {filtered.length === 0 ? (
        <div className="p-8 rounded-2xl bg-white dark:bg-slate-900 border border-lavender-border text-center text-sm text-lavender-muted">
          No exam matched &ldquo;{query}&rdquo;. Try another keyword or switch category to All Exams.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((exam) => {
            const isSelected = selectedExam?.id === exam.id;
            return (
              <button
                key={exam.id}
                type="button"
                onClick={() => openExam(exam)}
                className={`text-left bg-white dark:bg-slate-900 rounded-2xl border p-4 space-y-2.5 transition-all hover:shadow-md hover:border-lavender-accent hover:-translate-y-0.5 ${
                  isSelected
                    ? 'border-lavender-accent ring-2 ring-lavender-accent/20'
                    : 'border-lavender-border dark:border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-lavender-accent truncate">
                    {exam.category}
                  </div>
                  <span className="text-[11px] font-semibold text-lavender-accent shrink-0">
                    Open Studio →
                  </span>
                </div>
                <div className="font-bold text-sm text-lavender-ink dark:text-white">{exam.name}</div>
                <ul className="space-y-1 text-xs text-lavender-muted dark:text-slate-400">
                  {exam.docs.map((d) => (
                    <li key={d.id} className="flex justify-between gap-2">
                      <span className="truncate">{d.label}</span>
                      <span className="font-mono text-[11px] text-lavender-ink dark:text-slate-200 shrink-0">
                        {d.minKB}–{d.maxKB} KB
                      </span>
                    </li>
                  ))}
                </ul>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function ExamsHubPage() {
  return (
    <Suspense fallback={<div className="text-sm text-lavender-muted">Loading Indian Govt Exams Hub…</div>}>
      <ExamsHubInner />
    </Suspense>
  );
}
