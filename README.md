# Followlens (`trackurInsta`)

Privacy-first web app to analyze your official Instagram **Download your information** JSON/ZIP export without entering your Instagram password or using unofficial APIs.

## Key Features

- **100% Client-Side Parsing**: Decompresses `.zip` exports (or `followers_1.json` + `following.json`) in a browser Web Worker using `fflate` and validates with Zod.
- **Analysis Views**: Non-followers, Fans, Mutuals, and Everyone with live search, sorting, copy list, formula-injection-safe CSV export, and whitelist support.
- **Snapshots & Diff**: Store snapshots locally in IndexedDB, or optionally sync AES-256-GCM encrypted snapshots to PostgreSQL with Row Level Security.
- **Authentication & Rate Limiting**: Auth.js v5 (Google OAuth + Resend magic link) with `@upstash/ratelimit` and hard account deletion.

## Tech Stack

- **Framework**: Next.js 15.5 (App Router, Turbopack), React 19, TypeScript 5, Tailwind CSS v4
- **Auth & DB**: Auth.js v5 (`next-auth`), `@auth/pg-adapter`, PostgreSQL (`pg`)
- **Rate Limiting & Parsing**: `@upstash/ratelimit`, `@upstash/redis`, `fflate`, `zod`
- **Testing**: Vitest, ESLint

## Prerequisites

- Node.js 20+ and npm
- Optional: PostgreSQL, Upstash Redis, Google OAuth, and Resend credentials (only needed for cloud snapshot sync and auth)

## Installation & Running

```bash
git clone https://github.com/TheAbhayAlgorithms/trackurInsta.git
cd trackurInsta
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Available scripts in `package.json`:

- `npm run dev` — Start development server (`next dev --turbopack`)
- `npm run build` — Build for production (`next build --turbopack`)
- `npm run start` — Start production server
- `npm run lint` — Run ESLint
- `npm test` — Run Vitest suite (`vitest run`)

## Environment Variables

Optional for cloud auth/sync (referenced in `src/auth.config.ts` and `src/app/login/page.tsx`):

| Variable | Purpose |
| :--- | :--- |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | Google OAuth sign-in |
| `AUTH_RESEND_KEY` / `EMAIL_FROM` | Resend magic-link email sign-in |

## Tests

```bash
npm test
```

## Folder Structure

```text
.
├── public/         # Static assets
├── src/
│   ├── app/        # Next.js App Router pages, account, login, and Auth.js route
│   └── auth.config.ts
├── SECURITY.md     # Security documentation
└── vitest.config.ts
```

## Contributing

1. Fork the repository and create a feature branch.
2. Run `npm run lint`, `npm test`, and `npm run build` before opening a pull request.
