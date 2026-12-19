export interface Env {
  DB: D1Database;
  LOGOS: R2Bucket;
  ALLOWED_ORIGIN: string;
  RAZORPAY_WEBHOOK_SECRET?: string;
  STRIPE_WEBHOOK_SECRET?: string;
}

const BLOCKED_TERMS = ['casino', 'betting', 'gambling', 'porn', 'xxx', 'crypto-doubler', 'phishing'];

function corsHeaders(origin: string) {
  return {
    'Access-Control-Allow-Origin': origin || '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };
}

async function verifyHmacSha256(secret: string, body: string, signatureHex: string): Promise<boolean> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(body));
  const computed = Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return computed === signatureHex;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const headers = corsHeaders(env.ALLOWED_ORIGIN);

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers });
    }

    // 1. Public: list currently active non-expired sponsors
    if (request.method === 'GET' && url.pathname === '/api/sponsors') {
      const { results } = await env.DB.prepare(
        `SELECT id, slot_type, slot_index, brand_name, tagline, target_url, logo_url, expires_at
         FROM sponsor_bookings
         WHERE status = 'active' AND expires_at > datetime('now')
         ORDER BY slot_type, slot_index ASC`
      ).all();
      return Response.json({ sponsors: results }, { headers });
    }

    // 2. Self-serve automated checkout creation (screens text + reserves pending slot)
    if (request.method === 'POST' && url.pathname === '/api/sponsors/checkout') {
      const body = (await request.json()) as Record<string, string | number>;
      const combined = `${body.brand_name || ''} ${body.tagline || ''} ${body.target_url || ''}`.toLowerCase();
      if (BLOCKED_TERMS.some((term) => combined.includes(term))) {
        return Response.json({ error: 'Submission blocked by automated safety filter.' }, { status: 400, headers });
      }

      const id = crypto.randomUUID();
      const slotType = body.slot_type === 'featured' ? 'featured' : 'hero';
      const duration = Number(body.duration_days) || 30;
      const activeCount = await env.DB.prepare(
        `SELECT COUNT(*) as cnt FROM sponsor_bookings WHERE status = 'active' AND slot_type = ? AND expires_at > datetime('now')`
      ).bind(slotType).first<{ cnt: number }>();

      if ((activeCount?.cnt || 0) >= 4) {
        return Response.json({ error: `All 4 ${slotType} slots are currently booked.` }, { status: 409, headers });
      }

      await env.DB.prepare(
        `INSERT INTO sponsor_bookings
         (id, slot_type, slot_index, brand_name, tagline, target_url, logo_url, contact_email, provider, duration_days, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`
      )
        .bind(
          id,
          slotType,
          activeCount?.cnt || 0,
          String(body.brand_name).slice(0, 40),
          String(body.tagline).slice(0, 55),
          String(body.target_url),
          `${url.origin}/api/logos/${id}`,
          String(body.contact_email),
          body.provider === 'stripe' ? 'stripe' : 'razorpay',
          duration
        )
        .run();

      // Wire your Razorpay Payment Link / Stripe Checkout API call here using `id` in metadata/notes
      return Response.json(
        {
          bookingId: id,
          checkoutUrl: `${url.origin}/checkout-demo?booking=${id}`,
        },
        { headers }
      );
    }

    // 3. Automated Razorpay Webhook — verifies signature & publishes slot immediately
    if (request.method === 'POST' && url.pathname === '/api/webhooks/razorpay') {
      const raw = await request.text();
      const sig = request.headers.get('x-razorpay-signature') || '';
      if (!env.RAZORPAY_WEBHOOK_SECRET || !(await verifyHmacSha256(env.RAZORPAY_WEBHOOK_SECRET, raw, sig))) {
        return new Response('Invalid signature', { status: 401 });
      }
      const event = JSON.parse(raw);
      const bookingId = event?.payload?.payment?.entity?.notes?.booking_id;
      if (bookingId) {
        await env.DB.prepare(
          `UPDATE sponsor_bookings
           SET status = 'active',
               starts_at = datetime('now'),
               expires_at = datetime('now', '+' || duration_days || ' days')
           WHERE id = ?`
        ).bind(bookingId).run();
      }
      return Response.json({ ok: true });
    }

    // 4. Serve sponsor logos cached from R2
    if (request.method === 'GET' && url.pathname.startsWith('/api/logos/')) {
      const key = url.pathname.replace('/api/logos/', '');
      const obj = await env.LOGOS.get(key);
      if (!obj) return new Response('Not found', { status: 404 });
      return new Response(obj.body, {
        headers: {
          'Content-Type': obj.httpMetadata?.contentType || 'image/png',
          'Cache-Control': 'public, max-age=86400',
        },
      });
    }

    return new Response('JustFixMyFile API', { status: 404, headers });
  },

  // 5. Cron: automatically expire finished slots so UI flips back to '+ Your logo here'
  async scheduled(_event: ScheduledEvent, env: Env): Promise<void> {
    await env.DB.prepare(
      `UPDATE sponsor_bookings SET status = 'expired' WHERE status = 'active' AND expires_at <= datetime('now')`
    ).run();
  },
};
