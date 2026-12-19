export interface ActiveSponsor {
  id: string;
  slot_type: 'hero' | 'featured';
  slot_index: number;
  brand_name: string;
  tagline: string;
  target_url: string;
  logo_url: string;
  expires_at: string;
}

const API_BASE = process.env.NEXT_PUBLIC_SPONSOR_API_URL || '';

export async function fetchActiveSponsors(): Promise<ActiveSponsor[]> {
  if (!API_BASE) return [];
  try {
    const res = await fetch(`${API_BASE}/api/sponsors`, { cache: 'no-store' });
    if (!res.ok) return [];
    const json = await res.json();
    return Array.isArray(json.sponsors) ? json.sponsors : [];
  } catch {
    return [];
  }
}

export async function createSponsorCheckout(payload: {
  slot_type: 'hero' | 'featured';
  duration_days: 7 | 30 | 90;
  brand_name: string;
  tagline: string;
  target_url: string;
  contact_email: string;
  provider: 'razorpay' | 'stripe';
}): Promise<{ checkoutUrl?: string; error?: string }> {
  if (!API_BASE) {
    return { error: 'Configure NEXT_PUBLIC_SPONSOR_API_URL to enable live automated checkout.' };
  }
  const res = await fetch(`${API_BASE}/api/sponsors/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return res.json();
}
