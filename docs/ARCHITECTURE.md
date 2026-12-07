# AutoNest: Project Architecture (Stage 1)

AutoNest is an online marketplace for buying and selling new and used cars in Pakistan.
This document is the plan the later stages follow. If a later stage changes the plan, this file is updated in the same commit.

---

## 1. Technology stack

| Layer | Choice | Why |
|-------|--------|-----|
| Framework | **Next.js** (App Router, Server Components, Server Actions) | Pages render on the server for speed and Google search; secret logic stays on the server |
| Language | **TypeScript** (strict mode) | Catches mistakes before they reach users |
| Styling | **Tailwind CSS** | One consistent spacing, colour and type scale across the site |
| UI parts | Our own components built on Tailwind, with **Radix UI** primitives for menus, dialogs and tabs | Accessible by keyboard and screen reader |
| Animation | **Framer Motion** (used sparingly) | Smooth, not distracting |
| Validation | **Zod** | The same rules check every form in the browser and again on the server |
| Database | **Supabase PostgreSQL** with Row Level Security | Every row is protected in the database itself |
| Login | **Supabase Auth** (email + password, email confirmation, password reset; Google sign-in optional) | |
| Files | **Supabase Storage** | Car photos, seller documents |
| Hosting | **Vercel**, connected to GitHub | Every push to `main` deploys to production; every pull request gets a preview link |
| Code | **GitHub** | History, reviews, and the trigger for Vercel deploys |

Not used: MySQL, PHP, Firebase.

---

## 2. How the pieces talk to each other

```
 Visitor's browser
        │  HTTPS
        ▼
 ┌──────────────────────────── Vercel ────────────────────────────┐
 │  Next.js app                                                    │
 │   • Pages (server-rendered)                                     │
 │   • Server Actions  (post an ad, save a favourite, …)           │
 │   • Route Handlers  /api/payments/*  (gateway callbacks)        │
 │   • Proxy           (refreshes login, guards /dashboard, /admin)│
 └───────┬──────────────────────────────┬──────────────────────────┘
         │ publishable key + user's     │ secret key (server only,
         │ login token → RLS applies    │ payment verification only)
         ▼                              ▼
 ┌──────────────────────────── Supabase ───────────────────────────┐
 │  Auth   │  PostgreSQL + RLS  │  Storage (car-images bucket)      │
 └─────────────────────────────────────────────────────────────────┘
         ▲
         │ server-to-server status check
 JazzCash / Easypaisa / card gateway
```

Two keys, two rules:

- **Publishable key** (`sb_publishable_…`): safe in the browser. It can only do what RLS allows for the logged-in user.
- **Secret key** (`sb_secret_…`, formerly `service_role`): bypasses RLS. It lives **only** in Vercel environment variables and is read **only** by server code in `src/lib/supabase/admin.ts`, which imports `server-only` so the build fails if a browser file ever imports it. It is used for one job: recording a payment after the gateway has confirmed it.

---

## 3. User roles

| Role | Who | Can do |
|------|-----|--------|
| Visitor | Not logged in | Browse, search, filter, compare, read ads |
| Buyer | Registered user | Everything a visitor can, plus favourites, saved searches, buy a contact package, message sellers they have unlocked |
| Seller | Registered user who chose "I want to sell" | Everything a buyer can, plus post, edit and delete ads, see analytics and enquiries, subscriptions |
| Admin | Set by hand in the database only | Separate `/admin` panel: approve ads, manage users, brands, payments, reports, banners, revenue |

- The role is stored in `profiles.role` (`buyer`, `seller`, `admin`).
- A user can switch from buyer to seller themselves. **Nobody can make themselves admin**: a database trigger blocks any change to `role = 'admin'` unless it comes from an existing admin or the SQL editor.
- Admin access is checked three times: the proxy (redirect), the admin layout on the server, and RLS in the database (`is_admin()` function). Hiding a button is never the only protection.

---

## 4. Folder structure

