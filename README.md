# Vamos — tennis store & racket stringing

Online tennis store with a racket stringing service, built for Belgium and the rest of Europe. It includes the storefront in five languages (NL · EN · DE · FR · RU), checkout with a payment layer, online stringing bookings, a string finder and a racket quiz, customer accounts and a working admin panel.

> **Demo mode is on by default.** The catalogue, brands, prices and stock are illustrative and the payment page is a simulator. No money moves until you configure Stripe and switch demo mode off (see [Going live](#going-live)).

---

## Quick start

Requirements: **Node.js 22** (LTS), npm. Locally no external database is needed: the store uses an SQLite file. On Vercel it uses a hosted Turso database and Vercel Blob for photos (see [Deployment](#deployment)).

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
| `npm run build` / `npm start` | Production build / server. With `TURSO_DATABASE_URL` set, the build first migrates and seeds the hosted database (`scripts/prepare-db.ts`) |
| `npm run typecheck` | Generates route types and runs `tsc` |
| `npm run setup` | `db:migrate` + `db:seed` |
| `npm run db:migrate` | Applies SQL migrations in `drizzle/` (also applied automatically on first connection to a local file; a Turso database is migrated by the build) |
| `npm run db:seed` | Settings, first admin (while the store has none), the store's own string reels and rackets, and the demo catalogue (once, on an empty store). What was added once is not added again after it was deleted in the admin |
| `npm run db:seed -- --empty` | Settings and admin only: start with an empty catalogue |
| `npm run db:reset` | **Deletes** the local database and seeds it again (`-- --empty` for a clean store). Refuses to run when `TURSO_DATABASE_URL` is set |
| `npm run db:generate` | Generates a new migration after changing `src/lib/db/schema.ts` |
| `npx tsx scripts/og-image.ts` | Regenerates `public/brand/og.png` (social preview image) from the logo |

---

## Environment variables

All secrets are read on the server only. None are exposed to the browser (only `NEXT_PUBLIC_*` values are public).

| Variable | Required | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | yes | Public URL, e.g. `https://www.example.be`. Used for SEO, sitemap, emails and payment return URLs. |
| `NEXT_PUBLIC_DEMO_MODE` | yes | `true` shows demo banners and blocks indexing (`robots.txt: Disallow: /`). Set to `false` in production. |
| `DATABASE_PATH` | no | SQLite file. Default `./data/store.db`. Not used with Turso. |
| `UPLOADS_DIR` | no | Folder for uploaded photos. Default `./storage/uploads`. Not used with Vercel Blob. |
| `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` | on Vercel | Hosted Turso (libSQL) database, e.g. `libsql://vamos-<org>.turso.io`. Added by Vercel → Storage → Turso. Without it, Vercel runs the self-resetting preview. |
| `BLOB_READ_WRITE_TOKEN` | on Vercel | Vercel Blob store (public or private) for photos uploaded in the admin. Added when the store is connected to the project with *Add a read-write token env var* ticked. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | first seed | First admin account, created once while the store has no admin. Set before `npm run setup` or the first Turso deployment. With Turso or demo mode off, the password must be your own, 12+ characters (the default is public). |
| `ADMIN_RESET` | no | Access recovery. Any new value (`1`, then `2`, …) makes the next seed or deployment give `ADMIN_EMAIL` admin access with `ADMIN_PASSWORD` (12+ characters), creating the account if needed and signing out its old sessions. Applied once per value, so it can stay set. |
| `PAYMENT_PROVIDER` | no | `stripe` for online card payment. Empty: orders without online payment on the live store (see Payments). `manual` forces that in development too. |
| `STRIPE_SECRET_KEY` | for Stripe | `sk_test_…` or `sk_live_…` |
| `STRIPE_WEBHOOK_SECRET` | for Stripe | `whsec_…` of the webhook endpoint (see below) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM` | for email | Without SMTP, emails are not sent; they are only recorded in **Admin → Email log** (account confirmation links included). For the store's Gmail: `smtp.gmail.com`, port `465`, user `vamos.bv@gmail.com`, password = a Google **app password** (see `.env.example`). `MAIL_FROM` defaults to `Vamos <SMTP_USER>`. |
| `STORE_NOTIFICATIONS_EMAIL` | no | Receives new-order, stringing and contact-form alerts (reply goes straight to the customer). Falls back to the store email in Settings, `vamos.bv@gmail.com` by default. |
| `INSTAGRAM_ACCESS_TOKEN` | no | Instagram API (with Instagram Login) token for the Instagram feed. The homepage section is **switched off** at the store's request (see *Store focus*); the token is used only if `<Instagram>` is put back on `src/app/[locale]/page.tsx`. Without a token the section shows catalogue imagery and a link to the profile, never fake posts. |
| `DHL_API_KEY` | no | DHL Location Finder API: real DHL ServicePoints at checkout. Without it, labelled demo points are shown. |
| `BPOST_API_KEY` | no | Reserved. The bpost point lookup is **not implemented** yet; leave it empty. |

---

## Payments

- **Without online payment** (live store, Stripe not set up): checkout shows no card choice, only a note that the shop will get in touch to arrange payment; the button reads "Place order". The order is saved as *Awaiting payment*, the customer sees "Order received" and gets an email saying so, and the shop gets an email "awaiting payment" (to `STORE_NOTIFICATIONS_EMAIL` or the store email in Settings). Stock is not taken yet. When the customer has paid (transfer, cash, …), open the order in the admin and press **Mark as paid** with a note on how it was paid: then stock is taken and the customer gets the usual confirmation.
- **Demo** (development, and previews without a database, never on the live store): after "Place order" the customer reaches a test page with *Simulate successful payment* / *Simulate failed payment*. Orders are real database records marked as demo; nothing is charged.
- **Stripe** (`PAYMENT_PROVIDER=stripe`): Stripe Checkout (hosted). Card, Bancontact, Apple Pay and Google Pay are switched on in the Stripe Dashboard → *Settings → Payment methods* (Apple Pay also needs the domain verified there).

How an order is confirmed:
1. Checkout re-prices the cart on the server (client prices are never trusted), checks stock and creates the order as **Awaiting payment**.
2. Only the payment provider's confirmation marks it **Paid**: the Stripe webhook, the demo simulator, or a manual *Mark as paid* in admin with a payment reference. At that point stock is deducted and the confirmation email is sent.
3. Failed or expired payments keep the order unpaid, and the customer can retry.

**Stripe webhook:** add an endpoint `https://<your-domain>/api/webhooks/stripe` with the events
`checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed` and `checkout.session.expired`. Copy its signing secret into `STRIPE_WEBHOOK_SECRET`.
Local testing: `stripe listen --forward-to localhost:3000/api/webhooks/stripe`.

---

## Racket stringing

The store is also a stringing workshop. Customers book a restring online; nothing is paid online, the customer pays when collecting (or before the racket is posted back).

| Page | What it does |
|---|---|
| `/stringing` | Service page: how it works, prices from Settings, strings on offer, FAQ |
| `/stringing/book` | Detailed booking in 5 steps: racket → string (one string, hybrid, or the customer's own) → tension in kg or lbs (mains/crosses) and extras → drop-off and return (shop or post, express, preferred date) → contact details. Several rackets per booking. Live price summary. In a hybrid the chosen mains string folds into one line so the crosses list follows, and mains and crosses tension are set separately; the tension step has one-tap common values (20–26 kg, 46–56 lbs). |
| `/stringing/job/<number>?t=<token>` | Booking status for the customer (link in every email): timeline, rackets and set-up, history, "book again with the same set-up" |
| `/stringing/string-finder` | 4 questions → strings from the catalogue plus a suggested starting tension |
| `/racket-finder` | Mini quiz (level, style, priority, arm comfort; junior path by age) → rackets from the catalogue |
| `/account/stringing` | The customer's bookings. Guest bookings with the same email are linked once the customer confirms that address. |

Booking links appear in the header, mobile menu, footer, homepage, and on racket and string product pages (pre-filled). The stringing page offers both ways side by side: **Book a restring** (two clicks, below) and **Detailed booking** (`/stringing/book`); the homepage stringing band links to the detailed form too.

### Quick booking (two clicks)

The homepage hero button **“Book a restring”**, the stringing page, the homepage stringing band and the New Year gift card open a short booking dialog instead of the 5-step form (the full form stays one link away, and is still where a racket can be sent by post):

- **Signed-in customer with an earlier booking:** “Same as last time” is preselected, with name, phone and email filled in. Click the button, then *Book*: two clicks. The set-up is re-priced with today's catalogue and prices; if a string from that booking is no longer offered, the option is not shown.
- **Everyone else:** racket (optional), how many, wishes, and name/phone/email. The booking is saved with the set-up **“string and tension to be agreed with the stringer”**: labour per racket, string on request, no tension yet. The admin job page and the printed racket tickets show *Подобрать с клиентом* / *по согласованию*.

Quick bookings are drop-off and collection at the shop, without express. They use the same server checks, rate limit, emails and admin flow as the full form. If drop-off at the shop is switched off in Settings, the dialog sends customers to the full form.

**How the price is built:** labour per racket (or labour with the customer's own string) + the string's *stringing price* + extras (overgrip, logo stencil, express) + return by post. The server re-prices every booking; the browser total is only a preview. Tensions are stored in kg (0.1 kg steps) and shown in kg and lbs.

**Which strings can be booked:** every active product in the *Strings* category. The per-racket price is the product's **Stringing price** field, else the price of a `set` variant. Without either, the string is offered as **“string price on request”**: the booking total leaves it out and says so (form, status page, emails), and the admin sees “+ string price” and enters the final amount when recording the payment. A priced string that is out of stock is shown but cannot be selected.

### Price on request

A product saved with an empty price is live but shown as **“Price on request”** everywhere (cards, product page, search, compare). It cannot be added to the cart (the server refuses it too), sorts after priced products, is left out of price filters and gets no `Offer` in the structured data. Instead of *Add to cart* the product page shows **Ask for the price**, which opens the contact form with a message naming the product; the message arrives in Admin → Messages. Entering a price turns it into a normal product.

**Statuses:** Booked → Received → Stringing → Ready → Completed (or Cancelled). The customer gets an email at Received, Ready, Completed and Cancelled; the store gets an alert for every new booking.

**Prices and options** (Admin → Settings → Stringing): labour, own-string labour, express, overgrip, stencil, return by post, drop-off options, turnaround and drop-off instructions per language, on/off switch for the whole service. The prices shipped with the project are **placeholders** and are labelled as such on the site until *confirmed* is ticked.

---

## Customer accounts

- **Register** (`/account/register`): name, email, password (8+ characters). The customer is signed in straight away and gets a **confirmation email** in their language with a one-time link, valid for 48 hours (only its hash is stored).
- **Until the email is confirmed**, every account page shows a banner with *Send the link again* (rate-limited). Orders and stringing bookings placed earlier **as a guest with the same email are attached only after confirmation**, so nobody can register someone else's address and read their orders. A password reset by email also confirms the address.
- Sign in, sign out, password reset (one-time link, 1 hour), change password, saved address, wishlist, order and stringing history.
- **Delete account** (Profile, bottom): current password + confirmation tick. Removes the account, saved address, wishlist and sessions; orders, stringing bookings and reviews stay for the store's records without a link to the account. Team accounts cannot delete themselves here.
- **Admin → Users** shows whether each customer has confirmed their email. The seeded admin, staff created in the admin and accounts created before this feature count as confirmed.

**Store email.** `vamos.bv@gmail.com` is the default store email: footer, contact page, structured data (`Organization.email`), the "Questions? write to…" line and reply address of customer emails, and staff alerts. Change it in Admin → Settings → Store details.

---

## Homepage 3D racket

The hero shows the store's own 3D racket (`public/models/racket-v2.glb`), made from a Tripo export: a 385 MB OBJ with 5 million triangles and per-vertex colours, reduced to 250k triangles (quadric edge collapse with colours kept), then simplified again to **125k triangles** and meshopt-compressed to **650 KB** (the earlier 250k / 1.3 MB file looked the same on screen but cost twice the GPU work every frame; at 87k triangles the frame edges start to smear).

- `src/components/home/RacketModel.tsx` shows a still image first (`public/models/racket-poster.webp`, 86 KB, rendered from the model's first frame), then loads three.js (separate 153 KB gzip chunk) and the model when the page is idle, and cross-fades to the live model.
- The racket turns slowly on its own; drag (mouse or finger, horizontal) or the arrow keys turn it. Vertical swipes still scroll the page.
- It renders only while the hero is on screen and the tab is visible. With *reduce motion* it does not turn on its own. With *Save-Data*, a 2G connection or no WebGL, only the still image is shown.
- The vertex colours in the file are sRGB; `racket-scene.ts` converts them to linear in the vertex shader (glTF expects linear), otherwise the racket looks washed out.
- Kept light so the page never stutters: at most 30 frames a second while it turns on its own (full rate only while dragged), paused while the page scrolls, off screen or in a hidden tab, pixel density capped at 1.5 and lowered automatically (then auto-turn stops) if the device cannot keep up; shaders compile in the background before the first frame.

**Replacing the model:** reduce it to about 250k triangles keeping vertex colours (MeshLab: *Quadric Edge Collapse Decimation*, or Blender *Decimate*), export GLB, then `npx @gltf-transform/cli dequantize in.glb deq.glb && npx @gltf-transform/cli simplify deq.glb s.glb --ratio 0.5 --error 0.002 && npx @gltf-transform/cli meshopt s.glb public/models/racket-v3.glb` (a new file name, so browsers do not keep the old one from cache; update `MODEL_URL` in `RacketModel.tsx`). Re-render the poster as a 1050 × 1400 transparent WebP of the first frame (`START_ANGLE`, framing from `FRAME_ASPECT` in `racket-scene.ts`), so the swap stays seamless.

---

## Store focus: rackets, strings, shoes, accessories and stringing

The store sells rackets, strings, shoes and accessories (overgrips, dampeners) and strings rackets; the demo catalogue is out of sight.

- **Hidden categories.** The seed hides `apparel`, `balls`, `bags` and `junior` once (list in `storeHiddenCategories`, `src/lib/catalog/store-catalog.ts`; remembered in the `seed` setting). **Admin → Categories → "Видна на сайте"** shows one again, and later deployments leave it visible.
- **Shoes and accessories shown again.** `shoes` and `accessories` were hidden by an earlier seed. Once the store had its own products there, the seed makes them visible once (`storeShownCategories`; remembered as `shownCategories` in the `seed` setting), so hiding one again in the admin sticks. Their descriptions come from `storeCategoryTexts` and replace only the demo default, never a text the admin has written.
- **Racket prices from the store.** `racketPrices` in `store-catalog.ts` holds the prices the store sent (15 December 2026 list, VAT included) for 16 rackets. The seed writes each one once, and only while the product still has no price or the previous price from this list, so a price changed in the admin is never overwritten (applied prices are remembered in the `seed` setting). "Pure Drive (LE)" without a weight on the list is the 300 g Spectra LE.
- **Store products seeded as price on request.** `storeItems()` (`src/lib/catalog/store-catalog.ts`) lists the store's real rackets, strings, shoes and accessories; the seed adds any that are missing by slug, with no price, so they show as *Price on request* until a price is entered in the admin. The Wilson Rush Pro All Court has a size option with EU 44 in stock (1 pair); the accessories (HEAD Prime Tour × 60 in white and mint, Wilson Pro Feel, Wilson Roland-Garros × 50, HEAD Pro Damp Jar, Babolat Custom Damp) have no stock set. Texts use only what is printed on the packaging.
- **Pure Drive LE is the Spectra Edition.** Both LE rackets (300 g and 285 g) are named *Babolat Pure Drive Spectra LE* and show the store's four Spectra photos (`public/products/rackets/babolat-pure-drive-spectra/`; the frame print in them reads 300 g, 645 cm²), with colour *Spectra* and a "Limited edition (Spectra Edition)" line in the description. They first showed photos of the regular blue Pure Drive. The seed switches name, colour, photos and texts once, only while they are still what an earlier deployment wrote (`StoreRacket.before`, `StoreItem.previous`); slugs and SKUs stay the same.
- **Products of hidden categories** (or of a subcategory under a hidden one) are left out everywhere in the shop: listings, search, home page, related products, the sitemap; their product pages answer 404. They stay in the admin. See `visibleCategoryIds` in `src/lib/catalog/queries.ts`.
- **Home page, once the store has its own (non-demo) products:** product tabs per category (Rackets, Strings, Accessories, Shoes; a tab appears once its category has two or more products), the store's products first, one per photo set first; the spotlight shows the Babolat Pure Drive (300 g); brands, offers, the player-level block and the journal show only the store's own products and articles, so demo items (drawn images) disappear from it. The player-level block returns once rackets carry a `level` spec; the journal once the store publishes its own article. The Instagram section is removed.
- **Images in `public/home/`**, composed from the store's own product photos (no generated art): `rackets-head-extreme.webp` (HEAD Extreme cut out on court green, rackets tile and mega menu), `spotlight-pure-drive.webp`, `strings-reels.webp` (four of the store's reels), and the store's stringing machine `wilson-baiardo-l.webp` / `-detail.webp` (transparent; home stringing band and `/stringing`). A category image uploaded in the admin takes precedence on the tiles.
- **The machine** is described only with facts from Wilson's catalogue page for the Baiardo L (`stringing.machine*` texts in the dictionaries).
- **Demo catalogue retired.** Once the store has its own (non-demo) products, the seed runs one step once (flag `demoRetired` in the `seed` setting): every active demo product is set to **archived** (not deleted; Admin → Товары shows them, and a status change brings one back), published demo articles go to **draft**, and the category texts in `storeCategoryChanges` (`src/lib/catalog/store-catalog.ts`) are applied: `strings-grips` is named "Strings" with a description of the real brands, and both categories get filters that fit the real products. A text the admin has already changed is not overwritten.
- **Empty subcategories** (Control, Power & spin, Overgrips…) are left out of the category tree, so they vanish from menus and quick links and their pages answer 404; they come back when a product is assigned to them. A subcategory with the same name as its parent ("Strings" under "Strings") is not repeated in titles or breadcrumbs.
- **Quick links under a category title:** subcategories when there are two or more, otherwise one chip per brand (`?brand=`), sorted by count. The sidebar filters (brand, head size, weight, grip size, material, gauge, colour…) and sorting stay as they were; "In stock only" is shown only when something in the list is in stock.
- **Category header photos** (`src/lib/catalog/category-photos.ts`): `public/home/header-rackets.webp` (HEAD Extreme and Pure Aero), `header-strings.webp` (four reels), `header-shoes.webp` (the Rush Pro) and `header-accessories.webp` (four packs). Home tiles: `shoes-rush-pro.webp` and `accessories.webp` (a 2 : 1 strip, as that tile is always wide). An image uploaded on the category in the admin wins. The About page uses `about-banner.webp`; the sign-in pages use `spotlight-pure-drive.webp`.
- **Offers and Journal links** in the header, footer and mobile menu (and in the sitemap) appear only when a product has a sale price or an article is published.
- **Racket finder:** the adult/junior question is skipped when no junior racket is in stock; a racket with a weight but no head size (or the other way round) is still scored, with the missing value counted as an average fit.
- **Product page delivery box:** while shipping rates are not confirmed in Settings, it carries the same "rates are provisional" note as the delivery page and checkout.

---

## New Year look

From 1 December to 10 January (Brussels time) the storefront dresses up; **Admin → Settings → "Новогоднее оформление"** sets it to automatic, always on or off (setting `festive.newYear`: `auto | on | off`; logic in `src/lib/festive.ts`).

- **Hero:** a greeting with a countdown to 1 January ("18 days to 2027"; from 1 January "Happy New Year 2027!") and snow with the odd falling tennis ball (`components/festive/Snowfall.tsx`, canvas). The snowflake button next to the greeting turns the snow off for that visitor (remembered in the browser). No snow with reduced motion; it pauses when off-screen, in a background tab and while the page scrolls, and thins out (then stops) on a device that cannot keep up.
- **Header:** a Santa hat on the logo's ball and a twinkling string of lights under the menu (`components/festive/Garland.tsx`, brand colours only). The lights hide together with the header when it slides away on scroll.
- **Home:** a "Gifts for a tennis player" section after the hero with the store's own photos: rackets, strings (brands taken from the products on sale) and a restring (hidden when online booking is off). No offers, prices or delivery dates are promised.
- Texts in all five languages under `festive` in the dictionaries.

## Performance

Measured on the production build in Chrome slowed down 4× (about a mid-range phone), before and after the December 2026 tuning:

| | Before | After |
|---|---|---|
| Any page at rest, main thread busy (catalogue, product, stringing) | 33–48 % | 13–20 % |
| Home at rest, main thread busy (once the 3D racket has settled) | 110 % (6–7 fps) | about 15 % |
| Home while scrolling, phone / desktop | 7 / 6 fps | 44 / 29 fps |
| Product page, blocking time while loading (desktop) | 1.7 s | 0.13 s |
| Home page download (phone) | 1.9 MB | 1.5 MB |

The home figures are from headless Chrome, which draws WebGL and canvas on the CPU; a real phone or laptop does that on the GPU and is much faster. What keeps it smooth, and should stay that way:

- **Decorations animate only `opacity` and `transform`** (the compositor runs those without the main thread), never `filter`, `box-shadow` or sizes. Few animated elements, sharing phases: React listens for animation events on the page root, so the end of every cycle of every CSS animation wakes the main thread (the garland used 44 staggered animations, which meant a full-page style recalculation about 25 times a second; now 6).
- **No endless JavaScript animations.** Scroll reveals (`components/ui/Reveal.tsx`) are CSS transitions started once by an IntersectionObserver.
- **The 3D racket and the snow** draw at most 30 times a second on one shared beat (`lib/frame-beat.ts`, a timer, so the frames in between stay idle), pause while the page scrolls, off screen and in background tabs, and step down by themselves on a slow device (3D: lower pixel density, then no auto-turn; snow: half the flakes, then a still frame). The 3D model is 125k triangles (650 KB) and its shaders compile in the background.
- **No `backdrop-filter` blur on things that stay on screen while scrolling** (only the desktop header keeps a light one); solid, slightly translucent backgrounds instead.
- **Scroll handlers touch React state only when something changes** (the header sets "scrolled" and "hidden" on the frames where they flip, not on every scroll event).

To check a change: `npx next build && npx next start`, then Chrome DevTools → Performance, CPU 4× slowdown, record 5 seconds at rest and 5 seconds of scrolling on `/`, `/shop/rackets` and a product page. At rest the main thread should be nearly idle.

---

## Admin panel (`/admin`)

Roles: **customer** (storefront only), **staff** (everything except settings and users) and **admin**.

| Section | What it does |
|---|---|
| Dashboard | Sales KPIs, recent orders, low stock, go-live checklist |
| Stringing | Bookings by tab (to do, ready, completed, cancelled), search, express first; one-click *next step* from the list; job page with a work sheet per racket (kg and lbs), status changes with customer email, tracking number for postal return, internal notes, payment at hand-over (can adjust the total); printable A4 tags, one per racket |
| Orders | Filter and search; status changes (with customer email); tracking numbers; internal notes; manual payment; cancel/refund with restock |
| Products | Create and edit in 5 languages; variants (size/grip/colour) with SKU, price, compare-at price and stock; specs; photo upload (auto WebP, optional white 4:5 canvas); draft/active/archived; bulk actions. Strings have an extra *Stringing price* (€ per racket). A product with an empty price is shown as **“Price on request”** (see below). |
| Inventory | Stock per variant, low-stock filter |
| Categories / Brands | Tree, translations, ordering |
| Reviews | Moderation (reviews are published only after approval) |
| Messages | Contact-form inbox |
| Journal | Blog posts in 5 languages (Markdown) |
| Email log | Every email the store sent or attempted, with preview. **Delivery check**: shows the mail settings in use (never the password) and sends a test email, with the mail server's exact answer and a hint when it fails |
| Reports | Revenue by month, top products, orders by country |
| Settings *(admin)* | Store details (legal name, VAT, address…), shipping zones and rates, free-shipping threshold, returns/terms/privacy texts |
| Users *(admin)* | Roles, create staff accounts |

Uploaded images are converted to WebP and stored in Vercel Blob when it is connected (`BLOB_READ_WRITE_TOKEN`), otherwise in `storage/uploads/`. Photos in a public Blob store are served by the Blob CDN; files on disk and photos in a private Blob store are served by the store at `/uploads/…` (cached for a year: every upload gets a new name).

---

## Deployment

The store keeps its data either in hosted services (Vercel) or on a server's own disk.

### Vercel + Turso + Vercel Blob

Vercel has no persistent disk, so the data lives in hosted services:
- **Database: [Turso](https://turso.tech)** (libSQL, SQLite-compatible): `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`.
- **Photos uploaded in the admin: Vercel Blob** (public or private store; the store detects which on the first upload): `BLOB_READ_WRITE_TOKEN`.

Setup:
1. Vercel → project → **Storage** → create a **Turso** database in a European location and connect it to the project. It adds `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` (check Settings → Environment Variables; if the integration used other names, add these two by hand).
2. **Storage** → create a **Blob** store in the same region and connect it to the project with **Add a read-write token env var** ticked and the default prefix `BLOB`. That adds `BLOB_READ_WRITE_TOKEN` (without it the admin explains how to add it).
3. Settings → Environment Variables: `ADMIN_EMAIL` and `ADMIN_PASSWORD` (your own, 12+ characters, not the default). Without them the build stops before creating the first admin and the previous deployment stays live.
4. Settings → Functions → **Function Region**: the Vercel region in the same city as the Turso database (Frankfurt → `fra1`, Dublin/Ireland → `dub1`, …). A page makes several database queries one after another, so server and database must be close.
5. Redeploy. The build log shows the `prepare-db` lines: migrations applied, admin created, catalogue seeded.

What the build does: `npm run build` runs `scripts/prepare-db.ts` before `next build`. With `TURSO_DATABASE_URL` set it applies pending migrations and seeds what is missing: settings, the first admin (only while the store has no admin), the store's own string reels and rackets and, in demo mode, the demo catalogue (once, on an empty store). A `seed` row in the settings table remembers what was added, so products or admins deleted in the admin do not come back with the next deployment. Every deployment environment whose variables point at this database (Production, Preview) migrates it: connect the database to Production only, or give Preview its own database, if branches change the schema.

Without these services Vercel falls back to a **self-resetting preview**:
- no Turso: each server instance creates its own database in `/tmp/vamos/` from the demo catalogue; orders, accounts and admin changes last only as long as that instance; real payments are switched off and the admin shows a "Preview hosting" warning;
- no Blob: uploaded photos are kept only by the instance that received them, and the admin says so.

Backups: the database is in Turso (see the backup and restore options of your Turso plan); the Turso CLI can dump it at any time (`turso db shell <database> .dump > backup.sql`). Uploaded photos are in the Blob store.

### Own server

A Node.js server with a **persistent disk** needs no hosted service: the SQLite database and uploaded photos are files. Good fits: a VPS (Hetzner, OVH, DigitalOcean) behind Nginx/Caddy, Render or Railway with a volume, Fly.io with a volume, or Docker.
Paths can be changed with `DATABASE_PATH` and `UPLOADS_DIR` (e.g. to a mounted volume).

Persist and back up:
- `data/store.db` (plus `-wal`/`-shm` while running). For a consistent online backup run `sqlite3 data/store.db ".backup backup.db"`.
- `storage/uploads/`

Run a single instance: the login rate limiter is in-memory.

---

## Going live

1. Settings: fill in **Admin → Settings**: legal name, VAT number, address, email and phone, shipping rates per zone and the free-shipping threshold (tick *confirmed*), returns policy, terms, privacy policy.
2. Catalogue: start with `npm run db:reset -- --empty` on your own server, or set `NEXT_PUBLIC_DEMO_MODE=false` before the first deployment with Turso, or archive the demo products later (Admin → Products → filter *Demo products* → tick them → set the status to *archived*). Then add real brands, categories and products with real photos. The store’s own 17 string reels and 16 rackets are seeded in every case as **active, “price on request”** (no price; reels with stock 0, rackets with their grip sizes and quantities from the store's list): open each in Admin → Products and enter the price (and, for strings, stock and stringing price) to make it buyable. A price-on-request product with stock shows the sizes in stock (e.g. grip L1, L2) on its page. Reset first, then enter prices: a reset deletes the database.
3. Stringing: set the real prices and options in **Admin → Settings → Stringing** and tick *confirmed*.
4. Payments: set `PAYMENT_PROVIDER=stripe` with live keys and the webhook (above). Run one real low-value test purchase and refund it.
5. Email: configure SMTP, otherwise customers do not receive confirmation links, order confirmations or reset links. Quickest: the store's Gmail. Turn on 2-Step Verification on the Google account, create an **app password** (Google Account → Security → App passwords), and set `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`, `SMTP_USER=vamos.bv@gmail.com`, `SMTP_PASSWORD=<app password>` on the server (on Vercel: Project → Settings → Environment Variables, then redeploy). Then open **Admin → Email log → Delivery check** and send a test email: it shows at once whether Gmail accepted it, or the exact error. Gmail often files emails that an account sends to itself under *Sent* rather than the Inbox, so point staff alerts at another address with `STORE_NOTIFICATIONS_EMAIL` if they should land in an inbox. Gmail has daily sending limits; when volume grows, move to a sending service (Postmark, Brevo, Mailgun, Amazon SES) with your own domain and SPF/DKIM.
6. Domain: set `NEXT_PUBLIC_SITE_URL` to the real domain and `NEXT_PUBLIC_DEMO_MODE=false`, then rebuild (`npm run build`).
7. Admin account: change the default password, or create your own admin and remove the default one. The default password is public in this repository: with `NEXT_PUBLIC_DEMO_MODE=false` the seed refuses to create an admin with it.
8. Search engines: submit `https://<domain>/sitemap.xml` to Google Search Console.

The admin dashboard shows a checklist that tracks most of these steps.

---

## Project structure

```
src/
  app/[locale]/        storefront pages (home, shop, product, cart, checkout, account, content…)
  app/admin/           admin panel (own root layout, Russian UI)
  app/api/             search, cart pricing, checkout, pickup points, wishlist, Stripe webhook
  app/actions/         server actions (auth, payment, contact, reviews)
  components/          UI by area (layout, catalog, product, cart, checkout, account, stringing, admin…)
  lib/db/              Drizzle schema + libSQL connection (local SQLite file or Turso), seed
  lib/commerce/        pricing, orders, shipping, pickup points
  lib/stringing/       booking pricing, tension maths, string and racket recommendations
  lib/catalog/store-catalog.ts  the store's real products (string reels, rackets), seeded as "price on request";
                                a product an admin already entered by hand (same SKU or name key) only gets the photo
  lib/payments/        demo + Stripe providers
  lib/email/           templates (5 languages) + sender/outbox
  lib/i18n/            locales, dictionaries (en.ts is the source of truth), formatting
  lib/demo/            demo catalogue, copy and journal posts
  lib/renders/         SVG render engine for the demo product illustrations
drizzle/               SQL migrations
scripts/               migrate, seed, reset, prepare-db (build step for Turso), og-image
storage/uploads/       uploaded images (not in git)
```

**Translations:** UI strings are in `src/lib/i18n/dictionaries/{en,nl,de,fr,ru}.ts`. `en.ts` defines the shape, so a missing key in another language is a type error (`npm run typecheck`). Product, category and post content is translated per field in the admin.

**Design tokens** (colours, fonts, easing) are in `src/app/globals.css` under `@theme`. Per the brief, the palette deliberately contains **no black**: the darkest colour is deep court green `#12241a`.

---

## Known limitations

- The bpost pick-up point lookup is a stub (demo points) until bpost partner API access is available. The DHL lookup works with `DHL_API_KEY`.
- Shipping costs come from the rate table in Settings, not from live carrier quotes, and labels are not generated (no carrier contract API yet).
- The admin UI is in Russian only, and so are the store's own notification emails (new order, stringing booking, contact message, test email). The storefront and customer emails are in 5 languages; product, category and blog texts are still entered per language in the admin.
- The rate limiter (login, contact form, test email) is in-memory. On a single server it is exact; on Vercel each server instance counts on its own, so the limits are looser.
- Customers can delete their account themselves, but there is no self-service data export yet: handle such GDPR requests manually. Customers cannot change the email of their account themselves (they write to the store).
- VAT uses one rate, Belgian 21% (`src/config/site.ts`). Cross-border EU B2C sales above the €10,000 OSS threshold need destination-country VAT, which is not computed yet.
- Demo brands (Aurelle, Kinetik, …) are fictional and their products are generated illustrations, not real products. The real string reels and rackets (Babolat, Wilson, HEAD, Yonex, Solinco, Luxilon, Tecnifibre, Signum Pro) use the store's own photos.
- Stringing bookings are not paid online by design: payment is recorded in the admin at hand-over. Booking slots and stringer capacity are not managed; the preferred date is a wish, not a reservation.
- Postal return of rackets is limited to Belgium.
