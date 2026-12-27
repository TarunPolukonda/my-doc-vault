# Deployment — dependencies, stack, and direct deploy

Use this when you upload the project folder or connect a repo to a host (Vercel, VPS, Docker, etc.). Everything the app needs is listed below.

---

## Runtime requirements

| Requirement | Version / notes |
|-------------|-----------------|
| **Node.js** | **20.x LTS** or newer (22 LTS recommended) |
| **npm** | 10+ (ships with Node) |
| **PostgreSQL** | Via **Supabase** (you do not install Postgres yourself) |
| **HTTPS** | Required for production (cookies, mobile, WhatsApp) |

`package.json` declares:

```json
"engines": { "node": ">=20.0.0" }
```

---

## npm packages (install with `npm install`)

### Production dependencies (`dependencies`)

These are **required** on the server at build and runtime.

| Package | Version (in package.json) | Purpose in this project |
|---------|---------------------------|-------------------------|
| **next** | ^15.1.0 | Web framework (App Router, API routes, SSR, middleware) |
| **react** | ^19.0.0 | UI library |
| **react-dom** | ^19.0.0 | React DOM rendering |
| **@supabase/supabase-js** | ^2.49.1 | Supabase client — database, storage, RPC (`verify_app_user`) |
| **jose** | ^6.0.11 | Sign and verify JWT **login session** cookies (`AUTH_SECRET`) |
| **bcryptjs** | ^3.0.2 | Fallback password check if hashes were created with Node (`hash-password.mjs`) |

No other npm packages are imported in application code.

### Dev dependencies (`devDependencies`)

Needed to **build** the app; not required at runtime on some hosts (Vercel runs build on their servers).

| Package | Purpose |
|---------|---------|
| **typescript** | Type checking and compile |
| **@types/node** | Node.js types |
| **@types/react**, **@types/react-dom** | React types |
| **@types/bcryptjs** | bcryptjs types |
| **tailwindcss** | Utility CSS |
| **postcss** | CSS pipeline for Tailwind |
| **eslint**, **eslint-config-next** | Linting (`npm run lint`) |

### Built-in (no npm install)

| Module | Where used |
|--------|------------|
| **Node `crypto`** | (reserved; session uses `jose`) |
| **Browser APIs** | `fetch`, `FormData`, `XMLHttpRequest` (upload progress), `localStorage` / `sessionStorage` not used for auth (httpOnly cookies) |
| **Next.js built-ins** | `next/link`, `next/navigation`, `next/server`, `next/headers`, `next/image` config in `next.config.ts` |

---

## External services (not npm)

| Service | Required? | Role |
|---------|-----------|------|
| **Supabase** | **Yes** | Postgres (`app_users`, `documents`), Storage bucket `documents`, SQL function `verify_app_user` |
| **Vercel** (or other Node host) | **Yes** for public URL | Runs `next build` + `next start` or serverless |
| **GitHub** | Optional | Source control / Vercel Git deploy |
| **api.qrserver.com** | Optional | QR images on share screen only; app works if blocked (QR button fails) |
| **WhatsApp** | N/A | Client app; only opens your HTTPS links |

---

## Supabase / database (PostgreSQL)

### Extension

| Extension | Purpose |
|-----------|---------|
| **pgcrypto** | `crypt()`, `gen_salt('bf')` for password hashes |

### SQL scripts (run in Supabase SQL Editor, in order)

| File | Purpose |
|------|---------|
| `supabase/schema.sql` | Tables `app_users`, `documents` |
| `supabase/seed-users.sql` | Default users (password `1234`) — customize before run |
| `supabase/verify-login-function.sql` | **Required** for login |
| `supabase/migrate-to-login.sql` | Only if upgrading an old project |
| `supabase/reset-passwords-1234.sql` | Reset all passwords to `1234` |
| `supabase/update-user-password.sql` | Template for password changes |
| `supabase/add-user.sql` | Add users / change roles |

### Storage

- Bucket name: **`documents`**
- **Public bucket**: ON (files loaded in browser after login)

---

## Environment variables (production)

Set these on your host (Vercel → Project → Settings → Environment Variables). Copy from [`.env.example`](./.env.example).

