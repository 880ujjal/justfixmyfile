'use client';

import Link from 'next/link';
import { useState } from 'react';
import { LayoutGroup, motion } from 'framer-motion';
import { Search } from 'lucide-react';
import { FeaturedSponsorsRow, HeroSponsorStack, SponsorBookingModal } from '@/components/SponsorSlots';
import { MultiExamWidget } from '@/components/MultiExamWidget';
import { CuteDockGrid, CuteDockItem } from '@/components/CuteDockGrid';
import { RoastBanner } from '@/components/RoastBanner';
import { EnvelopeIntro } from '@/components/EnvelopeIntro';

const QUICK_DOCKS: CuteDockItem[] = [
  { id: 'exams', label: 'All Govt Exams', badge: '35+ portals, 0 tears', href: '/exams', icon: 'exams' },
  { id: 'invert', label: 'Invert PDF', badge: 'Save your 2 AM eyes', href: '/pdf/invert', icon: 'invert-pdf' },
  { id: 'media', label: 'Media Converter', badge: '63 formats, 0 cloud', href: '/media', icon: 'media-convert' },
  { id: 'packet', label: 'Multi-Exam ZIP', badge: '1 photo → all portals', href: '/exams', icon: 'multi-packet' },
  { id: 'defence', label: 'Defence & Police', badge: 'Black-slate & white-bar', href: '/exams', icon: 'defence' },
  { id: 'upsc', label: 'UPSC Triple-Sig', badge: '3 signatures, 1 prayer', href: '/exams', icon: 'upsc-sig' },
  { id: 'p2p', label: 'P2P File Share', badge: 'Skip WhatsApp blur', href: '/pdf/invert', icon: 'p2p-share' },
  { id: 'guide', label: 'Exam Size Guide', badge: 'Exact KB & pixel traps', href: '/exams', icon: 'size-guide' },
];

export default function DashboardPage() {
  const [modalSlot, setModalSlot] = useState<'hero' | 'featured' | null>(null);
  const [revealKey, setRevealKey] = useState(0);

  return (
    <LayoutGroup>
      <EnvelopeIntro onReveal={() => setRevealKey((k) => k + 1)} />

      <motion.div
        key={revealKey}
        layoutId="jfmf-dashboard-shell"
        initial={{ opacity: 0, scale: 0.97, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 26 }}
        className="space-y-7"
      >
        {/* Hero + Right 4-Slot Sponsor Stack */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-4">
            <h1 className="text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight text-lavender-ink dark:text-white">
              Just Fix My File
              <br />
              Without a ₹499/mo Surprise
            </h1>
            <p className="text-sm text-lavender-muted dark:text-slate-300 max-w-xl leading-relaxed">
              <strong>100% free forever — zero uploads, zero watermarks, zero creepy servers snooping on your Aadhaar.</strong> Fix PDFs, convert 63 media formats &amp; breeze through Indian exam portals offline with a smile.
            </p>
            <Link
              href="/exams"
              className="jfmf-spring flex items-center justify-between max-w-xl px-4 py-3 rounded-2xl bg-white dark:bg-slate-900 border border-lavender-border dark:border-slate-700 text-sm text-lavender-muted shadow-xs hover:border-lavender-accent hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
            >
              <span className="flex items-center gap-2.5"><Search className="w-4 h-4 text-lavender-accent" /> Search tools before the exam portal times out…</span>
              <kbd className="px-2 py-0.5 text-xs bg-lavender-sidebar border border-lavender-border rounded">Ctrl K</kbd>
            </Link>
          </div>

          <div className="lg:col-span-4">
            <HeroSponsorStack onBook={() => setModalSlot('hero')} />
          </div>
        </div>

        {/* Featured Sponsors Horizontal Row */}
        <FeaturedSponsorsRow onBook={() => setModalSlot('featured')} />

        {/* Cute Horizontal Dock Tiles with Framer Motion spring physics */}
        <CuteDockGrid title="Pick your headache (we'll fix it in seconds)" items={QUICK_DOCKS} />

        {/* Homescreen Multi-Exam Quick Packet Selector */}
        <MultiExamWidget />

        {/* Joyful Competitor-Roast & Airplane-Mode Dare Section */}
        <RoastBanner />

        <SponsorBookingModal
          open={modalSlot !== null}
          defaultSlot={modalSlot || 'hero'}
          onClose={() => setModalSlot(null)}
        />
      </motion.div>
    </LayoutGroup>
  );
}
