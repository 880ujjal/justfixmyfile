'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  Combine,
  Scissors,
  Minimize2,
  Moon,
  ImagePlus,
  Images,
  RotateCw,
  Stamp,
  Hash,
  Upload,
  Trash2,
  ArrowUp,
  ArrowDown,
  Sparkles,
  FileText,
} from 'lucide-react';
import {
  mergePdfFiles,
  splitPdfFile,
  compressPdfFile,
  invertPdfColors,
  imagesToPdf,
  pdfToImages,
  rotatePdfFile,
  watermarkPdfFile,
  addPageNumbersToPdf,
  getPdfPageCount,
  InvertMode,
} from '@/lib/pdf-engine';
import { abortProcessingModal, formatBytes, startProcessingModal, triggerDownload } from '@/lib/download';
import { getChainedArtifact } from '@/lib/chain-store';

type PdfToolId =
  | 'merge'
  | 'compress'
  | 'split'
  | 'invert'
  | 'img2pdf'
  | 'pdf2img'
  | 'rotate'
  | 'watermark'
  | 'numbers';

const PDF_TOOLS: { id: PdfToolId; label: string; desc: string; icon: typeof Combine }[] = [
  { id: 'merge', label: 'Merge PDF', desc: 'Combine multiple PDFs in any order', icon: Combine },
  { id: 'compress', label: 'Compress PDF', desc: 'Shrink heavy scans or hit an exact KB limit', icon: Minimize2 },
  { id: 'split', label: 'Split / Extract', desc: 'Extract specific pages or split all into a ZIP', icon: Scissors },
  { id: 'invert', label: 'Invert Colours', desc: 'Dark mode, sepia, print-light or high contrast', icon: Moon },
  { id: 'img2pdf', label: 'Images to PDF', desc: 'Turn JPG, PNG & WebP photos into a clean PDF', icon: ImagePlus },
  { id: 'pdf2img', label: 'PDF to Images', desc: 'Export every PDF page as crisp JPG or PNG', icon: Images },
  { id: 'rotate', label: 'Rotate PDF', desc: 'Rotate all or selected pages 90°, 180° or 270°', icon: RotateCw },
  { id: 'watermark', label: 'Watermark', desc: 'Add a diagonal text watermark across every page', icon: Stamp },
  { id: 'numbers', label: 'Page Numbers', desc: 'Add clean 1 / N page numbers to the footer', icon: Hash },
];

function PdfStudioInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const paramTool = (searchParams.get('tool') as PdfToolId) || 'merge';
  const [tool, setTool] = useState<PdfToolId>(
    PDF_TOOLS.some((t) => t.id === paramTool) ? paramTool : 'merge'
  );

  const [files, setFiles] = useState<File[]>([]);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [chainedNotice, setChainedNotice] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Tool-specific options
  const [compressLevel, setCompressLevel] = useState<'extreme' | 'recommended' | 'light'>('recommended');
  const [targetKB, setTargetKB] = useState('');
  const [splitMode, setSplitMode] = useState<'range' | 'all-zip'>('range');
  const [pageRange, setPageRange] = useState('1-3');
  const [invertMode, setInvertMode] = useState<InvertMode>('dark');
  const [dpi, setDpi] = useState(150);
  const [imgPageSize, setImgPageSize] = useState<'a4' | 'fit'>('a4');
  const [exportImgFmt, setExportImgFmt] = useState<'jpeg' | 'png'>('jpeg');
  const [rotateAngle, setRotateAngle] = useState<90 | 180 | 270>(90);
  const [watermarkText, setWatermarkText] = useState('CONFIDENTIAL');
  const [watermarkOpacity, setWatermarkOpacity] = useState(0.25);
  const [numPosition, setNumPosition] = useState<'bottom-center' | 'bottom-right'>('bottom-center');

  useEffect(() => {
    const t = searchParams.get('tool') as PdfToolId;
    if (t && PDF_TOOLS.some((x) => x.id === t)) {
      setTool(t);
    }
  }, [searchParams]);

  // Auto-load chained PDF if present
  useEffect(() => {
    if (tool === 'img2pdf') return;
    const art = getChainedArtifact();
    if (art && (art.mimeType.includes('pdf') || art.filename.toLowerCase().endsWith('.pdf'))) {
      const f = new File([art.blob], art.filename, { type: 'application/pdf' });
      setFiles([f]);
      setChainedNotice(true);
      getPdfPageCount(f).then(setPageCount).catch(() => setPageCount(null));
    }
  }, [tool]);

  const selectTool = (next: PdfToolId) => {
    setTool(next);
    setFiles([]);
    setPageCount(null);
    setErrorMsg('');
    setChainedNotice(false);
    router.replace(`/pdf?tool=${next}`, { scroll: false });
  };

  const multiAllowed = tool === 'merge' || tool === 'img2pdf';
  const acceptType = tool === 'img2pdf' ? 'image/*' : 'application/pdf';

  const onFilePick = async (picked: FileList | null) => {
    if (!picked || !picked.length) return;
    setErrorMsg('');
    setChainedNotice(false);
    const list = Array.from(picked);
    if (multiAllowed) {
      setFiles((prev) => [...prev, ...list]);
      setPageCount(null);
    } else {
      const single = list[0];
      setFiles([single]);
      if (single.type === 'application/pdf' || single.name.toLowerCase().endsWith('.pdf')) {
        try {
          const count = await getPdfPageCount(single);
          setPageCount(count);
          if (count >= 1) setPageRange(count === 1 ? '1' : `1-${Math.min(3, count)}`);
        } catch {
          setPageCount(null);
        }
      }
    }
  };

  const moveFile = (idx: number, dir: -1 | 1) => {
    setFiles((prev) => {
      const next = [...prev];
      const swap = idx + dir;
      if (swap < 0 || swap >= next.length) return prev;
      [next[idx], next[swap]] = [next[swap], next[idx]];
      return next;
    });
  };

  const removeFile = (idx: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const runTool = async () => {
    if (!files.length) return;
    if (tool === 'merge' && files.length < 2) {
      setErrorMsg('Please upload at least 2 PDF files to merge.');
      return;
    }

    setBusy(true);
    setErrorMsg('');
    const totalOrigBytes = files.reduce((sum, f) => sum + f.size, 0);
    const activeMeta = PDF_TOOLS.find((t) => t.id === tool)!;
    startProcessingModal(activeMeta.label, `Processing locally in your browser — 0 bytes uploaded…`, 'pdf');

    try {
      const f0 = files[0];
      const base = f0.name.replace(/\.pdf$/i, '');

      if (tool === 'merge') {
        const blob = await mergePdfFiles(files);
        triggerDownload(blob, `merged_${files.length}_files.pdf`, 'Merge PDF', {
          kind: 'pdf',
          originalBytes: totalOrigBytes,
          preflight: [`${files.length} PDFs Merged ✓`, '0 Bytes Uploaded ✓'],
        });
      } else if (tool === 'compress') {
        const kbNum = targetKB.trim() ? parseInt(targetKB.trim(), 10) : undefined;
        const blob = await compressPdfFile(f0, compressLevel, kbNum && !isNaN(kbNum) ? kbNum : undefined);
        triggerDownload(blob, `compressed_${f0.name}`, 'Compress PDF', {
          kind: 'pdf',
          originalBytes: f0.size,
          preflight: [
            kbNum ? `Target ≤${kbNum} KB ✓` : `${compressLevel.toUpperCase()} Compression ✓`,
            '0 Bytes Uploaded ✓',
          ],
        });
      } else if (tool === 'split') {
        const { blob, filename } = await splitPdfFile(f0, splitMode, pageRange);
        triggerDownload(blob, filename, 'Split PDF', {
          kind: 'pdf',
          originalBytes: f0.size,
          preflight: [splitMode === 'all-zip' ? 'All Pages Zipped ✓' : `Pages ${pageRange} ✓`, '0 Bytes Uploaded ✓'],
        });
      } else if (tool === 'invert') {
        const blob = await invertPdfColors(f0, invertMode, dpi);
        triggerDownload(blob, `${invertMode}_${f0.name}`, 'Invert PDF Colours', {
          kind: 'pdf',
          originalBytes: f0.size,
          preflight: [`${invertMode.toUpperCase()} Mode ✓`, '0 Bytes Uploaded ✓'],
        });
      } else if (tool === 'img2pdf') {
        const blob = await imagesToPdf(files, imgPageSize);
        triggerDownload(blob, `images_${files.length}_pages.pdf`, 'Images to PDF', {
          kind: 'pdf',
          originalBytes: totalOrigBytes,
          preflight: [`${files.length} Images Packed ✓`, `${imgPageSize.toUpperCase()} Layout ✓`],
        });
      } else if (tool === 'pdf2img') {
        const { blob, filename, pageCount: count } = await pdfToImages(f0, exportImgFmt, dpi);
        triggerDownload(blob, filename, 'PDF to Images', {
          kind: 'pdf',
          originalBytes: f0.size,
          preflight: [`${count} Page${count > 1 ? 's' : ''} Exported ✓`, `${dpi} DPI ${exportImgFmt.toUpperCase()} ✓`],
        });
      } else if (tool === 'rotate') {
        const blob = await rotatePdfFile(f0, rotateAngle, pageRange);
        triggerDownload(blob, `rotated_${rotateAngle}_${f0.name}`, 'Rotate PDF', {
          kind: 'pdf',
          originalBytes: f0.size,
          preflight: [`Rotated ${rotateAngle}° ✓`, '0 Bytes Uploaded ✓'],
        });
      } else if (tool === 'watermark') {
        const blob = await watermarkPdfFile(f0, watermarkText, watermarkOpacity);
        triggerDownload(blob, `watermarked_${base}.pdf`, 'Watermark PDF', {
          kind: 'pdf',
          originalBytes: f0.size,
          preflight: ['Watermark Applied ✓', 'Vector Crisp ✓'],
        });
      } else if (tool === 'numbers') {
        const blob = await addPageNumbersToPdf(f0, numPosition);
        triggerDownload(blob, `numbered_${f0.name}`, 'Page Numbers', {
          kind: 'pdf',
          originalBytes: f0.size,
          preflight: ['Page Numbers Added ✓', '0 Bytes Uploaded ✓'],
        });
      }
    } catch (err) {
      abortProcessingModal();
      setErrorMsg(err instanceof Error ? err.message : 'Something went wrong while processing this PDF.');
    } finally {
      setBusy(false);
    }
  };

  const activeTool = PDF_TOOLS.find((t) => t.id === tool)!;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-lavender-ink dark:text-white">PDF Tools</h1>
        <p className="text-sm text-lavender-muted dark:text-slate-400">
          9 real client-side PDF tools — merge, compress, split, invert, convert &amp; stamp locally with zero uploads and zero watermarks.
        </p>
      </div>

      {/* Tool Selector Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {PDF_TOOLS.map((t) => {
          const Icon = t.icon;
          const active = t.id === tool;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => selectTool(t.id)}
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-left transition-all ${
                active
                  ? 'bg-lavender-tint border-lavender-accent text-lavender-accent shadow-xs'
                  : 'bg-white dark:bg-slate-900 border-lavender-border dark:border-slate-800 text-lavender-ink dark:text-slate-200 hover:border-lavender-accent/60'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="text-xs font-semibold truncate">{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Tool Workspace */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-lavender-border dark:border-slate-800 p-6 space-y-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-lavender-ink dark:text-white">{activeTool.label}</h2>
            <p className="text-xs text-lavender-muted dark:text-slate-400">{activeTool.desc}</p>
          </div>
          {pageCount !== null && (
            <span className="px-2.5 py-1 rounded-full bg-lavender-tint text-lavender-accent text-xs font-semibold">
              {pageCount} page{pageCount === 1 ? '' : 's'} detected
            </span>
          )}
        </div>

        {chainedNotice && files[0] && (
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-lavender-tint border border-lavender-accent/30 text-xs font-semibold text-lavender-accent">
            <Sparkles className="w-4 h-4 shrink-0" />
            Loaded from your previous step ({files[0].name}) — ready to process!
          </div>
        )}

        {/* Dropzone */}
        <label className="block border-2 border-dashed border-lavender-border dark:border-slate-700 hover:border-lavender-accent rounded-2xl p-8 text-center cursor-pointer bg-lavender-sidebar/40 dark:bg-slate-950/40 transition-colors">
          <input
            type="file"
            accept={acceptType}
            multiple={multiAllowed}
            className="hidden"
            onChange={(e) => onFilePick(e.target.files)}
          />
          <Upload className="w-7 h-7 text-lavender-accent mx-auto mb-2" />
          <div className="text-sm font-semibold text-lavender-ink dark:text-white">
            {files.length
              ? multiAllowed
                ? `${files.length} file${files.length > 1 ? 's' : ''} selected — click to add more`
                : files[0].name
              : multiAllowed
              ? tool === 'img2pdf'
                ? 'Click to select images (JPG, PNG, WebP)'
                : 'Click to select 2 or more PDF files'
              : 'Click to select a PDF file'}
          </div>
          <div className="text-xs text-lavender-muted dark:text-slate-400 mt-1">
            Processed 100% inside your browser · 0 bytes uploaded
          </div>
        </label>

        {/* File List */}
        {files.length > 0 && (
          <div className="space-y-2">
            {files.map((f, idx) => (
              <div
                key={`${f.name}-${idx}`}
                className="flex items-center justify-between gap-3 px-3.5 py-2 rounded-xl bg-lavender-sidebar/60 dark:bg-slate-950 border border-lavender-border/80 dark:border-slate-800 text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileText className="w-4 h-4 text-lavender-accent shrink-0" />
                  <span className="font-semibold truncate">{f.name}</span>
                  <span className="text-lavender-muted shrink-0">({formatBytes(f.size)})</span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {multiAllowed && files.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => moveFile(idx, -1)}
                        disabled={idx === 0}
                        className="p-1 rounded hover:bg-lavender-tint disabled:opacity-30"
                        title="Move up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveFile(idx, 1)}
                        disabled={idx === files.length - 1}
                        className="p-1 rounded hover:bg-lavender-tint disabled:opacity-30"
                        title="Move down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => removeFile(idx)}
                    className="p-1 rounded text-lavender-muted hover:text-rose-600 hover:bg-rose-50"
                    title="Remove"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tool-specific Controls */}
        {tool === 'compress' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1.5">
              <div className="font-semibold text-lavender-muted">Compression Preset</div>
              <div className="grid grid-cols-3 gap-2">
                {(['extreme', 'recommended', 'light'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setCompressLevel(lvl)}
                    className={`py-2 px-2 rounded-xl border font-semibold capitalize ${
                      compressLevel === lvl
                        ? 'bg-lavender-tint border-lavender-accent text-lavender-accent'
                        : 'border-lavender-border dark:border-slate-700 text-lavender-muted'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="font-semibold text-lavender-muted">Optional Target Size (KB)</div>
              <input
                type="number"
                min={20}
                value={targetKB}
                onChange={(e) => setTargetKB(e.target.value)}
                placeholder="e.g. 300 for NTA / UPSC certificate limit"
                className="w-full px-3 py-2 rounded-xl border border-lavender-border dark:border-slate-700 bg-white dark:bg-slate-950 outline-none focus:border-lavender-accent"
              />
            </div>
          </div>
        )}

        {tool === 'split' && (
          <div className="space-y-3 text-xs">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSplitMode('range')}
                className={`px-3 py-2 rounded-xl border font-semibold ${
                  splitMode === 'range'
                    ? 'bg-lavender-tint border-lavender-accent text-lavender-accent'
                    : 'border-lavender-border text-lavender-muted'
                }`}
              >
                Extract Specific Pages
              </button>
              <button
                type="button"
                onClick={() => setSplitMode('all-zip')}
                className={`px-3 py-2 rounded-xl border font-semibold ${
                  splitMode === 'all-zip'
                    ? 'bg-lavender-tint border-lavender-accent text-lavender-accent'
                    : 'border-lavender-border text-lavender-muted'
                }`}
              >
                Split Every Page into ZIP
              </button>
            </div>
            {splitMode === 'range' && (
              <div className="space-y-1">
                <div className="font-semibold text-lavender-muted">Page Range (e.g. 1-3, 5, 8-10)</div>
                <input
                  value={pageRange}
                  onChange={(e) => setPageRange(e.target.value)}
                  className="w-full max-w-sm px-3 py-2 rounded-xl border border-lavender-border dark:border-slate-700 bg-white dark:bg-slate-950 outline-none focus:border-lavender-accent"
                />
              </div>
            )}
          </div>
        )}

        {tool === 'invert' && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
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
                  type="button"
                  onClick={() => setInvertMode(id)}
                  className={`py-2 px-2 rounded-xl border font-semibold ${
                    invertMode === id
                      ? 'bg-lavender-tint border-lavender-accent text-lavender-accent'
                      : 'border-lavender-border text-lavender-muted'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            {invertMode !== 'fast-blend' && (
              <div className="flex items-center gap-3">
                <span className="font-semibold text-lavender-muted">Output DPI:</span>
                <select
                  value={dpi}
                  onChange={(e) => setDpi(Number(e.target.value))}
                  className="px-3 py-1.5 rounded-lg border border-lavender-border bg-white dark:bg-slate-950"
                >
                  <option value={150}>150 DPI (Balanced)</option>
                  <option value={200}>200 DPI (Sharp)</option>
                  <option value={300}>300 DPI (Print HD)</option>
                </select>
              </div>
            )}
          </div>
        )}

        {tool === 'img2pdf' && (
          <div className="flex flex-wrap gap-2 text-xs">
            <button
              type="button"
              onClick={() => setImgPageSize('a4')}
              className={`px-3 py-2 rounded-xl border font-semibold ${
                imgPageSize === 'a4'
                  ? 'bg-lavender-tint border-lavender-accent text-lavender-accent'
                  : 'border-lavender-border text-lavender-muted'
              }`}
            >
              Fit to A4 Pages (Recommended)
            </button>
            <button
              type="button"
              onClick={() => setImgPageSize('fit')}
              className={`px-3 py-2 rounded-xl border font-semibold ${
                imgPageSize === 'fit'
                  ? 'bg-lavender-tint border-lavender-accent text-lavender-accent'
                  : 'border-lavender-border text-lavender-muted'
              }`}
            >
              Original Image Dimensions
            </button>
          </div>
        )}

        {tool === 'pdf2img' && (
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-lavender-muted">Format:</span>
              {(['jpeg', 'png'] as const).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setExportImgFmt(fmt)}
                  className={`px-3 py-1.5 rounded-lg border font-semibold uppercase ${
                    exportImgFmt === fmt
                      ? 'bg-lavender-tint border-lavender-accent text-lavender-accent'
                      : 'border-lavender-border text-lavender-muted'
                  }`}
                >
                  {fmt === 'jpeg' ? 'JPG' : 'PNG'}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-lavender-muted">Quality:</span>
              <select
                value={dpi}
                onChange={(e) => setDpi(Number(e.target.value))}
                className="px-3 py-1.5 rounded-lg border border-lavender-border bg-white dark:bg-slate-950"
              >
                <option value={150}>150 DPI (Standard)</option>
                <option value={200}>200 DPI (High)</option>
                <option value={300}>300 DPI (Print)</option>
              </select>
            </div>
          </div>
        )}

        {tool === 'rotate' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1.5">
              <div className="font-semibold text-lavender-muted">Rotation Angle</div>
              <div className="flex gap-2">
                {([90, 180, 270] as const).map((deg) => (
                  <button
                    key={deg}
                    type="button"
                    onClick={() => setRotateAngle(deg)}
                    className={`px-3.5 py-2 rounded-xl border font-semibold ${
                      rotateAngle === deg
                        ? 'bg-lavender-tint border-lavender-accent text-lavender-accent'
                        : 'border-lavender-border text-lavender-muted'
                    }`}
                  >
                    {deg}° CW
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="font-semibold text-lavender-muted">Pages (leave blank for all)</div>
              <input
                value={pageRange}
                onChange={(e) => setPageRange(e.target.value)}
                placeholder="All pages (or e.g. 1, 3-5)"
                className="w-full px-3 py-2 rounded-xl border border-lavender-border dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>
        )}

        {tool === 'watermark' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1.5">
              <div className="font-semibold text-lavender-muted">Watermark Text</div>
              <input
                value={watermarkText}
                onChange={(e) => setWatermarkText(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-lavender-border dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div className="space-y-1.5">
              <div className="font-semibold text-lavender-muted">
                Opacity ({Math.round(watermarkOpacity * 100)}%)
              </div>
              <input
                type="range"
                min={0.1}
                max={0.7}
                step={0.05}
                value={watermarkOpacity}
                onChange={(e) => setWatermarkOpacity(Number(e.target.value))}
                className="w-full accent-lavender-accent"
              />
            </div>
          </div>
        )}

        {tool === 'numbers' && (
          <div className="flex gap-2 text-xs">
            {(
              [
                ['bottom-center', 'Bottom Center'],
                ['bottom-right', 'Bottom Right'],
              ] as const
            ).map(([pos, label]) => (
              <button
                key={pos}
                type="button"
                onClick={() => setNumPosition(pos)}
                className={`px-3.5 py-2 rounded-xl border font-semibold ${
                  numPosition === pos
                    ? 'bg-lavender-tint border-lavender-accent text-lavender-accent'
                    : 'border-lavender-border text-lavender-muted'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {errorMsg && (
          <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
            {errorMsg}
          </div>
        )}

        <button
          type="button"
          disabled={!files.length || busy}
          onClick={runTool}
          className="w-full py-3 rounded-xl bg-lavender-accent hover:bg-lavender-accentHover disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 text-white text-sm font-semibold transition-colors"
        >
          {busy ? 'Processing locally…' : `${activeTool.label} & Download (Free)`}
        </button>
      </div>
    </div>
  );
}

export default function PdfToolsPage() {
  return (
    <Suspense fallback={<div className="text-sm text-lavender-muted">Loading PDF Tools…</div>}>
      <PdfStudioInner />
    </Suspense>
  );
}
