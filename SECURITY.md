# Security Policy & Data Flow

## Data Flow

1. **Client-Side Export Parsing (Browser & Web Worker)**
   - Users drop an official Instagram `.zip` export (max 50 MB) or `followers_1.json` + `following.json` into the browser.
   - Files are transferred to a dedicated Web Worker (`src/workers/export-parser.worker.ts`).
   - `fflate` filters ZIP entries before inflation:
     - Entry count is capped at `5,000`.
     - Only `followers_*.json` and `following.json` are extracted; all other files and `__MACOSX/` entries are skipped.
     - Declared and actual uncompressed sizes are capped at `100 MB` to prevent zip bombs.
   - Parsed JSON is validated with strict Zod schemas (`src/lib/instagram/parser.ts`). Profile URLs are canonicalized to `https://www.instagram.com/<username>`.

2. **Storage Modes**
   - **Local only (default):** Snapshots and whitelists are stored in browser IndexedDB (`src/lib/storage/local-db.ts`). No export data leaves the device.
   - **Sync snapshots (optional):** Authenticated requests to `/api/snapshots` are validated with Zod, rate-limited via Upstash Redis, and executed inside a Postgres transaction with `app.current_user_id` set for Row Level Security (`src/db/schema.sql`).
   - **Envelope Encryption:** Each user gets a random 256-bit Data Encryption Key (DEK), wrapped with `ENCRYPTION_MASTER_KEY` (AES-256-GCM) and stored in `user_keys`. Snapshot username lists are encrypted with the user's DEK (AES-256-GCM, 96-bit random IV, 128-bit auth tag) before storage.

3. **Authentication & Session Security**
   - Auth.js v5 with Google OAuth and email magic links (no password storage).
   - Session cookies are `httpOnly`, `SameSite=Lax`, and `Secure` in production.
   - `src/middleware.ts` protects all routes except `/` and `/login`, and attaches per-request cryptographic nonces for `Content-Security-Policy`.
   - `next.config.ts` enforces HSTS, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and `frame-ancestors 'none'`.

4. **Logging & Output Safety**
   - Usernames, file contents, keys, and tokens are never logged.
   - Rendered usernames are escaped by React and validated against `[a-zA-Z0-9._]`.
   - CSV exports escape leading `=`, `+`, `-`, `@`, `\t`, and `\r` characters to prevent spreadsheet formula injection.
