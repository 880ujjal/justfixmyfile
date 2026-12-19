CREATE TABLE IF NOT EXISTS sponsor_bookings (
  id TEXT PRIMARY KEY,
  slot_type TEXT NOT NULL CHECK(slot_type IN ('hero', 'featured')),
  slot_index INTEGER NOT NULL,
  brand_name TEXT NOT NULL,
  tagline TEXT NOT NULL,
  target_url TEXT NOT NULL,
  logo_url TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  provider TEXT NOT NULL CHECK(provider IN ('razorpay', 'stripe')),
  provider_order_id TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'active', 'expired', 'rejected')),
  duration_days INTEGER NOT NULL,
  starts_at TEXT,
  expires_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_sponsors_active ON sponsor_bookings(status, slot_type, expires_at);
