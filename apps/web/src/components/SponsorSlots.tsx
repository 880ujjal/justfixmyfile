'use client';

import { useEffect, useState } from 'react';
import { Plus, ArrowUpRight, X } from 'lucide-react';
import { ActiveSponsor, createSponsorCheckout, fetchActiveSponsors } from '@/lib/sponsors-api';

interface SponsorModalProps {
  open: boolean;
  defaultSlot: 'hero' | 'featured';
  onClose: () => void;
}

export function SponsorBookingModal({ open, defaultSlot, onClose }: SponsorModalProps) {
  const [slotType, setSlotType] = useState<'hero' | 'featured'>(defaultSlot);
  const [days, setDays] = useState<7 | 30 | 90>(30);
  const [brandName, setBrandName] = useState('');
  const [tagline, setTagline] = useState('');
  const [targetUrl, setTargetUrl] = useState('');
  const [email, setEmail] = useState('');
  const [provider, setProvider] = useState<'razorpay' | 'stripe'>('razorpay');
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => setSlotType(defaultSlot), [defaultSlot]);

  if (!open) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg('Spinning up automated checkout (no human sales rep involved)…');
    const res = await createSponsorCheckout({
      slot_type: slotType,
      duration_days: days,
      brand_name: brandName,
      tagline,
      target_url: targetUrl,
      contact_email: email,
      provider,
    });
    if (res.checkoutUrl) {
      window.location.href = res.checkoutUrl;
    } else {
      setStatusMsg(res.error || 'Checkout refused to cooperate. Check your Worker URL.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-2xl border border-lavender-border dark:border-slate-700 p-5 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-lavender-ink dark:text-white">Self-Serve Sponsor Slot</h2>
            <p className="text-xs text-lavender-muted">Zero &ldquo;let&apos;s hop on a quick 15-min call&rdquo; emails. Pay, auto-publish, auto-expire.</p>
          </div>
          <button onClick={onClose} className="p-1 text-lavender-muted hover:text-lavender-ink">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={submit} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setSlotType('hero')}
              className={`p-2.5 rounded-xl border text-left font-semibold ${
                slotType === 'hero' ? 'border-lavender-accent bg-lavender-tint text-lavender-accent' : 'border-lavender-border'
              }`}
            >
              Hero Stack (Top Right)
            </button>
            <button
              type="button"
              onClick={() => setSlotType('featured')}
              className={`p-2.5 rounded-xl border text-left font-semibold ${
                slotType === 'featured' ? 'border-lavender-accent bg-lavender-tint text-lavender-accent' : 'border-lavender-border'
              }`}
            >
              Featured Row Card
            </button>
          </div>

          <input required value={brandName} onChange={(e) => setBrandName(e.target.value)} placeholder="Brand / Product Name" className="w-full px-3 py-2 rounded-lg border border-lavender-border" />
          <input required maxLength={55} value={tagline} onChange={(e) => setTagline(e.target.value)} placeholder="Short tagline (max 55 chars, no buzzwords please)" className="w-full px-3 py-2 rounded-lg border border-lavender-border" />
          <input required type="url" value={targetUrl} onChange={(e) => setTargetUrl(e.target.value)} placeholder="https://yourproduct.com" className="w-full px-3 py-2 rounded-lg border border-lavender-border" />
          <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Billing email (for auto-receipt & renewal)" className="w-full px-3 py-2 rounded-lg border border-lavender-border" />

          <div className="grid grid-cols-2 gap-2">
            <select value={days} onChange={(e) => setDays(Number(e.target.value) as 7 | 30 | 90)} className="px-3 py-2 rounded-lg border border-lavender-border bg-white">
              <option value={7}>7 Days</option>
              <option value={30}>30 Days</option>
              <option value={90}>90 Days</option>
            </select>
            <select value={provider} onChange={(e) => setProvider(e.target.value as 'razorpay' | 'stripe')} className="px-3 py-2 rounded-lg border border-lavender-border bg-white">
              <option value="razorpay">Razorpay (UPI / INR)</option>
              <option value="stripe">Stripe (Global USD)</option>
            </select>
          </div>

          {statusMsg && <p className="text-lavender-accent font-medium">{statusMsg}</p>}

          <button type="submit" className="w-full py-2.5 rounded-xl bg-lavender-accent hover:bg-lavender-accentHover text-white font-semibold">
            Proceed to Automated Checkout
          </button>
        </form>
      </div>
    </div>
  );
}

export function HeroSponsorStack({ onBook }: { onBook: () => void }) {
  const [sponsors, setSponsors] = useState<ActiveSponsor[]>([]);
  useEffect(() => {
    fetchActiveSponsors().then((list) => setSponsors(list.filter((s) => s.slot_type === 'hero')));
  }, []);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-[11px] text-lavender-muted">
        <span className="font-medium">Sponsored · Keeps us free</span>
        <button onClick={onBook} className="inline-flex items-center gap-0.5 hover:text-lavender-accent">
          Advertise here <ArrowUpRight className="w-3 h-3" />
        </button>
      </div>
      <div className="space-y-2">
        {[0, 1, 2, 3].map((idx) => {
          const item = sponsors[idx];
          if (item) {
            return (
              <a
                key={idx}
                href={item.target_url}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white border border-lavender-border hover:border-lavender-accent transition-colors"
              >
                <img src={item.logo_url} alt={item.brand_name} className="w-7 h-7 rounded-lg object-cover shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-lavender-ink truncate">{item.brand_name}</div>
                  <div className="text-[11px] text-lavender-muted truncate">{item.tagline}</div>
                </div>
              </a>
            );
          }
          return (
            <button
              key={idx}
              onClick={onBook}
              className="w-full flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-dashed border-lavender-border hover:border-lavender-accent text-xs text-lavender-muted hover:text-lavender-accent transition-colors bg-white/40"
            >
              <Plus className="w-3.5 h-3.5" /> Your logo here (no sales call)
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function FeaturedSponsorsRow({ onBook }: { onBook: () => void }) {
  const [sponsors, setSponsors] = useState<ActiveSponsor[]>([]);
  useEffect(() => {
    fetchActiveSponsors().then((list) => setSponsors(list.filter((s) => s.slot_type === 'featured')));
  }, []);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs text-lavender-muted">
        <span className="font-semibold text-lavender-ink">Featured sponsors (the reason there&apos;s no paywall)</span>
        <button onClick={onBook} className="inline-flex items-center gap-0.5 hover:text-lavender-accent">
          Advertise here <ArrowUpRight className="w-3 h-3" />
        </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {[0, 1, 2, 3].map((idx) => {
          const item = sponsors[idx];
          if (item) {
            return (
              <a
                key={idx}
                href={item.target_url}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className="flex items-start gap-3 p-3.5 rounded-xl bg-white border border-lavender-border hover:border-lavender-accent transition-colors"
              >
                <img src={item.logo_url} alt={item.brand_name} className="w-9 h-9 rounded-lg object-cover shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-lavender-ink truncate">{item.brand_name}</div>
                  <div className="text-[11px] text-lavender-muted line-clamp-2 mt-0.5">{item.tagline}</div>
                </div>
              </a>
            );
          }
          return (
            <button
              key={idx}
              onClick={onBook}
              className="flex items-center justify-center gap-1.5 py-5 px-3 rounded-xl border border-dashed border-lavender-border hover:border-lavender-accent text-xs text-lavender-muted hover:text-lavender-accent transition-colors bg-white/40"
            >
              <Plus className="w-3.5 h-3.5" /> Your app here (live in 60s)
            </button>
          );
        })}
      </div>
    </div>
  );
}