```
autonest/
├── docs/                       Architecture and setup guides
├── public/                     Static images, logo, icons
├── supabase/
│   ├── migrations/             Numbered SQL files: tables, RLS, functions, storage rules
│   └── seed.sql                Brands, models, cities, categories, packages
├── src/
│   ├── app/
│   │   ├── (marketing)/        Home, about, contact, privacy, terms, refund policy
│   │   ├── (auth)/             login, register, forgot-password, reset-password
│   │   ├── cars/               /cars (browse + filters), /cars/[slug] (ad detail)
│   │   ├── compare/            Side-by-side comparison (up to 3 cars)
│   │   ├── sell/               Post-an-ad wizard
│   │   ├── packages/           Contact packages + checkout
│   │   ├── dashboard/          Buyer and seller dashboards (one area, tabs by role)
│   │   ├── admin/              Protected admin panel
│   │   └── api/payments/       Gateway return and callback endpoints
│   ├── components/
│   │   ├── ui/                 Button, Input, Select, Card, Badge, Dialog, …
│   │   ├── layout/             Navbar, Footer, Container, Section
│   │   ├── cars/               CarCard, CarGallery, FilterPanel, SpecTable, …
│   │   └── dashboard/          StatCard, ListingTable, …
│   ├── lib/
│   │   ├── supabase/           client.ts (browser), server.ts (server), public.ts (cached public data),
│   │   │                       admin.ts (secret key, server-only), proxy.ts (session refresh)
│   │   ├── payments/           jazzcash.ts, easypaisa.ts, card.ts, common verification
│   │   ├── validation/         Zod schemas
│   │   └── utils/              Price formatting (PKR, lakh/crore), dates, slugs
│   ├── types/                  database.types.ts (generated from Supabase)
│   └── proxy.ts                Next.js 16 name for middleware
├── .env.example                Names of every environment variable (no values)
└── README.md
```

---

## 5. Database design

All tables live in the `public` schema with RLS **on**. Money is stored as whole rupees in `bigint`. Timestamps are `timestamptz`.

### Core tables (as requested)

| Table | Purpose | Key columns |
|-------|---------|-------------|
| `profiles` | One row per user (created automatically on sign-up) | `id` → `auth.users`, `full_name`, `role`, `city`, `avatar_url`, `is_verified_seller`, `is_banned` |
| `brands` | Toyota, Suzuki, Honda, … | `name`, `slug`, `logo_url`, `is_popular` |
| `models` | Corolla, Alto, Civic, … | `brand_id` → brands, `name`, `slug` |
| `categories` | Sedan, Hatchback, SUV, Crossover, Pickup, Van | `name`, `slug` |
| `cars` | The advertisement | `seller_id`, `brand_id`, `model_id`, `category_id`, `title`, `slug`, `year`, `price`, `mileage_km`, `city`, `fuel_type`, `transmission`, `engine_cc`, `color`, `body_condition`, `registered_in`, `assembly` (local/imported), `description`, `status`, `is_featured`, `featured_until`, `views_count`, `published_at` |
| `car_images` | Photos of an ad | `car_id`, `storage_path`, `position`, `is_cover` |
| `favourites` | Wishlist | `user_id`, `car_id` (unique pair) |
| `communication_packages` | Basic / Standard / Premium | `name`, `price`, `contact_unlocks`, `messaging_enabled`, `validity_days`, `is_active` |
| `payments` | Every payment attempt | `user_id`, `package_id`, `amount`, `provider` (jazzcash/easypaisa/card), `mode` (sandbox/live), `status` (pending/paid/failed/refunded), `order_ref` (unique), `provider_txn_id`, `raw_response`, `paid_at`, `receipt_no` |
| `contact_access` | What a buyer has unlocked | `buyer_id`, `car_id`, `seller_id`, `payment_id`, `granted_at`, `expires_at` |
| `messages` | Buyer ↔ seller chat | `conversation_id`, `sender_id`, `body`, `read_at` |
| `notifications` | In-site alerts | `user_id`, `type`, `title`, `body`, `link`, `read_at` |
| `reviews` | Customer reviews of the platform / sellers | `author_id`, `seller_id` (nullable), `rating` 1–5, `comment`, `is_approved` |
| `reports` | Fraud and bad-ad reports | `reporter_id`, `car_id`, `reason`, `details`, `status` (open/reviewing/resolved) |

### Supporting tables (needed for the features you listed)

| Table | Why it is needed |
|-------|------------------|
| `seller_contacts` | The seller's phone and WhatsApp number. Kept **out of** `profiles` and `cars` so they can never leak through a public query. |
| `conversations` | Groups messages between one buyer and one seller about one car |
| `saved_searches` | Buyer dashboard: saved filter sets |
| `recently_viewed` | Buyer dashboard: last cars viewed |
| `car_views` | Seller analytics: views per day per ad |
| `buyer_packages` | Each package a buyer has paid for: unlocks used, messaging, expiry date |
| `subscription_plans`, `seller_subscriptions` | Seller plans (more ads, featured slots) and who is on which plan |
| `banners` | Admin-managed homepage banners |
| `cities` | Pakistani cities for filters and forms |

### Advertisement life cycle

```
draft ──► pending_review ──► approved (public) ──► sold / expired
                      └────► rejected (with reason, seller can edit and resubmit)
```

Only `approved` ads are visible to the public. Editing an approved ad's price is allowed; editing its photos or main details sends it back to `pending_review`.

