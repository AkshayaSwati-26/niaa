# Niaa Boutique: full-stack store
Next.js 14, TypeScript, Tailwind, Framer Motion, GSAP, Lenis, Prisma + PostgreSQL, Razorpay.
## Run locally
`docker compose up -d` (Postgres) | `cp .env.example .env` and fill it | `npm install` | `npx prisma db push` | `npm run seed` | `npm run dev` | `npm test`
Open /admin/login with ADMIN_EMAIL / ADMIN_PASSWORD. Set WhatsApp, address, Instagram and hero text under Settings.
## Deploy (Vercel + Neon/Supabase Postgres)
1. Create a Postgres database; set DATABASE_URL (pooled URL on serverless). Run `npx prisma db push` once, then `npm run seed`.
2. Set every variable in .env.example in the host. Use long random AUTH_SECRET. Cloudinary and Upstash are required in production (uploads are refused without Cloudinary).
3. Razorpay: live keys; webhook https://YOUR-DOMAIN/api/webhooks/razorpay, events payment.captured and order.paid, same secret as RAZORPAY_WEBHOOK_SECRET.
4. Monitor /api/health. Docker self-hosting: `docker build -t niaa .` (needs env at runtime).
## Launch checklist
Real photos and copy | policies page wording | GST rate and GSTIN confirmed with your CA | test-mode order, failed payment, refund | change the seeded admin password | custom domain and HTTPS | back up the database.
The seed creates 24 catalogue products and writes three local SVG placeholder illustrations per product into `public/placeholders/`. These are layout artwork only; replace them with approved product photographs before launch.
## Notes
Shiprocket booking (admin > Orders > Book Shiprocket) is untested against a live account: book one test shipment first. City/state are guessed from the free-text address, so check them in Shiprocket.
Reviews: verified buyers only, held for approval in admin. Password reset links are emailed (needs RESEND_API_KEY and SITE_URL).
## Automation
`/api/cron/maintenance` (daily, vercel.json; set CRON_SECRET) emails shoppers who started checkout but did not pay (once) and syncs courier status. Courier sync is untested against a live Shiprocket account. Unpaid orders are never auto-cancelled so late payments still match.
## Language
EN | Tamil toggle covers navigation, bag and key buttons only; Tamil strings need native review. Other pages are English.
## Tests
`npm test` (unit) | `npm run smoke` (API checks against a running server) | `npm run e2e` (Playwright, needs `npm i -D @playwright/test` and `npx playwright install chromium`; not run yet).
## Not built
Full Tamil translation, video upload (paste a hosted video URL), multi-image-per-variant, and a performance audit on real devices.

Visual ornaments: /public/ornaments/kolam-corner.svg is a decorative placeholder and can be replaced with final sikku kolam artwork without code changes. Newsletter capture is visual only until a sign-up endpoint is added.
