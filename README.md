# JustFixMyFile — Zero-Upload PDF, Media & Indian Govt Exam Toolkit

**100% free forever. 0 bytes uploaded. Zero paywalls. Zero watermarks.**

JustFixMyFile unifies three client-side browser engines into one soft-lavender PWA:
1. **Indian Govt Exams Hub** — All 22 NTA exams, UPSC (including Triple-Signature stacker), SSC, Banking (IBPS/SBI/RBI/LIC), GATE 2026, CAT, CLAT, CTET, State PSCs, AFMC, Army/Air Force/Navy, and Police static file upload specs. Includes a **Homescreen Multi-Exam Quick Packet** builder, Min–Max KB band solver, 200 DPI JFIF header patcher, signature cleanup, and white-bar / black-slate Name+Date stamps.
2. **PDF Suite (`pdf-lib` + `pdf.js`)** — Merge, Split, Compress (Target KB), **Invert PDF Colours** (Dark Mode, Print-Safe Light, Sepia, High Contrast, Fast Blend Layer), Watermark, Page Numbers, Metadata, and WebRTC P2P File Share.
3. **Media Converter (Canvas + `ffmpeg.wasm`)** — Bulk image converter with EXIF stripping + 63-format / 973-conversion registry.

Monetization is **100% automated and voluntary**:
- **Self-serve Sponsor Slots** powered by a Cloudflare Worker (`apps/worker`) backed by **Cloudflare D1** + **R2** + **Razorpay / Stripe** webhooks (auto-publishes on payment, auto-expires back to `+ Your logo here` via cron).
- **Voluntary Donations** via a non-blocking post-download **Buy Me a Coffee / UPI** prompt.

## Monorepo Structure
```
justfixmyfile/
├── apps/
│   ├── web/       # Next.js 15 App Router (static export -> Cloudflare Pages)
│   └── worker/    # Cloudflare Worker (D1 + R2 automated sponsor booking & webhooks)
└── README.md
```

## Quick Start (Local Development)

### 1. Run the Cloudflare Worker API
```bash
cd apps/worker
npm install
npx wrangler d1 create justfixmyfile-sponsors
npx wrangler r2 bucket create justfixmyfile-sponsor-logos
# Paste your D1 database_id into apps/worker/wrangler.toml
npx wrangler d1 execute justfixmyfile-sponsors --local --file=./schema.sql
npx wrangler dev
```

### 2. Run the Next.js Frontend
```bash
cd apps/web
npm install
cp .env.example .env.local
npm run dev
```

## Production Deployment (Cloudflare Pages + Workers)

### Deploy Worker
```bash
cd apps/worker
npx wrangler d1 execute justfixmyfile-sponsors --remote --file=./schema.sql
npx wrangler secret put RAZORPAY_KEY_ID
npx wrangler secret put RAZORPAY_KEY_SECRET
npx wrangler secret put RAZORPAY_WEBHOOK_SECRET
npx wrangler secret put STRIPE_SECRET_KEY
npx wrangler secret put STRIPE_WEBHOOK_SECRET
npx wrangler deploy
```

### Deploy Frontend (Cloudflare Pages)
1. Connect your Git repo to **Cloudflare Pages**.
2. Set **Root directory** to `apps/web`, **Build command** to `npm run build`, and **Build output directory** to `out`.
3. Add environment variables:
   - `NEXT_PUBLIC_SPONSOR_API_URL=https://justfixmyfile-api.<your-subdomain>.workers.dev`
   - `NEXT_PUBLIC_BMC_URL=https://buymeacoffee.com/<your-handle>`
   - `NEXT_PUBLIC_UPI_ID=<your-upi>@okaxis`
4. `public/_headers` automatically configures `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp` so multi-threaded `ffmpeg.wasm` runs at full speed.
