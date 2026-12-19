'use client';

import { useState } from 'react';
import { Search } from 'lucide-react';
import { FeaturedSponsorsRow, HeroSponsorStack, SponsorBookingModal } from '@/components/SponsorSlots';
import { MultiExamWidget } from '@/components/MultiExamWidget';
import { CuteDockGrid } from '@/components/CuteDockGrid';
import { RoastBanner } from '@/components/RoastBanner';
import { TOOLS_CATALOG } from '@/data/tools-catalog';

const START_WITH_IDS = [
  'pdf-merge',
  'pdf-compress',
  'pdf-split',
  'pdf-invert',
  'pdf-img2pdf',
  'pdf-pdf2img',
  'pdf-rotate',
  'exams-hub',
  'media-image',
  'exams-upsc',
  'exams-defence',
  'exams-a4',
];

const START_WITH_DOCKS = START_WITH_IDS.map((id) => TOOLS_CATALOG.find((t) => t.id === id)!).filter(Boolean);

export default function DashboardPage() {
  const [modalSlot, setModalSlot] = useState<'hero' | 'featured' | null>(null);

  return (
    <div className="space-y-7">
      {/* Hero + Right 4-Slot Sponsor Stack (exact ihatepdf.cv layout) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-4">
          <h1 className="text-3xl lg:text-[40px] font-extrabold tracking-tight leading-[1.12] text-lavender-ink dark:text-white">
            Free Online File &amp; PDF Tools
            <br />
            Without Watermark
          </h1>
          <p className="text-sm text-lavender-muted dark:text-slate-300 max-w-xl leading-relaxed">
            Edit, merge, split, compress, and convert PDFs, images, audio &amp; Indian exam documents instantly in your browser.{' '}
            <strong className="text-lavender-ink dark:text-white">
              100% free, no watermark, no sign-up required
            </strong>{' '}
            — your files never leave your device. Works offline.
          </p>

          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('jfmf:open-search'))}
            className="w-full max-w-xl flex items-center justify-between px-4 py-3 rounded-2xl bg-white dark:bg-slate-900 border border-lavender-border dark:border-slate-700 text-sm text-lavender-muted shadow-xs hover:border-lavender-accent hover:shadow-md transition-all text-left"
          >
            <span className="flex items-center gap-2.5 truncate">
              <Search className="w-4 h-4 text-lavender-accent shrink-0" />
              Search Tools (Merge PDF, Compress, NEET, UPSC, Image Converter…)
            </span>
            <kbd className="px-2 py-0.5 text-xs bg-lavender-sidebar dark:bg-slate-800 border border-lavender-border dark:border-slate-700 rounded shrink-0 ml-2">
              Ctrl K
            </kbd>
          </button>
        </div>

        <div className="lg:col-span-4">
          <HeroSponsorStack onBook={() => setModalSlot('hero')} />
        </div>
      </div>

      {/* Featured Sponsors Horizontal Row */}
      <FeaturedSponsorsRow onBook={() => setModalSlot('featured')} />

      {/* Start with — Cute Horizontal Pill-Card Docks */}
      <CuteDockGrid title="Start with" items={START_WITH_DOCKS} />

      {/* Homescreen Multi-Exam Quick Packet (All 6 Document Types) */}
      <MultiExamWidget />

      {/* Competitor-Roast & Airplane-Mode Dare Section */}
      <RoastBanner />

      <SponsorBookingModal
        open={modalSlot !== null}
        defaultSlot={modalSlot || 'hero'}
        onClose={() => setModalSlot(null)}
      />
    </div>
  );
}
