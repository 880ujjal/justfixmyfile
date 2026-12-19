'use client';

import { useState } from 'react';
import { Check, Plus, Download, Upload, Printer } from 'lucide-react';
import { EXAMS_REGISTRY } from '@/data/exams-registry';
import { buildMultiExamPacketZip, loadImageElement } from '@/lib/exam-engine';
import { abortProcessingModal, startProcessingModal, triggerDownload } from '@/lib/download';
import { setLastMasterPhoto } from '@/lib/chain-store';
import { generateA4PassportSheet } from '@/lib/a4-sheet';

export function MultiExamWidget() {
  const [selectedIds, setSelectedIds] = useState<string[]>([
    'nta-neet-ug',
    'nta-jee-main',
    'nta-cuet-ug',
    'upsc-cse',
  ]);
  const [photoImg, setPhotoImg] = useState<HTMLImageElement | undefined>();
  const [sigImg, setSigImg] = useState<HTMLImageElement | undefined>();
  const [photoName, setPhotoName] = useState('');
  const [sigName, setSigName] = useState('');
  const [busy, setBusy] = useState(false);

  const toggleExam = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const quickExams = EXAMS_REGISTRY.slice(0, 12);

  const handleGenerate = async () => {
    if (!selectedIds.length || (!photoImg && !sigImg)) return;
    setBusy(true);
    const chosen = EXAMS_REGISTRY.filter((e) => selectedIds.includes(e.id));
    startProcessingModal(
      `Building ${chosen.length}-Exam ZIP`,
      'Negotiating with picky 20 KB portal limits locally…',
      'exam'
    );
    try {
      const zip = await buildMultiExamPacketZip(chosen, { photo: photoImg, signature: sigImg });
      triggerDownload(zip, `justfixmyfile_${chosen.length}_exams_packet.zip`, `${chosen.length}-Exam ZIP`, {
        kind: 'exam',
        estimatedRupees: chosen.length * 40,
        estimatedMinutes: chosen.length * 10,
        preflight: [
          `${chosen.length} Exams Packed ✓`,
          'Exact KB Rules ✓',
          'RGB JPEG Safe ✓',
          '0 Bytes Uploaded ✓',
        ],
      });
    } catch {
      abortProcessingModal();
    } finally {
      setBusy(false);
    }
  };

  const handleA4Sheet = async () => {
    if (!photoImg) return;
    setBusy(true);
    startProcessingModal('Building A4 8-Copy Print Sheet', 'Tiling 8× 3.5×4.5 cm photos at 300 DPI…', 'exam');
    try {
      const sheet = await generateA4PassportSheet(photoImg);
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

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-lavender-border dark:border-slate-700 p-5 space-y-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-lavender-ink dark:text-white">
            Multi-Exam Quick Packet (Stop Saving 47 Copies of One Photo)
          </h2>
          <p className="text-xs text-lavender-muted">
            Drop your master photo &amp; signature once. We&apos;ll shrink them to every picky portal&apos;s exact KB rule in one tidy ZIP — 100% free.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {photoImg && (
            <button
              disabled={busy}
              onClick={handleA4Sheet}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-lavender-tint hover:bg-purple-200/70 text-lavender-accent text-xs font-semibold transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              A4 8-Copy Sheet
            </button>
          )}
          <button
            disabled={busy || !selectedIds.length || (!photoImg && !sigImg)}
            onClick={handleGenerate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-lavender-accent hover:bg-lavender-accentHover disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            {busy ? 'Bending pixels…' : `Fix ${selectedIds.length} Exams in 1 ZIP (Free)`}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {quickExams.map((exam) => {
          const active = selectedIds.includes(exam.id);
          return (
            <button
              key={exam.id}
              onClick={() => toggleExam(exam.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                active
                  ? 'bg-lavender-tint border-lavender-accent text-lavender-accent'
                  : 'bg-lavender-sidebar border-lavender-border text-lavender-muted hover:border-lavender-accent'
              }`}
            >
              {active ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              {exam.shortName}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-lavender-border/60">
        <label className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-dashed border-lavender-border hover:border-lavender-accent cursor-pointer text-xs">
          <span className="flex items-center gap-2 font-medium text-lavender-ink truncate">
            <Upload className="w-4 h-4 text-lavender-accent shrink-0" />
            {photoName || 'Drop Master Passport Photo (not a blurry mirror selfie)'}
          </span>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const img = await loadImageElement(f);
              setPhotoImg(img);
              setLastMasterPhoto(img);
              setPhotoName(f.name);
            }}
          />
        </label>

        <label className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-dashed border-lavender-border hover:border-lavender-accent cursor-pointer text-xs">
          <span className="flex items-center gap-2 font-medium text-lavender-ink truncate">
            <Upload className="w-4 h-4 text-lavender-accent shrink-0" />
            {sigName || 'Drop Master Signature (white paper, black ink)'}
          </span>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              setSigImg(await loadImageElement(f));
              setSigName(f.name);
            }}
          />
        </label>
      </div>
    </div>
  );
}
