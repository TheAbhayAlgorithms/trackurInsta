# Followlens

A minimal, privacy-first web app to analyze your official Instagram **Download your information** JSON export—without ever entering your Instagram password or using unofficial APIs.

## Features

- **100% Client-Side Parsing:** Drag-and-drop your Instagram `.zip` export (or `followers_1.json` + `following.json`). Decompression and Zod validation run inside a browser Web Worker (`fflate`), ignoring every unrelated file in the archive.
- **Analysis Views:** Non-followers, Fans, Mutuals, and Everyone—with live search, username/date sorting, count badges, Copy list, CSV export (formula-injection safe), and Whitelist support.
- **Snapshots & Diff:** Save snapshots over time and compare any two to see New followers and Lost followers.
- **Local-First by Default:** Data stays in browser memory / IndexedDB. Optionally enable **Sync snapshots** to store AES-256-GCM encrypted snapshots in Postgres (Supabase or Neon) with Row Level Security.
- **App Authentication:** Auth.js v5 with Google OAuth and email magic link (Resend), `httpOnly`/`Secure`/`SameSite=Lax` cookies, and hard account deletion.

## Folder Structure

```text
src/
├── app/
│   ├── account/              # Account page & hard-delete server action
│   ├── api/
│   │   ├── auth/[...nextauth]/ # Auth.js v5 route handler (rate-limited)
│   │   └── snapshots/        # Encrypted snapshot sync API (GET, POST, DELETE)
│   ├── dashboard/            # Protected dashboard page
│   ├── login/                # Google OAuth & email magic link sign-in
│   ├── globals.css           # Tailwind v4 monochrome theme
│   ├── layout.tsx            # Root layout with Inter font & TopBar
│   └── page.tsx              # Minimal landing page
├── components/
│   ├── account/              # Delete account confirmation dialog
│   ├── dashboard/            # UploadCard, StatTiles, AccountsTable, SnapshotsPanel, ExportGuide
│   ├── ui/                   # Minimal shadcn/ui primitives
│   ├── theme-provider.tsx    # next-themes provider
│   ├── theme-toggle.tsx      # Light/dark mode toggle
│   └── top-bar.tsx           # Slim navigation bar
├── db/
│   └── schema.sql            # Postgres tables + Row Level Security policies
├── lib/
│   ├── db/pool.ts            # Postgres pool & RLS transaction helper
│   ├── instagram/            # Zod parser, diff logic, zip limits, unit tests
│   ├── security/             # AES-256-GCM envelope crypto & Upstash rate limiter
│   └── storage/local-db.ts   # IndexedDB local storage wrapper
├── workers/
│   └── export-parser.worker.ts # Web Worker for zip/JSON parsing
├── auth.config.ts            # Edge-safe Auth.js config
├── auth.ts                   # Full Auth.js config with Postgres adapter
└── middleware.ts             # Route protection & per-request CSP nonces
```

## Privacy Model

**What is NOT stored or collected:**
- Instagram passwords, session cookies, or private tokens (never requested).
- Raw `.zip` exports or unrelated Instagram export files (ignored in the browser Web Worker).
- Usernames, file contents, or auth tokens in server logs.
- Third-party analytics or tracking scripts.

**What IS stored:**
- **Local-only mode (default):** Parsed follower/following lists stay in browser memory; saved snapshots and your whitelist are stored only in your browser's IndexedDB. Nothing is sent to the server.
- **Sync snapshots mode (optional):** Only snapshot labels, timestamps, and your follower/following username lists are sent to the server, encrypted with AES-256-GCM using a per-user data key before being written to Postgres. Deleting your account hard-deletes your user record, wrapped key, and all snapshots.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env.local` and fill in your environment variables:
   ```bash
   cp .env.example .env.local
   ```
   - `AUTH_SECRET` (required): generate with `openssl rand -base64 32`
   - `AUTH_GOOGLE_ID` & `AUTH_GOOGLE_SECRET` (required for Google OAuth)
   - `AUTH_RESEND_KEY` & `EMAIL_FROM` (optional, for email magic links)
   - `DATABASE_URL` (optional, Postgres connection string for Supabase/Neon)
   - `ENCRYPTION_MASTER_KEY` (optional, 32-byte key from `openssl rand -base64 32` for encrypted cloud sync)
   - `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN` (optional, for rate limiting)

3. If using Postgres (`DATABASE_URL`), apply the schema:
   ```bash
   psql "$DATABASE_URL" -f src/db/schema.sql
   ```

4. Run locally:
   ```bash
   npm run dev
   ```

5. Run unit tests:
   ```bash
   npm test
   ```

## Deploying to Vercel

1. Push this repository to GitHub/GitLab/Bitbucket and import it in Vercel.
2. Add the environment variables from `.env.example` in **Project Settings → Environment Variables**.
3. Set your Google OAuth authorized redirect URI to `https://<your-domain>/api/auth/callback/google`.
4. Deploy.
