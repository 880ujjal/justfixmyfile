'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ShieldCheck, Sparkles, WifiOff, Zap } from 'lucide-react';

type Stage = 'closed' | 'opening' | 'done';

const INTRO_KEY = 'jfmf_intro_seen_v1';

export function EnvelopeIntro({ onReveal }: { onReveal?: () => void }) {
  const [stage, setStage] = useState<Stage>('closed');

  useEffect(() => {
    try {
      if (sessionStorage.getItem(INTRO_KEY) === '1') {
        setStage('done');
      }
    } catch {}

    const replay = () => setStage('closed');
    window.addEventListener('jfmf:replay-intro', replay);
    return () => window.removeEventListener('jfmf:replay-intro', replay);
  }, []);

  const handleOpen = () => {
    if (stage !== 'closed') return;
    setStage('opening');
    setTimeout(() => {
      try {
        sessionStorage.setItem(INTRO_KEY, '1');
      } catch {}
      setStage('done');
      onReveal?.();
    }, 820);
  };

  return (
    <AnimatePresence>
      {stage !== 'done' && (
        <motion.div
          key="envelope-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#F3EFFE]/95 dark:bg-slate-950/95 backdrop-blur-md"
        >
          <div className="w-full max-w-xl" style={{ perspective: 1300 }}>
            <motion.div
              animate={
                stage === 'closed'
                  ? { y: [0, -7, 0] }
                  : { y: 18, scale: 0.96 }
              }
              transition={
                stage === 'closed'
                  ? { duration: 3.6, repeat: Infinity, ease: 'easeInOut' }
                  : { type: 'spring', stiffness: 180, damping: 22 }
              }
              className="relative mx-auto w-full"
            >
              {/* Welcome Letter / Dashboard Preview Card popping out via shared layoutId */}
              <motion.div
                layoutId="jfmf-dashboard-shell"
                animate={
                  stage === 'opening'
                    ? { y: -74, scale: 1.07 }
                    : { y: 0, scale: 1 }
                }
                transition={{ type: 'spring', stiffness: 175, damping: 22 }}
                className="relative z-20 mx-4 sm:mx-6 rounded-3xl bg-white dark:bg-slate-900 border border-lavender-border dark:border-slate-700 shadow-[0_24px_60px_rgba(109,40,217,0.16)] p-6 sm:p-7 space-y-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <img src="/logo.png" alt="JustFixMyFile" className="w-10 h-10 rounded-xl shadow-xs" />
                    <div>
                      <div className="font-extrabold text-base text-lavender-ink dark:text-white leading-none">
                        JustFixMyFile
                      </div>
                      <div className="text-[11px] text-lavender-muted mt-0.5">
                        Special delivery for your sanity
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-lavender-tint text-lavender-accent text-[11px] font-extrabold">
                    <Sparkles className="w-3 h-3" /> ₹0 Forever
                  </span>
                </div>

                <div className="space-y-2">
                  <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-lavender-ink dark:text-white leading-snug">
                    Tired of &ldquo;free&rdquo; PDF sites asking for ₹499/mo right at download?
                  </h2>
                  <p className="text-xs sm:text-sm text-lavender-muted dark:text-slate-300 leading-relaxed">
                    Fix PDFs, convert 63 media formats &amp; resize 35+ Indian exam forms (NTA, UPSC, Defence, Police) right inside your browser. Zero uploads, zero queues, zero cyber café bills.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] font-bold">
                  <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FAF8FF] dark:bg-slate-800 border border-lavender-border/80 text-lavender-ink dark:text-slate-200">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" /> 0 Bytes Uploaded
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FAF8FF] dark:bg-slate-800 border border-lavender-border/80 text-lavender-ink dark:text-slate-200">
                    <WifiOff className="w-4 h-4 text-lavender-accent shrink-0" /> Works Offline
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FAF8FF] dark:bg-slate-800 border border-lavender-border/80 text-lavender-ink dark:text-slate-200">
                    <Zap className="w-4 h-4 text-amber-500 shrink-0" /> 1-Click Exam ZIP
                  </div>
                </div>

                <div className="pt-1 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <span className="text-xs font-medium text-lavender-muted">
                    Ready to ease your work?
                  </span>
                  <motion.button
                    whileHover={{ scale: 1.04, y: -2 }}
                    whileTap={{ scale: 0.96 }}
                    transition={{ type: 'spring', stiffness: 450, damping: 24 }}
                    onClick={handleOpen}
                    className="group w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-lavender-accent hover:bg-lavender-accentHover text-white text-sm font-extrabold shadow-lg shadow-purple-500/25"
                  >
                    Open it &amp; Dive in
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </motion.button>
                </div>
              </motion.div>

              {/* 3D Lavender SVG Envelope Pocket + Animated Top Flap */}
              <motion.div
                animate={stage === 'opening' ? { y: 40, opacity: 0.15 } : { y: 0, opacity: 1 }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="relative -mt-14 pt-16 pb-5 px-6 rounded-b-3xl rounded-t-xl bg-gradient-to-br from-[#DDD2FE] via-[#D2C2FD] to-[#C4B5FD] dark:from-purple-950 dark:to-indigo-950 border border-purple-300/80 dark:border-purple-800 shadow-xl overflow-visible"
              >
                {/* Crisp Diagonal Envelope Fold Lines */}
                <svg
                  viewBox="0 0 600 90"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute inset-x-0 bottom-0 w-full h-20 opacity-45"
                  aria-hidden="true"
                >
                  <path d="M0 90 L300 20 L600 90" fill="none" stroke="#8B5CF6" strokeWidth="1.5" />
                  <path d="M0 0 L240 50 M600 0 L360 50" fill="none" stroke="#A78BFA" strokeWidth="1.2" />
                </svg>

                {/* 3D Hinged Top Flap */}
                <motion.div
                  initial={{ rotateX: 0 }}
                  animate={stage === 'opening' ? { rotateX: -180 } : { rotateX: 0 }}
                  transition={{ type: 'spring', stiffness: 165, damping: 20 }}
                  style={{
                    transformOrigin: 'top center',
                    transformStyle: 'preserve-3d',
                    clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
                  }}
                  className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#EDE9FE] to-[#D8CBFE] dark:from-purple-900 dark:to-purple-950 rounded-t-xl"
                />

                <div className="relative z-10 flex items-center justify-center gap-2 text-[11px] font-bold text-purple-900/80 dark:text-purple-200/85">
                  <span>Sealed locally on your device · No servers harmed</span>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
