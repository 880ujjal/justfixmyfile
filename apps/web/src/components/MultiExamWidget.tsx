'use client';

import { useState } from 'react';
import { Check, Plus, Download, Upload, Printer, FileText, X, ChevronDown, ChevronUp } from 'lucide-react';
import { EXAMS_REGISTRY } from '@/data/exams-registry';
import { buildMultiExamPacketZip, loadImageElement } from '@/lib/exam-engine';
import { abortProcessingModal, startProcessingModal, triggerDownload } from '@/lib/download';
import { setLastMasterPhoto } from '@/lib/chain-store';
import { generateA4PassportSheet } from '@/lib/a4-sheet';

interface SlotState {
  img?: HTMLImageElement;
  file?: File;
  name: string;
}

export function MultiExamWidget() {
  const [selectedIds, setSelectedIds] = useState<string[]>([
    'nta-neet-ug',
    'nta-jee-main',
    'nta-cuet-ug',
    'upsc-cse',
  ]);
  const [showAllExams, setShowAllExams] = useState(false);

  const [photo, setPhoto] = useState<SlotState>({ name: '' });
  const [postcard, setPostcard] = useState<SlotState>({ name: '' });
  const [signature, setSignature] = useState<SlotState>({ name: '' });
  const [thumb, setThumb] = useState<SlotState>({ name: '' });
  const [declaration, setDeclaration] = useState<SlotState>({ name: '' });
  const [certificate, setCertificate] = useState<SlotState>({ name: '' });

  const [stampName, setStampName] = useState('');
  const [stampDate, setStampDate] = useState('');
  const [slateMode, setSlateMode] = useState<'none' | 'white' | 'black-slate'>('none');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const toggleExam = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const visibleExams = showAllExams ? EXAMS_REGISTRY : EXAMS_REGISTRY.slice(0, 12);

  const hasAnyUpload = Boolean(
    photo.img || postcard.img || signature.img || thumb.img || declaration.img || certificate.file
  );

  const handleGenerate = async () => {
    if (!selectedIds.length || !hasAnyUpload) return;
    setBusy(true);
    setErrorMsg('');
    const chosen = EXAMS_REGISTRY.filter((e) => selectedIds.includes(e.id));
    startProcessingModal(
      `Building ${chosen.length}-Exam ZIP`,
      'Resizing photos, signatures, thumbprints & compressing certificate PDFs locally…',
      'exam'
    );
    try {
      const { blob, fileCount } = await buildMultiExamPacketZip(
        chosen,
        {
          photo: photo.img,
          postcard: postcard.img,
          signature: signature.img,
          thumb: thumb.img,
          declaration: declaration.img,
          certificateFile: certificate.file,
        },
        {
          stampName: stampName.trim() || undefined,
          stampDate: stampDate.trim() || undefined,
          slateMode,
        }
      );

      if (fileCount === 0) {
        abortProcessingModal();
        setErrorMsg('None of the selected exams matched the file types you uploaded. Try uploading a photo or signature.');
        return;
      }

      triggerDownload(blob, `justfixmyfile_${chosen.length}_exams_packet.zip`, `${chosen.length}-Exam ZIP`, {
        kind: 'exam',
        estimatedRupees: chosen.length * 40,
        estimatedMinutes: chosen.length * 10,
        preflight: [
          `${fileCount} Files Packed ✓`,
          `${chosen.length} Exams ✓`,
          'Exact KB & DPI ✓',
          '0 Bytes Uploaded ✓',
        ],
      });
    } catch (err) {
      abortProcessingModal();
      setErrorMsg(err instanceof Error ? err.message : 'Failed to build ZIP. Check your uploaded files.');
    } finally {
      setBusy(false);
    }
  };

  const handleA4Sheet = async () => {
    if (!photo.img) return;
    setBusy(true);
    startProcessingModal('Building A4 8-Copy Print Sheet', 'Tiling 8× 3.5×4.5 cm photos at 300 DPI…', 'exam');
    try {
      const sheet = await generateA4PassportSheet(photo.img);
      triggerDownload(sheet, 'justfixmyfile_a4_8copy_passport_sheet.jpg', 'A4 8-Copy Sheet', {
        kind: 'exam',
        estimatedRupees: 90,
        estimatedMinutes: 25,
        preflight: ['300 DPI A4 ✓', '8× 3.5×4.5 cm ✓', 'Scissor Guides ✓'],
      });
    } catch {
      abortProcessingModal();
    } finally {
      setBusy(false);
    }
  };

  const renderImageSlot = (
    label: string,
    hint: string,
    slot: SlotState,
    setter: (s: SlotState) => void,
    isMasterPhoto = false
  ) => (
    <div className="relative flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border border-dashed border-lavender-border dark:border-slate-700 hover:border-lavender-accent bg-lavender-sidebar/40 dark:bg-slate-950/40 text-xs transition-colors">
      <label className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer">
        <Upload className={`w-4 h-4 shrink-0 ${slot.name ? 'text-emerald-600' : 'text-lavender-accent'}`} />
        <div className="min-w-0">
          <div className="font-semibold text-lavender-ink dark:text-slate-100 truncate">
            {slot.name || label}
          </div>
          <div className="text-[11px] text-lavender-muted dark:text-slate-400 truncate">
            {slot.name ? `${label} ready ✓` : hint}
          </div>
        </div>
        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            const img = await loadImageElement(f);
            if (isMasterPhoto) setLastMasterPhoto(img);
            setter({ img, file: f, name: f.name });
          }}
        />
      </label>
      {slot.name && (
        <button
          type="button"
          onClick={() => setter({ name: '' })}
          className="p-1 rounded-md text-lavender-muted hover:text-rose-600 hover:bg-rose-50"
          aria-label={`Clear ${label}`}
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-lavender-border dark:border-slate-800 p-5 space-y-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-lavender-ink dark:text-white">
            Multi-Exam Quick Packet (Stop Saving 47 Copies of One Photo)
          </h2>
          <p className="text-xs text-lavender-muted dark:text-slate-400">
            Upload your photo, postcard, signature, thumbprint, declaration, or certificate PDF once — get every selected exam&apos;s exact KB/pixel files in 1 ZIP.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {photo.img && (
            <button
              type="button"
              disabled={busy}
              onClick={handleA4Sheet}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-lavender-tint hover:bg-purple-200/70 text-lavender-accent text-xs font-semibold transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              A4 8-Copy Sheet
            </button>
          )}
          <button
            type="button"
            disabled={busy || !selectedIds.length || !hasAnyUpload}
            onClick={handleGenerate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-lavender-accent hover:bg-lavender-accentHover disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 text-white text-xs font-semibold transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            {busy ? 'Building ZIP…' : `Build ${selectedIds.length}-Exam ZIP (Free)`}
          </button>
        </div>
      </div>

      {/* Exam Chips */}
      <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          {visibleExams.map((exam) => {
            const active = selectedIds.includes(exam.id);
            return (
              <button
                key={exam.id}
                type="button"
                onClick={() => toggleExam(exam.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  active
                    ? 'bg-lavender-tint border-lavender-accent text-lavender-accent'
                    : 'bg-lavender-sidebar dark:bg-slate-800 border-lavender-border dark:border-slate-700 text-lavender-muted hover:border-lavender-accent'
                }`}
              >
                {active ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                {exam.shortName}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => setShowAllExams((v) => !v)}
          className="inline-flex items-center gap-1 text-xs font-semibold text-lavender-accent hover:underline"
        >
          {showAllExams ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" /> Show fewer exams
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" /> Show all {EXAMS_REGISTRY.length} exams
            </>
          )}
        </button>
      </div>

      {/* ALL 6 File Upload Slots */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-3 border-t border-lavender-border/60 dark:border-slate-800">
        {renderImageSlot('Passport Photo', '3.5×4.5 cm · auto-resized for all exams', photo, setPhoto, true)}
        {renderImageSlot('Signature', 'White paper · auto-generates UPSC 3× sheet', signature, setSignature)}
        {renderImageSlot('Postcard Photo (4×6)', 'Optional · uses Passport Photo if empty', postcard, setPostcard)}
        {renderImageSlot('Thumb & Fingers', 'Left/Right thumb & fingers impression', thumb, setThumb)}
        {renderImageSlot('Handwritten Declaration', 'IBPS / SBI / RRB declaration scan', declaration, setDeclaration)}

        {/* Certificate PDF or Image Slot */}
        <div className="relative flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border border-dashed border-lavender-border dark:border-slate-700 hover:border-lavender-accent bg-lavender-sidebar/40 dark:bg-slate-950/40 text-xs transition-colors">
          <label className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer">
            <FileText className={`w-4 h-4 shrink-0 ${certificate.name ? 'text-emerald-600' : 'text-lavender-accent'}`} />
            <div className="min-w-0">
              <div className="font-semibold text-lavender-ink dark:text-slate-100 truncate">
                {certificate.name || 'Certificate / ID PDF'}
              </div>
              <div className="text-[11px] text-lavender-muted dark:text-slate-400 truncate">
                {certificate.name ? 'Auto-compressed to portal KB ✓' : 'PDF or Image · Class 10 / Caste / PwD'}
              </div>
            </div>
            <input
              type="file"
              accept="application/pdf,image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setCertificate({ file: f, name: f.name });
              }}
            />
          </label>
          {certificate.name && (
            <button
              type="button"
              onClick={() => setCertificate({ name: '' })}
              className="p-1 rounded-md text-lavender-muted hover:text-rose-600 hover:bg-rose-50"
              aria-label="Clear Certificate"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Optional Name & DOP Stamp Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-lavender-border/60 dark:border-slate-800 text-xs">
        <input
          value={stampName}
          onChange={(e) => setStampName(e.target.value)}
          placeholder="Optional Name on Photo (e.g. UJJAL DAS)"
          className="px-3 py-2 rounded-xl bg-lavender-sidebar/50 dark:bg-slate-950 border border-lavender-border dark:border-slate-700 outline-none focus:border-lavender-accent"
        />
        <input
          value={stampDate}
          onChange={(e) => setStampDate(e.target.value)}
          placeholder="Optional Date of Photo (e.g. DOP: 19-12-2026)"
          className="px-3 py-2 rounded-xl bg-lavender-sidebar/50 dark:bg-slate-950 border border-lavender-border dark:border-slate-700 outline-none focus:border-lavender-accent"
        />
        <select
          value={slateMode}
          onChange={(e) => setSlateMode(e.target.value as 'none' | 'white' | 'black-slate')}
          className="px-3 py-2 rounded-xl bg-lavender-sidebar/50 dark:bg-slate-950 border border-lavender-border dark:border-slate-700 outline-none focus:border-lavender-accent"
        >
          <option value="none">Stamp Style: Auto / None</option>
          <option value="white">White Bar (UPSC / NEET / SSC)</option>
          <option value="black-slate">Black Slate (Defence / Air Force)</option>
        </select>
      </div>

      {errorMsg && (
        <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
          {errorMsg}
        </div>
      )}
    </div>
  );
}
