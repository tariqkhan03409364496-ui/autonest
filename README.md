# AutoNest

An online marketplace for buying and selling new and used cars in Pakistan.

**Stack:** Next.js (App Router) · TypeScript · Tailwind CSS · Supabase (database, auth, storage) · Vercel

- Project plan and architecture: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)

## Run it on your computer

You need [Node.js](https://nodejs.org) version 20 or newer.

```bash
git clone https://github.com/tariqkhan03409364496-ui/autonest.git
cd autonest
npm install
cp .env.example .env.local   # then fill in the values
npm run dev
```

Open http://localhost:3000.

## Useful commands

| Command | What it does |
|---------|--------------|
| `npm run dev` | Starts the site on your computer, reloads when you save a file |
| `npm run build` | Builds the production version (Vercel runs this) |
| `npm run start` | Runs the production build locally |
| `npm run lint` | Checks the code for common mistakes |

## Database (Supabase)

Run these once on a new Supabase project, in order, in **SQL Editor → New query → paste → Run**:

1. `supabase/migrations/20261207000001_initial_schema.sql`: tables, security rules, functions, photo storage
2. `supabase/seed.sql`: cities, brands, models, packages (safe to run again)
3. `supabase/migrations/20261208000001_support_messages.sql`: contact and fraud-report messages

Then open `/status` on the website. Every line should show a green tick.

To make yourself an administrator, sign up on the website first, then run this in the SQL Editor with your email address:

```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'you@example.com');
```

## Login and accounts (Supabase Auth)

1. **Authentication → URL Configuration**: Site URL is the live address. Redirect URLs include
   `https://<live-site>/**`, `https://autonest-git-*-<team>.vercel.app/**` and `http://localhost:3000/**`.
2. **Authentication → Emails → Templates** (editable only after custom SMTP is set up). Until then the
   default emails work when the link is opened in the same browser. After SMTP, change two templates so links work in any browser:
   - *Confirm sign up*: `<a href="{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=email">Confirm your email</a>`
   - *Reset password*: `<a href="{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=recovery">Choose a new password</a>`
3. Supabase's built-in email service is only for testing (few emails per hour). Before launch, set up
   custom SMTP (for example Resend or Brevo) under **Authentication → Emails → SMTP Settings**.

Pages: `/register`, `/login`, `/forgot-password`, `/reset-password`, `/dashboard` (logged in), `/admin` (admins only).
Email links land on `/auth/confirm`. The proxy (`src/proxy.ts`) blocks protected pages; each page checks again on the server.

## Site settings

Business name, menus, contact details and the homepage photo live in `src/config/site.ts`.

## Environment variables

All names are listed in [`.env.example`](.env.example). Real values go in `.env.local` on your computer and in Vercel under **Project → Settings → Environment Variables**. Never commit real secrets.

## Deployment

The `main` branch is deployed to production by Vercel automatically. Every other branch gets its own preview URL.
