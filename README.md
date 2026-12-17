# Masjid-e-Tawheed (Ahle Hadees) — Namaz Timings PWA

Non-scrollable, installable Progressive Web App (PWA) for **Masjid-e-Tawheed (Ahle Hadees), Labbipet, Vijayawada - 10** with:
- Exact poster-inspired layout (Urdu always visible + instant **EN / తెలుగు** switch, AM/PM timings)
- Push notifications whenever timings are updated
- Passcode-protected `/head` editor (`HEAD_PASSCODE`) — no user accounts required

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Generate VAPID keys for Web Push notifications:
   ```bash
   npm run generate:vapid
   ```
3. Copy `.env.example` to `.env.local` and fill in `HEAD_PASSCODE`, `AUTH_SECRET`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, and `VAPID_PRIVATE_KEY`.
4. Run locally:
   ```bash
   npm run dev
   ```
   - Public board: `http://localhost:3000`
   - Authorized timing editor: `http://localhost:3000/head`
   - JSON timings feed (for future widgets): `http://localhost:3000/api/timings`

## Deploying on Vercel (Free Hobby + Upstash Redis)

1. Push this repo to GitHub and import it in **Vercel**.
2. In your Vercel project → **Storage / Marketplace**, connect **Upstash Redis** (free tier). It automatically sets `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` (or `KV_REST_API_URL` / `KV_REST_API_TOKEN`).
3. In Vercel → **Settings → Environment Variables**, add:
   - `HEAD_PASSCODE` (your chosen admin passcode for `/head`)
   - `AUTH_SECRET` (a random 32+ character string)
   - `NEXT_PUBLIC_VAPID_PUBLIC_KEY` (from `npm run generate:vapid`)
   - `VAPID_PRIVATE_KEY` (from `npm run generate:vapid`)
   - `VAPID_SUBJECT` (e.g. `mailto:your-email@example.com`)
4. Redeploy so the environment variables take effect.
