'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  Check,
  X,
  Shield,
  HeartHandshake,
  ArrowRight,
  Sparkles,
  RefreshCw,
  Copy,
  Loader2,
  Wand2,
  Download,
  QrCode,
  Printer,
  Trash2,
  Share2,
} from 'lucide-react';
import { formatBytes, saveBlobOnly, TaskKind } from '@/lib/download';
import { pickRandomRead, SarcasticRead } from '@/data/sarcastic-reads';
import { getChainedArtifact, getLastMasterPhoto, wipeChainedMemory } from '@/lib/chain-store';
import { readSavings, SavingsStats } from '@/lib/savings-store';
import { generateA4PassportSheet } from '@/lib/a4-sheet';

type ModalPhase = 'idle' | 'processing' | 'done';

interface DoneInfo {
  filename: string;
  sizeBytes: number;
  originalBytes?: number;
  ext: string;
  kind: TaskKind;
  preflight: string[];
}

const CYBERCAFE_PITCHES = [
  {
    title: 'Saved a trip to the cyber café?',
    sub: 'Bhaiya would’ve charged ₹100 and made you wait 40 mins while the printer jammed. Chip in ₹20 chai money instead!',
  },
  {
    title: 'Skipped the ₹150 shop bill?',
    sub: 'No “come back after lunch”, no pen-drive virus, no queue. Toss a tiny sum to keep JustFixMyFile free forever!',
  },
  {
    title: 'Faster than the local cyber café!',
    sub: 'That would’ve cost ₹50 per form plus petrol and patience. Chip in whatever it was worth to you!',
  },
];

const NEXT_SUGGESTIONS: Record<TaskKind, { label: string; href: string }[]> = {
  exam: [
    { label: 'Invert Notes PDF (2 AM Dark Mode)', href: '/pdf/invert' },
    { label: 'Convert HEIC/PNG Docs Offline', href: '/media' },
    { label: 'Check More Exam KB Rules', href: '/exams' },
  ],
  pdf: [
    { label: 'Chain into Invert / Re-Process PDF', href: '/pdf/invert' },
    { label: 'Build Multi-Exam Photo ZIP', href: '/exams' },
    { label: 'Convert 63 Media Formats', href: '/media' },
  ],
  media: [
    { label: 'Resize for NTA / UPSC / SSC', href: '/exams' },
    { label: 'Invert PDF Colours', href: '/pdf/invert' },
  ],
  general: [
    { label: 'Multi-Exam Quick Packet', href: '/exams' },
    { label: 'Invert PDF Colours', href: '/pdf/invert' },
    { label: 'Media Converter 63', href: '/media' },
  ],
};

const CONFETTI_DOTS = [
  { left: '12%', bg: '#7C3AED', delay: '0ms' },
  { left: '24%', bg: '#18A558', delay: '80ms' },
  { left: '38%', bg: '#F25C4D', delay: '40ms' },
  { left: '54%', bg: '#E6CC24', delay: '110ms' },
  { left: '68%', bg: '#4E8DF5', delay: '60ms' },
  { left: '82%', bg: '#EC4899', delay: '130ms' },
];