### Where it lives in the code

- `supabase/migrations/20261207000001_initial_schema.sql`: every table, index, trigger, RLS policy, function and storage rule.
- `supabase/seed.sql`: cities, categories, brands, models, packages and seller plans.

Key database functions:

| Function | Called by | What it does |
|----------|-----------|--------------|
| `record_car_view(car)` | Website | Counts a view, saves it to the buyer's recently viewed |
| `get_seller_contact(car)` | Website | Returns the phone number only to the seller, an admin, or a buyer with valid access |
| `unlock_seller_contact(car)` | Website | Uses one unlock from the buyer's package; raises `NO_ACTIVE_PACKAGE` if they have none |
| `start_conversation(car)` | Website | Opens a chat if the buyer's package includes messaging |
| `create_package_payment(...)` | Server only | Creates a pending payment; the amount always comes from the package table |
| `complete_payment(...)` | Server only | Marks a VERIFIED payment as paid and activates the package; safe to repeat |
| `fail_payment(...)` | Server only | Records a failed or cancelled payment |

### Indexes

`cars(status, published_at desc)`, `cars(brand_id, model_id)`, `cars(city)`, `cars(price)`, `cars(year)`, `cars(is_featured, featured_until)`, `cars(seller_id)`, a full-text search index on title + description, plus indexes on every foreign key.

### Row Level Security summary

| Table | Who can read | Who can write |
|-------|--------------|---------------|
| `cars` | Everyone: approved ads. Owner and admin: all their ads | Seller: insert/update own (status forced to `pending_review`); admin: everything |
| `car_images` | Same as the parent car | Owner of the parent car |
| `seller_contacts` | Owner, admin. **Buyers never read it directly**: they call `get_seller_contact(car_id)`, a database function that returns the number only if a valid `contact_access` row exists | Owner |
| `payments`, `contact_access`, `buyer_packages` | The buyer who owns them, admin | **Server only** (secret key, after gateway verification). No user can insert a "paid" row |
| `messages`, `conversations` | The two participants | Participants with active messaging access |
| `favourites`, `saved_searches`, `recently_viewed`, `notifications` | Owner only | Owner only (notifications: server/trigger) |
| `brands`, `models`, `categories`, `cities`, `communication_packages`, `banners` | Everyone | Admin only |
| `reports` | Reporter, admin | Any logged-in user can insert; admin updates |
| `reviews` | Everyone: approved ones | Author inserts; admin approves |

---

## 6. Car photos (Supabase Storage)

- Bucket `car-images`, public read (photos are meant to be seen), paths like `{user_id}/{car_id}/{random}.webp`.
- Upload rules enforced by storage policies: a user may only write inside their own `{user_id}/` folder.
- Bucket limits: JPEG, PNG and WebP only; max 5 MB per file. App limit: 20 photos per ad.
- Photos are resized and converted to WebP in the browser before upload to save data on mobile networks. Next.js `<Image>` serves the right size to each device.

---

## 7. Paid buyer-seller communication

Browsing is free. Seller phone numbers and chat are locked until the buyer has paid.

| Package | Suggested price (you decide) | What it unlocks | Valid for |
|---------|------------------------------|-----------------|-----------|
| Basic | PKR 299 | Contact details of 1 seller | 7 days |
| Standard | PKR 999 | Contact details of 5 sellers + messaging | 30 days |
| Premium | PKR 2,499 | Unlimited contact details + messaging + alerts for new matching ads | 30 days |

Flow:

1. Buyer clicks **Show phone number** on an ad. If they have no balance, they are sent to `/packages`.
2. Buyer picks a package and a payment method. The **server** creates a `payments` row with `status = 'pending'` and a unique `order_ref`, then sends the buyer to the gateway's own payment page.
3. The gateway calls back to `/api/payments/{provider}/callback`.
4. The server **verifies**: (a) the secure hash/signature using our integrity key, (b) that amount and `order_ref` match our pending row, and (c) the final status by asking the gateway's status-inquiry API directly. The browser's word is never trusted.
5. Only then, in one database transaction (`complete_payment()`): payment → `paid`, receipt number generated, a `buyer_packages` row created, notification created. Repeated callbacks for the same `order_ref` change nothing (idempotent).
6. Buyer returns to the ad, clicks **Show phone number** again; `unlock_seller_contact()` uses one unlock and writes a `contact_access` row. It appears under **Contact access history** in their dashboard, with a printable receipt under **Payment history**.

---

## 8. Payment gateways