| Variable | Required | Secret? | Description |
|----------|----------|---------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | No | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Low | Supabase anon key (public in client bundle if used later) |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | **Yes** | Server-only; full DB/storage access |
| `NEXT_PUBLIC_SITE_URL` | Yes | No | Public site URL, no trailing slash (WhatsApp links) |
| `AUTH_SECRET` | Yes | **Yes** | 32+ random characters; signs session cookies |

**Do not commit** `.env.local`. It is in `.gitignore`.

Optional (testing only):

| Variable | Purpose |
|----------|---------|
| `SMOKE_TEST_PASSWORD` | Override default `1234` in `npm run test:smoke` |
| `BASE_URL` | e.g. `http://localhost:3000` for HTTP part of smoke test |

---

## Build and start commands

```bash
npm install          # installs all dependencies + devDependencies
npm run build        # production build (.next/)
npm run start        # serve on PORT (default 3000)
```

Development:

```bash
npm run dev          # localhost:3000 with Turbopack
npm run test:smoke   # Supabase + login checks (needs .env.local)
npm run lint         # ESLint
```

---

## Deploy to Vercel (recommended)

1. Push project to GitHub (or import folder).
2. **Framework preset:** Next.js (auto).
3. **Build command:** `npm run build` (default)
4. **Output:** Next.js default
5. **Install command:** `npm install` (default)
6. Add all **environment variables** from the table above.
7. Deploy → set `NEXT_PUBLIC_SITE_URL` to your `*.vercel.app` URL → **Redeploy**.

Node version on Vercel: **20.x** (Project Settings → General → Node.js Version).

---

## Deploy to a VPS / own server (direct)

1. Install **Node.js 20+** on the server.
2. Clone or copy the project directory.
3. Create `.env.local` or export env vars (same names as above).
4. Run:

```bash
npm ci || npm install
npm run build
npm run start
```

5. Put **nginx** or **Caddy** in front with HTTPS, proxy to `http://127.0.0.1:3000`.
6. Use **pm2** or **systemd** to keep `npm run start` running:

```bash
npx pm2 start npm --name doc-vault -- start
```

---

## Project files the host uses

| Path | Role |
|------|------|
| `package.json` | Dependency manifest and scripts |
| `package-lock.json` | Recommended after first `npm install` (lock versions for reproducible deploy) |
| `next.config.ts` | Next.js config (Supabase image hostnames) |
| `tsconfig.json` | TypeScript |
| `tailwind.config.ts`, `postcss.config.mjs` | Styles |
| `public/` | Static assets (`manifest.json`, `icon.svg`) |
| `src/` | Application source |
| `.env.example` | Env template (not loaded automatically; copy to `.env.local` locally or set vars on host) |

---

## Transitive dependencies

`npm install` also installs **transitive** packages (dependencies of `next`, `@supabase/supabase-js`, etc.). You do not list them manually; `package.json` + lockfile define the full tree.

To see the tree after install:

```bash
npm ls --depth=0
```

---

## What this project does **not** use

- No Redis, MongoDB, or separate auth service  
- No Prisma / Drizzle ORM  
- No Redux / Zustand  
- No UI component library (MUI, shadcn) — Tailwind only  
- No Docker file in repo (you can add your own)  
- No WhatsApp Business API  

---

## Pre-deploy checklist

- [ ] `npm install` && `npm run build` succeed on your machine  
- [ ] Supabase: `schema.sql`, `seed-users.sql`, `verify-login-function.sql` executed  
- [ ] Storage bucket `documents` (public)  
- [ ] All env vars set on the host  
- [ ] `NEXT_PUBLIC_SITE_URL` matches live HTTPS URL  
- [ ] `npm run test:smoke` passes  
- [ ] Login as user + admin on production URL  

---

## Quick copy: full `dependencies` block

For reference, your `package.json` runtime stack is:

```json
"dependencies": {
  "bcryptjs": "^3.0.2",
  "@supabase/supabase-js": "^2.49.1",
  "jose": "^6.0.11",
  "next": "^15.1.0",
  "react": "^19.0.0",
  "react-dom": "^19.0.0"
}
```

After cloning, run **`npm install`** once before deploy so the host (or you) has `node_modules` or a successful CI install.