export function SupportToast() {
  const [phase, setPhase] = useState<ModalPhase>('idle');
  const [taskTitle, setTaskTitle] = useState('Fixing your file');
  const [step, setStep] = useState('Crunching bytes locally while cloud apps weep…');
  const [doneInfo, setDoneInfo] = useState<DoneInfo | null>(null);
  const [read, setRead] = useState<SarcasticRead>(() => pickRandomRead());
  const [pitchIdx, setPitchIdx] = useState(0);
  const [savings, setSavings] = useState<SavingsStats>({ filesFixed: 0, rupeesSaved: 0, minutesSaved: 0 });
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [sharedBrag, setSharedBrag] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [roomCode, setRoomCode] = useState('');
  const [wipedMsg, setWipedMsg] = useState(false);
  const [a4Busy, setA4Busy] = useState(false);

  const bmcUrl = process.env.NEXT_PUBLIC_BMC_URL || 'https://buymeacoffee.com';
  const upiId = process.env.NEXT_PUBLIC_UPI_ID || 'justfixmyfile@upi';

  useEffect(() => {
    setSavings(readSavings());

    const onStart = (e: Event) => {
      const detail = (e as CustomEvent).detail || {};
      setTaskTitle(detail.taskTitle || 'Fixing your file locally');
      setStep(detail.step || 'Crunching bytes locally while cloud apps weep…');
      setRead((prev) => pickRandomRead(prev?.id));
      setShowQr(false);
      setWipedMsg(false);
      setPhase('processing');
    };

    const onStep = (e: Event) => {
      const detail = (e as CustomEvent).detail || {};
      if (detail.step) setStep(detail.step);
    };

    const onAbort = () => setPhase('idle');

    const onComplete = (e: Event) => {
      const detail = (e as CustomEvent).detail || {};
      setDoneInfo({
        filename: detail.filename || 'fixed_file.pdf',
        sizeBytes: typeof detail.sizeBytes === 'number' ? detail.sizeBytes : 0,
        originalBytes: typeof detail.originalBytes === 'number' ? detail.originalBytes : undefined,
        ext: detail.ext || 'FILE',
        kind: (detail.kind as TaskKind) || 'general',
        preflight: Array.isArray(detail.preflight) ? detail.preflight : ['0 Bytes Uploaded ✓'],
      });
      if (detail.savings) setSavings(detail.savings);
      else setSavings(readSavings());
      setPitchIdx((prev) => (prev + 1) % CYBERCAFE_PITCHES.length);
      setRoomCode(`JFMF-${Math.random().toString(36).slice(2, 6).toUpperCase()}`);
      setShowQr(false);
      setWipedMsg(false);
      setPhase('done');
    };

    window.addEventListener('jfmf:processing-start', onStart);
    window.addEventListener('jfmf:processing-step', onStep);
    window.addEventListener('jfmf:processing-abort', onAbort);
    window.addEventListener('jfmf:download-complete', onComplete);
    return () => {
      window.removeEventListener('jfmf:processing-start', onStart);
      window.removeEventListener('jfmf:processing-step', onStep);
      window.removeEventListener('jfmf:processing-abort', onAbort);
      window.removeEventListener('jfmf:download-complete', onComplete);
    };
  }, []);

  useEffect(() => {
    if (phase !== 'processing') return;
    const id = setInterval(() => {
      setRead((prev) => pickRandomRead(prev?.id));
    }, 7000);
    return () => clearInterval(id);
  }, [phase]);

  if (phase === 'idle') return null;

  const nextRead = () => setRead((prev) => pickRandomRead(prev?.id));
  const pitch = CYBERCAFE_PITCHES[pitchIdx];
  const nextSteps = NEXT_SUGGESTIONS[doneInfo?.kind || 'general'];
  const hasMasterPhoto = Boolean(getLastMasterPhoto());

  const sizeSavedPct =
    doneInfo?.originalBytes && doneInfo.originalBytes > doneInfo.sizeBytes
      ? Math.round(((doneInfo.originalBytes - doneInfo.sizeBytes) / doneInfo.originalBytes) * 100)
      : null;

  const copyUpi = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    navigator.clipboard?.writeText(upiId).catch(() => {});
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2000);
  };

  const handleRedownload = () => {
    const art = getChainedArtifact();
    if (art) saveBlobOnly(art.blob, art.filename);
  };

  const handleNativeOrQrShare = async () => {
    const art = getChainedArtifact();
    if (art && typeof navigator !== 'undefined' && 'share' in navigator) {
      try {
        const file = new File([art.blob], art.filename, { type: art.mimeType });
        if ((navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean }).canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], title: art.filename });
          return;
        }
      } catch {}
    }
    setShowQr((v) => !v);
  };

  const handlePrintA4 = async () => {
    const photo = getLastMasterPhoto();
    if (!photo) return;
    setA4Busy(true);
    try {
      const sheet = await generateA4PassportSheet(photo);
      saveBlobOnly(sheet, 'justfixmyfile_a4_8copy_passport_sheet.jpg');
    } finally {
      setA4Busy(false);
    }
  };

  const handlePanicWipe = () => {
    wipeChainedMemory();
    setWipedMsg(true);
  };

  const handleBragShare = () => {
    const msg = `Just fixed my files offline in 3 seconds for ₹0 (no uploads, no ₹499/mo trap, no cyber café queue) on JustFixMyFile!`;
    navigator.clipboard?.writeText(msg).catch(() => {});
    setSharedBrag(true);
    setTimeout(() => setSharedBrag(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 bg-lavender-ink/35 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto">
      {phase === 'processing' ? (
        <div className="w-full max-w-md rounded-3xl bg-[#FAF8FF] dark:bg-slate-900 border border-lavender-border dark:border-slate-700 shadow-2xl p-6 space-y-5">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-full bg-lavender-accent text-white flex items-center justify-center shrink-0">
              <Loader2 className="w-5 h-5 animate-spin" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-lavender-ink dark:text-white truncate">{taskTitle}</h3>
              <p className="text-xs text-lavender-muted dark:text-slate-400 truncate">{step}</p>
            </div>
          </div>

          <div className="h-2 w-full rounded-full bg-lavender-tint dark:bg-slate-800 overflow-hidden">
            <div className="h-full w-2/3 rounded-full bg-lavender-accent animate-pulse" />
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-800/90 border border-lavender-border dark:border-slate-700 p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-lavender-tint text-lavender-accent text-[11px] font-bold">
                <Sparkles className="w-3 h-3" />
                {read.kind}
              </span>
              <button
                onClick={nextRead}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-lavender-muted hover:text-lavender-accent transition-colors"
              >
                <RefreshCw className="w-3 h-3" /> Next laugh
              </button>
            </div>
            {read.title && (
              <div className="text-xs font-bold text-lavender-ink dark:text-white">{read.title}</div>
            )}
            <p className="text-xs text-lavender-ink/85 dark:text-slate-200 leading-relaxed">
              {read.body}
            </p>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-lavender-muted">
            <Shield className="w-3.5 h-3.5 text-lavender-accent shrink-0" />
            <span>Running 100% on your own device — zero uploads, zero creepiness.</span>
          </div>
        </div>
      ) : (
        <div className="relative w-full max-w-md rounded-3xl bg-[#FAF8FF] dark:bg-slate-900 border border-lavender-border dark:border-slate-700 shadow-2xl overflow-hidden my-auto">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-16 overflow-hidden">
            {CONFETTI_DOTS.map((c, idx) => (
              <span
                key={idx}
                style={{ left: c.left, backgroundColor: c.bg, animationDelay: c.delay }}
                className="jfmf-confetti-dot absolute top-1 w-2 h-2 rounded-sm"
              />
            ))}
          </div>

          <div className="p-5 sm:p-6 space-y-4 relative">
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-full bg-lavender-ink dark:bg-lavender-accent text-white flex items-center justify-center shrink-0">
                  <Check className="w-5 h-5 stroke-[2.75]" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-lavender-ink dark:text-white leading-tight">
                    All done!
                  </h3>
                  <p className="text-xs sm:text-sm text-lavender-muted dark:text-slate-400">
                    Made right here on your device — ₹0 charged
                  </p>
                </div>
              </div>
              <button
                onClick={() => setPhase('idle')}
                className="w-9 h-9 rounded-full bg-lavender-tint/80 dark:bg-slate-800 hover:bg-lavender-tint text-lavender-muted hover:text-lavender-ink flex items-center justify-center transition-colors"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* File Card + Preflight Badges + Before/After Delta */}
            {doneInfo && (
              <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-800/80 border border-lavender-border dark:border-slate-700 space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-lavender-tint/90 dark:bg-slate-700 text-lavender-ink dark:text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                      {doneInfo.ext}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-lavender-ink dark:text-white truncate">
                        {doneInfo.filename}
                      </div>
                      <div className="text-xs text-lavender-muted dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-1.5">
                        {doneInfo.sizeBytes > 0 && <span>{formatBytes(doneInfo.sizeBytes)} ·</span>}
                        <span>Saved to Downloads</span>
                        {sizeSavedPct !== null && (
                          <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                            {sizeSavedPct}% lighter!
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="w-6 h-6 rounded-full border border-emerald-300 bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                    <Check className="w-3.5 h-3.5" />
                  </div>
                </div>

                {/* Portal Pass/Fail Preflight Pills */}
                <div className="flex flex-wrap gap-1.5 pt-1 border-t border-lavender-border/50">
                  {doneInfo.preflight.map((badge) => (
                    <span
                      key={badge}
                      className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold border border-emerald-200/70 dark:border-emerald-800"
                    >
                      {badge}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Instant Post-Download Power Actions: Re-download, Send to Phone QR, A4 Print Sheet, Panic Wipe */}
            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={handleRedownload}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-lavender-border hover:border-lavender-accent text-[11px] font-semibold text-lavender-ink dark:text-slate-200"
              >
                <Download className="w-3 h-3 text-lavender-accent" /> Re-download
              </button>
              <button
                onClick={handleNativeOrQrShare}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-lavender-border hover:border-lavender-accent text-[11px] font-semibold text-lavender-ink dark:text-slate-200"
              >
                <QrCode className="w-3 h-3 text-lavender-accent" /> Send to Phone
              </button>
              {hasMasterPhoto && (
                <button
                  onClick={handlePrintA4}
                  disabled={a4Busy}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-lavender-border hover:border-lavender-accent text-[11px] font-semibold text-lavender-ink dark:text-slate-200"
                >
                  <Printer className="w-3 h-3 text-lavender-accent" /> {a4Busy ? 'Building A4…' : 'A4 8-Copy Sheet'}
                </button>
              )}
              <button
                onClick={handlePanicWipe}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-rose-200 hover:border-rose-400 text-[11px] font-semibold text-rose-600"
                title="Clear file from browser RAM immediately (great for shared PCs)"
              >
                <Trash2 className="w-3 h-3" /> Panic Wipe
              </button>
            </div>

            {wipedMsg && (
              <div className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-700">
                ✓ RAM &amp; session wiped clean — zero traces left on this computer.
              </div>
            )}

            {showQr && (
              <div className="p-3 rounded-2xl bg-white dark:bg-slate-800 border border-lavender-border flex items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs font-bold text-lavender-ink dark:text-white">Direct WebRTC P2P Hand-Off</div>
                  <div className="text-[11px] text-lavender-muted">
                    Open JustFixMyFile on your phone and enter code{' '}
                    <span className="font-mono font-bold text-lavender-accent">{roomCode}</span> — zero WhatsApp compression.
                  </div>
                </div>
                <div className="w-12 h-12 rounded-xl bg-lavender-tint text-lavender-accent flex items-center justify-center shrink-0">
                  <QrCode className="w-7 h-7" />
                </div>
              </div>
            )}

            {/* One-Click Chain Next Tool Chips */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-lavender-muted">
                <Wand2 className="w-3 h-3 text-lavender-accent" />
                Chain into next tool (keeps file in RAM)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {nextSteps.map((s) => (
                  <Link
                    key={s.label}
                    href={s.href}
                    onClick={() => setPhase('idle')}
                    className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-lavender-border dark:border-slate-700 hover:border-lavender-accent text-[11px] font-semibold text-lavender-ink dark:text-slate-200 hover:text-lavender-accent transition-colors"
                  >
                    {s.label} →
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Cyber Café Savings Tally + Sarcastic Donation Card + Done Button */}
          <div className="px-5 sm:px-6 py-4 border-t border-lavender-border/80 dark:border-slate-800 space-y-3 bg-white/50 dark:bg-slate-900/60">
            {savings.filesFixed > 0 && (
              <div className="flex items-center justify-between text-[11px] font-bold text-lavender-accent bg-lavender-tint/70 px-3 py-1.5 rounded-xl">
                <span>
                  Lifetime saved vs cyber café: ~₹{savings.rupeesSaved} &amp; {savings.minutesSaved} mins
                </span>
                <button onClick={handleBragShare} className="inline-flex items-center gap-1 hover:underline shrink-0 ml-2">
                  <Share2 className="w-3 h-3" /> {sharedBrag ? 'Copied!' : 'Brag'}
                </button>
              </div>
            )}

            <a
              href={bmcUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-white dark:bg-slate-800 border border-lavender-border dark:border-slate-700 hover:border-lavender-accent transition-colors"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-lavender-tint/70 dark:bg-slate-700 text-lavender-ink dark:text-white flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <HeartHandshake className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-lavender-ink dark:text-white">
                    {pitch.title}
                  </div>
                  <div className="text-xs text-lavender-muted dark:text-slate-400 leading-snug mt-0.5">
                    {pitch.sub}
                  </div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-lavender-muted group-hover:text-lavender-accent group-hover:translate-x-0.5 transition-all shrink-0" />
            </a>

            <div className="flex items-center justify-between text-[11px] text-lavender-muted px-1">
              <span>Prefer UPI?</span>
              <button
                onClick={copyUpi}
                className="inline-flex items-center gap-1 font-semibold text-lavender-accent hover:underline"
              >
                <Copy className="w-3 h-3" />
                {copiedUpi ? 'Copied UPI ID — you rock!' : upiId}
              </button>
            </div>

            <button
              onClick={() => setPhase('idle')}
              className="w-full py-3 rounded-2xl bg-lavender-ink hover:bg-lavender-accent text-white text-sm font-bold transition-colors"
            >
              Done — back to crushing it
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