| Method | Integration | Notes |
|--------|-------------|-------|
| JazzCash | JazzCash Online Payment Gateway (hosted checkout, HMAC-SHA256 secure hash, status inquiry API) | Needs a JazzCash merchant account |
| Easypaisa | Easypaisa Online Payment / hosted checkout | Needs an Easypaisa merchant account |
| Debit / credit cards | Through the JazzCash or Easypaisa hosted card page, or a bank / PSP gateway later | Card details never touch our server |

Each gateway sits behind one shared interface (`createCheckout`, `verifyCallback`, `inquireStatus`) so more can be added later.

**Sandbox mode.** Until you have merchant credentials, `PAYMENTS_MODE=sandbox` connects to the gateways' **official sandbox** environments. Every page involved shows a clear "SANDBOX – no real money" banner, sandbox payments are stored with `mode = 'sandbox'`, and they are excluded from revenue figures. The app never fakes a successful payment.

**Real-world requirement.** Live JazzCash and Easypaisa merchant accounts normally require a registered business (or sole proprietorship), CNIC, NTN and a business bank account. Start that paperwork early; it can take a few weeks.

---

## 9. Security checklist

- Supabase Auth with email confirmation; sessions in secure HTTP-only cookies via `@supabase/ssr`.
- RLS on every table; default is "no access" unless a policy allows it.
- Role checks on the server for every dashboard and admin page and every Server Action.
- Zod validation on every input, on the server, even if the browser already checked it.
- Seller contact details stored separately and released only through a checked database function.
- Payments recorded only by the server after signature and status verification.
- Secret key only in Vercel server environment variables; `.env.local` is in `.gitignore`; `.env.example` lists names only.
- Security headers (Content-Security-Policy, X-Frame-Options, Referrer-Policy) set in `next.config`.
- Rate limiting on login, ad posting, reporting and payment start.
- Banned users are blocked at RLS level.

---

## 10. Environment variables

| Name | Where | Secret? |
|------|-------|---------|
| `NEXT_PUBLIC_SUPABASE_URL` | Browser + server | No |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Browser + server | No (protected by RLS) |
| `SUPABASE_SECRET_KEY` | Server only | **Yes** |
| `NEXT_PUBLIC_SITE_URL` | Browser + server | No |
| `PAYMENTS_MODE` | Server | No (`sandbox` or `live`) |
| `JAZZCASH_MERCHANT_ID`, `JAZZCASH_PASSWORD`, `JAZZCASH_INTEGRITY_SALT` | Server only | **Yes** |
| `EASYPAISA_STORE_ID`, `EASYPAISA_HASH_KEY` | Server only | **Yes** |

---

## 11. Design system

- **Colours:** navy `#0B1B33` (background of hero, navbar, footer), deep navy `#08142A`, white `#FFFFFF`, light grey surface `#F5F7FA`, accent amber `#F5A524` (primary buttons, highlights), text `#0F172A` on light and `#E2E8F0` on dark.
- **Type:** "Inter" for text, "Plus Jakarta Sans" for headings; base 16 px; line height 1.6.
- **Layout:** one `Container` (max 1280 px, side padding 16/24/32 px by screen size) and one `Section` (vertical padding 48/64/80 px) used everywhere, so every section lines up.
- **Cards:** same aspect ratio for every car photo (4:3), same height text area, price always in the same place.
- **Mobile first:** filters open in a bottom sheet on phones; tap targets at least 44 px; sticky "Contact seller" bar on ad pages.
- **Accessibility:** colour contrast AA, visible focus rings, alt text on every photo.

---

## 12. GitHub → Vercel workflow

```
feature branch ──push──► GitHub ──► Vercel Preview URL (test here)
       │
       └── Pull request ──merge──► main ──► Vercel Production (autonest.vercel.app / your domain)
```

- `main` is always deployable.
- Each stage is built on its own branch, tested on its preview URL, then merged.
- Database changes are SQL files in `supabase/migrations/`, run in order in the Supabase SQL Editor (later we can automate this with the Supabase CLI).

---

## 13. Build stages

| Stage | Result |
|-------|--------|
| 1 | This plan; GitHub, Supabase and Vercel accounts ready |
| 2 | Next.js + TypeScript + Tailwind project in GitHub, first Vercel deploy |
| 3 | Supabase connected; all tables, RLS, storage rules, seed data |
| 4 | Design system, navbar, footer, homepage, static pages |
| 5 | Sign up, log in, password reset, roles, protected routes |
| 6 | Buyer and seller dashboards |
| 7 | Post/edit/delete ads with photos; browse, filters, sort, favourites, compare |
| 8 | Contact packages, unlocks, messaging |
| 9 | JazzCash / Easypaisa / card integration (sandbox first) |
| 10 | Admin panel |
| 11 | Tests (unit + Playwright end-to-end), security review, performance |
| 12 | Production deployment, custom domain, launch checklist |
