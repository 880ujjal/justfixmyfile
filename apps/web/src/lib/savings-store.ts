'use client';

export interface SavingsStats {
  filesFixed: number;
  rupeesSaved: number;
  minutesSaved: number;
}

const KEY = 'jfmf_cybercafe_savings_v1';

const DEFAULT_STATS: SavingsStats = {
  filesFixed: 0,
  rupeesSaved: 0,
  minutesSaved: 0,
};

export function readSavings(): SavingsStats {
  if (typeof window === 'undefined') return DEFAULT_STATS;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_STATS;
    const parsed = JSON.parse(raw);
    return {
      filesFixed: Number(parsed.filesFixed) || 0,
      rupeesSaved: Number(parsed.rupeesSaved) || 0,
      minutesSaved: Number(parsed.minutesSaved) || 0,
    };
  } catch {
    return DEFAULT_STATS;
  }
}

export function recordSavings(rupees: number, minutes: number): SavingsStats {
  const cur = readSavings();
  const next: SavingsStats = {
    filesFixed: cur.filesFixed + 1,
    rupeesSaved: cur.rupeesSaved + rupees,
    minutesSaved: cur.minutesSaved + minutes,
  };
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {}
    window.dispatchEvent(new CustomEvent('jfmf:savings-updated', { detail: next }));
  }
  return next;
}

export function resetSavings() {
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem(KEY);
    } catch {}
    window.dispatchEvent(new CustomEvent('jfmf:savings-updated', { detail: DEFAULT_STATS }));
  }
}
