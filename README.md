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

## Environment variables

All names are listed in [`.env.example`](.env.example). Real values go in `.env.local` on your computer and in Vercel under **Project → Settings → Environment Variables**. Never commit real secrets.

## Deployment

The `main` branch is deployed to production by Vercel automatically. Every other branch gets its own preview URL.
