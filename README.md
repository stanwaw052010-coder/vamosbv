# Vamos — tennis & padel store

Online store for tennis and padel equipment, built for Belgium and the rest of Europe. It includes the storefront in five languages (NL · EN · DE · FR · RU), checkout with a payment layer, customer accounts and a working admin panel.

> **Demo mode is on by default.** The catalogue, brands, prices and stock are illustrative and the payment page is a simulator. No money moves until you configure Stripe and switch demo mode off (see [Going live](#going-live)).

---

## Quick start

Requirements: **Node.js 22** (LTS), npm. No external database is needed: the store uses SQLite.

```bash
npm install
cp .env.example .env.local     # then edit values
npm run setup                  # creates the database, seeds settings, the first admin and the demo catalogue
npm run dev                    # http://localhost:3000
```

- Storefront: <http://localhost:3000> (redirects to `/en`, or to `/nl`, `/de`, `/fr`, `/ru` based on the browser)
- Admin: <http://localhost:3000/admin>. Sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env.local`.
  Default `admin@store.local` / `ChangeMe-2027!`. **Change it.**

Production build:

```bash
npm run build
npm start                      # serves on port 3000 (use PORT=8080 npm start to change)
```

### Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / server |
| `npm run typecheck` | Generates route types and runs `tsc` |
| `npm run setup` | `db:migrate` + `db:seed` |
| `npm run db:migrate` | Applies SQL migrations in `drizzle/` (also applied automatically on first connection) |
| `npm run db:seed` | Settings, first admin, demo catalogue (skips the catalogue if products already exist) |
| `npm run db:seed -- --empty` | Settings and admin only: start with an empty catalogue |
| `npm run db:reset` | **Deletes** the database and seeds it again (`-- --empty` for a clean store) |
| `npm run db:generate` | Generates a new migration after changing `src/lib/db/schema.ts` |
| `npx tsx scripts/og-image.ts` | Regenerates `public/brand/og.png` (social preview image) from the logo |

---

## Environment variables

All secrets are read on the server only. None are exposed to the browser (only `NEXT_PUBLIC_*` values are public).

| Variable | Required | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | yes | Public URL, e.g. `https://www.example.be`. Used for SEO, sitemap, emails and payment return URLs. |
| `NEXT_PUBLIC_DEMO_MODE` | yes | `true` shows demo banners and blocks indexing (`robots.txt: Disallow: /`). Set to `false` in production. |
| `DATABASE_PATH` | no | SQLite file. Default `./data/store.db`. |
| `UPLOADS_DIR` | no | Folder for uploaded photos. Default `./storage/uploads`. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | first seed | First admin account. Set before `npm run setup`. |
| `PAYMENT_PROVIDER` | yes | `demo` (simulator) or `stripe`. |
| `STRIPE_SECRET_KEY` | for Stripe | `sk_test_…` or `sk_live_…` |
| `STRIPE_WEBHOOK_SECRET` | for Stripe | `whsec_…` of the webhook endpoint (see below) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM` | for email | Without SMTP, emails are not sent; they are only recorded in **Admin → Email log**. |
| `STORE_NOTIFICATIONS_EMAIL` | no | Receives "new order" and contact-form alerts. Falls back to the store email in Settings. |
| `INSTAGRAM_ACCESS_TOKEN` | no | Instagram API (with Instagram Login) token for the homepage feed. Without it the section shows catalogue imagery and a link to the profile, never fake posts. |
| `DHL_API_KEY` | no | DHL Location Finder API: real DHL ServicePoints at checkout. Without it, labelled demo points are shown. |
| `BPOST_API_KEY` | no | Reserved. The bpost point lookup is **not implemented** yet; leave it empty. |

---

## Payments

- **Demo** (`PAYMENT_PROVIDER=demo`): after "Place order" the customer reaches a test page with *Simulate successful payment* / *Simulate failed payment*. Orders are real database records marked as demo; nothing is charged.
- **Stripe** (`PAYMENT_PROVIDER=stripe`): Stripe Checkout (hosted). Card, Bancontact, Apple Pay and Google Pay are switched on in the Stripe Dashboard → *Settings → Payment methods* (Apple Pay also needs the domain verified there).

How an order is confirmed:
1. Checkout re-prices the cart on the server (client prices are never trusted), checks stock and creates the order as **Awaiting payment**.
2. Only the payment provider's confirmation marks it **Paid**: the Stripe webhook, the demo simulator, or a manual *Mark as paid* in admin with a payment reference. At that point stock is deducted and the confirmation email is sent.
3. Failed or expired payments keep the order unpaid, and the customer can retry.

**Stripe webhook:** add an endpoint `https://<your-domain>/api/webhooks/stripe` with the events
`checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed` and `checkout.session.expired`. Copy its signing secret into `STRIPE_WEBHOOK_SECRET`.
Local testing: `stripe listen --forward-to localhost:3000/api/webhooks/stripe`.

---

## Admin panel (`/admin`)

Roles: **customer** (storefront only), **staff** (everything except settings and users) and **admin**.

| Section | What it does |
|---|---|
| Dashboard | Sales KPIs, recent orders, low stock, go-live checklist |
| Orders | Filter and search; status changes (with customer email); tracking numbers; internal notes; manual payment; cancel/refund with restock |
| Products | Create and edit in 5 languages; variants (size/grip/colour) with SKU, price, compare-at price and stock; specs; photo upload (auto WebP, optional white 4:5 canvas); draft/active/archived; bulk actions |
| Inventory | Stock per variant, low-stock filter |
| Categories / Brands | Tree, translations, ordering |
| Reviews | Moderation (reviews are published only after approval) |
| Messages | Contact-form inbox |
| Journal | Blog posts in 5 languages (Markdown) |
| Email log | Every email the store sent or attempted, with preview |
| Reports | Revenue by month, top products, orders by country |
| Settings *(admin)* | Store details (legal name, VAT, address…), shipping zones and rates, free-shipping threshold, returns/terms/privacy texts |
| Users *(admin)* | Roles, create staff accounts |

Uploaded images are stored in `storage/uploads/` and served at `/uploads/…`.

---

## Deployment

The app needs a **Node.js server with a persistent disk**, because the SQLite database and uploaded photos are files. Good fits: a VPS (Hetzner, OVH, DigitalOcean) behind Nginx/Caddy, Render or Railway with a volume, Fly.io with a volume, or Docker.
Paths can be changed with `DATABASE_PATH` and `UPLOADS_DIR` (e.g. to a mounted volume).

### Vercel (preview only)

Vercel has no persistent disk: only `/tmp` is writable, it belongs to one server instance and is wiped when that instance stops. On Vercel (`VERCEL` is set) the store therefore runs as a **self-resetting preview**:
- each new server instance creates its own database in `/tmp/vamos/` and fills it with the demo catalogue;
- orders, accounts, admin changes and uploaded photos last only as long as that instance, and are not shared between instances;
- real payments are switched off (Stripe keys are ignored) and the admin shows a "Preview hosting" warning.

This is good for showing the design and the flows. Do **not** run the live store there. A live store on Vercel would first need a hosted database (e.g. Turso or Postgres) and object storage for photos (e.g. Vercel Blob), which is a code change.

Persist and back up:
- `data/store.db` (plus `-wal`/`-shm` while running). For a consistent online backup run `sqlite3 data/store.db ".backup backup.db"`.
- `storage/uploads/`

Run a single instance: the login rate limiter is in-memory.

---

## Going live

1. Settings: fill in **Admin → Settings**: legal name, VAT number, address, email and phone, shipping rates per zone and the free-shipping threshold (tick *confirmed*), returns policy, terms, privacy policy.
2. Catalogue: start with `npm run db:reset -- --empty` (or archive the demo products), then add real brands, categories and products with real photos.
3. Payments: set `PAYMENT_PROVIDER=stripe` with live keys and the webhook (above). Run one real low-value test purchase and refund it.
4. Email: configure SMTP (e.g. Postmark, Brevo, Mailgun, Amazon SES) and verify SPF/DKIM for the sender domain.
5. Domain: set `NEXT_PUBLIC_SITE_URL` to the real domain and `NEXT_PUBLIC_DEMO_MODE=false`, then rebuild (`npm run build`).
6. Admin account: change the default password, or create your own admin and remove the default one. The default password is public in this repository: with `NEXT_PUBLIC_DEMO_MODE=false` the seed refuses to create an admin with it.
7. Search engines: submit `https://<domain>/sitemap.xml` to Google Search Console.

The admin dashboard shows a checklist that tracks most of these steps.

---

## Project structure

```
src/
  app/[locale]/        storefront pages (home, shop, product, cart, checkout, account, content…)
  app/admin/           admin panel (own root layout, English UI)
  app/api/             search, cart pricing, checkout, pickup points, wishlist, Stripe webhook
  app/actions/         server actions (auth, payment, contact, reviews)
  components/          UI by area (layout, catalog, product, cart, checkout, account, admin…)
  lib/db/              Drizzle schema + SQLite connection
  lib/commerce/        pricing, orders, shipping, pickup points
  lib/payments/        demo + Stripe providers
  lib/email/           templates (5 languages) + sender/outbox
  lib/i18n/            locales, dictionaries (en.ts is the source of truth), formatting
  lib/demo/            demo catalogue, copy and journal posts
  lib/renders/         SVG render engine for the demo product illustrations
drizzle/               SQL migrations
scripts/               migrate, seed, reset, og-image
storage/uploads/       uploaded images (not in git)
```

**Translations:** UI strings are in `src/lib/i18n/dictionaries/{en,nl,de,fr,ru}.ts`. `en.ts` defines the shape, so a missing key in another language is a type error (`npm run typecheck`). Product, category and post content is translated per field in the admin.

**Design tokens** (colours, fonts, easing) are in `src/app/globals.css` under `@theme`. Per the brief, the palette deliberately contains **no black**: the darkest colour is deep court green `#12241a`.

---

## Known limitations

- The bpost pick-up point lookup is a stub (demo points) until bpost partner API access is available. The DHL lookup works with `DHL_API_KEY`.
- Shipping costs come from the rate table in Settings, not from live carrier quotes, and labels are not generated (no carrier contract API yet).
- The admin UI is English only (the storefront and emails are in 5 languages).
- The rate limiter is in-memory, so run a single instance.
- There is no self-service GDPR data export or delete yet. Handle these requests manually through the database.
- VAT uses one rate, Belgian 21% (`src/config/site.ts`). Cross-border EU B2C sales above the €10,000 OSS threshold need destination-country VAT, which is not computed yet.
- Demo brands (Aurelle, Kinetik, …) are fictional and their products are generated illustrations, not real products.
