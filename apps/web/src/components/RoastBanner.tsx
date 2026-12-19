'use client';

import { useEffect, useState } from 'react';
import { Wifi, WifiOff, Sparkles, RefreshCw, ShieldCheck, PartyPopper } from 'lucide-react';

const SITE_ROASTS = [
  'Other "free" PDF sites let you edit for 10 minutes, then hit you with a ₹499/mo paywall the second you click Download. We hand you the file and high-five you.',
  'Nothing says "we respect your privacy" like uploading your Aadhaar and PAN card to a mystery server that promises "deleted in 2 hours, trust us bro." We literally have no upload server.',
  '"You have used 2 of 2 free tasks today. Wait 59:42 or go Pro!" — Why on earth would we ration how many times you use your own laptop?',
  'Other sites make you create an account, verify your email, and pick your "team size" just to merge two 3-page PDFs. Here? Drop, click, done.',
  'No fake "Position #14 in queue — upgrade to skip!" timers. Your browser finishes the job before their spinner even loads.',
  'No giant diagonal "TRIAL WATERMARK" stamped across your face. Your passport photo is already stressful enough.',
  'No 3 fake green "DOWNLOAD NOW" ad buttons playing hide-and-seek with the real button. One button. Real file. Zero traps.',
  '"Your file is 5.2 MB — Free plan limit is 5 MB!" Congrats, every smartphone photo since 2016 is banned. Meanwhile, we only care what your device RAM can handle.',
  'Turn off your Wi-Fi right now and keep using every single tool. Try that on a ₹499/mo cloud PDF site and watch it have an existential crisis.',
];

const HALL_OF_SHAME = [
  {
    label: 'The Download Bait-and-Switch',
    them: 'Lets you edit, then locks Download behind ₹499/mo',
    us: '₹0 forever. Download is always unlocked.',
  },
  {
    label: 'Mystery Cloud Uploads',
    them: 'Sends your Aadhaar & IDs to random servers ("deleted soon™")',
    us: '0 bytes leave your device. Ever.',
  },
  {
    label: 'Artificial Daily Limits',
    them: '2 files/hour, then a 59-minute punishment timer',
    us: 'Unlimited files — go wild.',
  },
  {
    label: 'Forced Sign-Up Walls',
    them: '"Sign up & verify email just to rotate 1 page"',
    us: 'No accounts. No passwords. No spam.',
  },
  {
    label: 'Giant Ugly Watermarks',
    them: 'Stamps "FREE VERSION" across your resume & photo',
    us: 'Crystal-clean files. Zero watermarks.',
  },
  {
    label: 'Fake "Queue" & Slowdowns',
    them: '"Position #14 in queue — upgrade to go faster!"',
    us: 'Instant local speed on your own CPU.',
  },
  {
    label: 'Fake Green Ad Buttons',
    them: '3 sketchy "DOWNLOAD" ads hiding the real link',
    us: 'Clean lavender UI. One honest button.',
  },
  {
    label: 'Wi-Fi Blink = Instant Death',
    them: 'Hostel Wi-Fi drops for 2s → entire upload lost',
    us: 'Works 100% offline. Even in Airplane Mode.',
  },
];

export function RoastBanner() {
  const [roastIdx, setRoastIdx] = useState(0);
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    const sync = () => setIsOffline(!navigator.onLine);
    sync();
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    return () => {
      window.removeEventListener('online', sync);
      window.removeEventListener('offline', sync);
    };
  }, []);

  const nextRoast = () => setRoastIdx((i) => (i + 1) % SITE_ROASTS.length);

  return (
    <section className="rounded-3xl bg-white dark:bg-slate-900 border border-lavender-border dark:border-slate-800 p-5 sm:p-6 shadow-[0_2px_12px_rgba(109,40,217,0.06)] space-y-5">
      {/* Top Joyful Roast Ticker + Live Offline Dare Pill */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-lavender-tint text-lavender-accent text-xs font-extrabold">
            <Sparkles className="w-3.5 h-3.5" />
            Hall of Shame: Why other PDF sites hate us
          </span>
          <button
            onClick={nextRoast}
            className="inline-flex items-center gap-1 text-xs font-semibold text-lavender-muted hover:text-lavender-accent transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Roast another dark pattern
          </button>
        </div>

        <div
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition-colors ${
            isOffline
              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
              : 'bg-[#F5F2FC] text-lavender-ink dark:bg-slate-800 dark:text-slate-200'
          }`}
        >
          {isOffline ? (
            <>
              <PartyPopper className="w-3.5 h-3.5" />
              Wi-Fi OFF &amp; we still work! Take that, cloud SaaS.
            </>
          ) : (
            <>
              <WifiOff className="w-3.5 h-3.5 text-lavender-accent" />
              Airplane-Mode Dare: cut Wi-Fi &amp; test us
            </>
          )}
        </div>
      </div>

      <p className="text-sm sm:text-[15px] font-medium text-lavender-ink dark:text-slate-100 leading-relaxed bg-[#FAF8FF] dark:bg-slate-800/70 border border-lavender-border/70 dark:border-slate-700 rounded-2xl px-4 py-3">
        &ldquo;{SITE_ROASTS[roastIdx]}&rdquo;
      </p>

      {/* Playful 8-Card Us vs. Them Hall of Shame Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {HALL_OF_SHAME.map((row) => (
          <div
            key={row.label}
            className="rounded-2xl bg-[#FAF8FF] dark:bg-slate-800/50 border border-lavender-border/80 dark:border-slate-800 p-3.5 space-y-2 hover:border-lavender-accent/40 transition-colors"
          >
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-lavender-ink dark:text-slate-200">
              {row.label}
            </div>
            <div className="text-xs text-rose-500/90 dark:text-rose-400 line-through decoration-rose-400/70 leading-snug">
              {row.them}
            </div>
            <div className="flex items-start gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400 leading-snug">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{row.us}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2 text-[11px] text-lavender-muted">
        <Wifi className="w-3.5 h-3.5 text-lavender-accent shrink-0" />
        <span>
          Open DevTools → Network tab while converting if you love proof. Watching 0 KB leave your device is pure joy.
        </span>
      </div>
    </section>
  );
}
