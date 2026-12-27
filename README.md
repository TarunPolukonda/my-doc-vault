# My Doc Vault

Mobile-friendly website to **upload documents** and **open them from links** — built for sharing in **WhatsApp** using **free** hosting and storage.

**Deploying?** See **[DEPLOYMENT.md](./DEPLOYMENT.md)** for all **npm packages**, **Supabase/SQL**, **environment variables**, and **build commands** in one place.

---

## What you need (overview)

| # | Account / tool | Where to sign up | Cost | Used for |
|---|----------------|------------------|------|----------|
| 1 | **Supabase** | [https://supabase.com](https://supabase.com) | Free tier | Storing your files + document list in a database |
| 2 | **GitHub** (optional but recommended) | [https://github.com/signup](https://github.com/signup) | Free | Holding your project code for deploy |
| 3 | **Vercel** | [https://vercel.com/signup](https://vercel.com/signup) | Free Hobby plan | Hosting the website on the internet (HTTPS) |
| 4 | **Node.js** on your PC | [https://nodejs.org](https://nodejs.org) (LTS) | Free | Running the app locally before deploy |

You do **not** need a WhatsApp Business account. Normal WhatsApp shares your **website link** in chat.

**WhatsApp does not store your files** — it only opens your HTTPS link in the phone browser.

---

## Logins (built-in accounts)

| Username | Default password | Access |
|----------|------------------|--------|
| `user1` | `1234` | Only files **user1** uploaded |
| `user2` | `1234` | Only files **user2** uploaded |
| `user3` | `1234` | Only files **user3** uploaded |
| `user4` | `1234` | Only files **user4** uploaded |
| `admin` | `1234` | **All** users’ files — upload, view, rename, delete |

Passwords are stored **hashed** in Supabase (`app_users` table). Change them in the database when ready (see [Update usernames and passwords in the database](#update-usernames-and-passwords-in-the-database)).

## How it works (after setup)

1. Open your site → **Sign in** (`/login`) as `user1`–`user4` or `admin`.
2. Upload a PDF, photo, or Office file (saved under your username).
3. Tap **Share on WhatsApp** — link looks like `https://your-site/d/abc-123`.
4. Opening the link requires **login**; only the **owner** or **admin** can view, download, rename, or delete.

Give each person their own username (`user1` … `user4`). Do not share one login unless you want shared access.

### Features

| Feature | Description |
|---------|-------------|
| **Login** | user1–user4 + admin (passwords in DB) |
| **Per-user files** | Users see only their uploads |
| **Admin** | Sees all files, owner label, rename, delete any |
| Upload progress | Progress bar on slow mobile networks |
| Download | Save any file type to your phone |
| WhatsApp share | One tap to share link in chat |
| QR code | Scan to open the link (sign-in still required) |
| PWA | Add to home screen like an app |

---

## Step 1 — Create a Supabase account and project

Supabase holds your uploaded files and metadata. This is the only place that must be configured for uploads to work.

### 1.1 Sign up

1. Go to **[https://supabase.com/dashboard](https://supabase.com/dashboard)**.
2. Click **Start your project** / **Sign in**.
3. Sign up with **GitHub**, **Google**, or email (all free).

### 1.2 Create a new project

1. In the dashboard, click **New project**.
2. Choose your **Organization** (create one if asked — free).
3. Fill in:
   - **Name**: e.g. `my-doc-vault`
   - **Database password**: choose a strong password and **save it somewhere safe** (you need it for direct DB access; this app uses API keys instead).
   - **Region**: pick the closest to you (e.g. Southeast Asia / South Asia if available).
4. Click **Create new project** and wait ~2 minutes until status is **Active**.

### 1.3 Create database tables and enable encryption (SQL)

1. In the left sidebar, open **SQL Editor**.
2. Click **New query**.
3. Open [`supabase/schema.sql`](./supabase/schema.sql), copy **all** SQL, paste, click **Run**. You should see **Success**.

This creates:

- `app_users` — login names and **password hashes** (not plain text passwords)
- `documents` — file metadata and `owner_username` (who uploaded)

### 1.3b Create default users (user1–user4 + admin)

1. Still in **SQL Editor**, open a **new query**.
2. Copy all of [`supabase/seed-users.sql`](./supabase/seed-users.sql), paste, **Run**.

This inserts five accounts. **Every account starts with password `1234`.** Change passwords soon using the guide below.

### 1.3c Login verification function (required)

Passwords in the database use PostgreSQL `crypt()`. The app checks them with this function (not plain text in the UI).

1. SQL Editor → **New query**
2. Run all of [`supabase/verify-login-function.sql`](./supabase/verify-login-function.sql)

**Skip this step and every login will fail** with “Invalid username or password” even for `admin`.

**Already ran an older `schema.sql` without logins?** Run [`supabase/migrate-to-login.sql`](./supabase/migrate-to-login.sql), then `seed-users.sql`, then `verify-login-function.sql`.

### 1.4 Create a storage bucket for files

1. In the left sidebar, open **Storage**.
2. Click **New bucket**.
3. Settings:
   - **Name**: `documents` (must be exactly this name)
   - **Public bucket**: turn **ON** (so shared links can load files in the browser)
4. Click **Create bucket**.

You do not need extra storage policies for this app — uploads run on the server with the **service role** key.

### 1.5 Copy API keys (important)

1. Left sidebar → **Project Settings** (gear icon at bottom).
2. Click **API** under Configuration.
3. Copy and save these in a notepad (you will paste them into `.env.local` soon):

| Field in Supabase | Environment variable in this app |
|-------------------|----------------------------------|
| **Project URL** | `NEXT_PUBLIC_SUPABASE_URL` |
| **anon public** key | `NEXT_PUBLIC_SUPABASE_ANON_KEY` |
| **service_role** key (click Reveal) | `SUPABASE_SERVICE_ROLE_KEY` |

**Warning:** Never put `SUPABASE_SERVICE_ROLE_KEY` in client code, screenshots, or public repos. It bypasses security rules. This app only uses it on the server (API routes).

### 1.6 Free tier limits (Supabase)

- About **1 GB** file storage on free plan (shared by all uploads).
- See current limits: [Supabase pricing](https://supabase.com/pricing).

---

## Step 2 — Configure the app on your computer

### 2.1 Install Node.js (if you do not have it)

1. Download **LTS** from [https://nodejs.org](https://nodejs.org).
2. Run the installer (defaults are fine).
3. Open **PowerShell** or **Command Prompt** and check:

```powershell
node -v
npm -v
```

You should see version numbers (Node 18+ recommended).

### 2.2 Open the project folder

```powershell
cd C:\Users\ptarun\Projects\my-doc-vault
```

(Use your actual path if you moved the folder.)

### 2.3 Create environment file

1. Copy the example file:

```powershell
copy .env.example .env.local
```

2. Edit `.env.local` in Notepad or Cursor and fill in values from Supabase Step 1.5:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# For local testing only — change after deploy
NEXT_PUBLIC_SITE_URL=http://localhost:3000

# Random secret for login cookies — at least 32 characters
AUTH_SECRET=replace-with-long-random-string-min-32-chars
```

| Variable | Required | What it does |
|----------|----------|--------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Connects to your Supabase project |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Public key (reserved for future client features) |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Server uploads/downloads/deletes (keep secret) |
| `NEXT_PUBLIC_SITE_URL` | Yes for WhatsApp links | Base URL used in shared links |
| `AUTH_SECRET` | **Yes** | Signs login session cookies after password check |

### 2.4 Install dependencies and run locally

```powershell
npm install
npm run dev
```

- If `npm install` fails with **certificate / SSL** errors (common on corporate networks with Zscaler), run the install on your home network or ask IT for the npm/Node trust certificate setup.
- When the server starts, open **[http://localhost:3000](http://localhost:3000)** → you should land on **Sign in**.
- Log in as `user1` / password `1234`, upload a test file, sign in as `admin` and confirm you see all files.

### 2.5 Test from your phone on the same Wi‑Fi (optional)

1. On Windows, find your PC IP: `ipconfig` → look for **IPv4** (e.g. `192.168.1.10`).
2. In `.env.local`, set `NEXT_PUBLIC_SITE_URL=http://192.168.1.10:3000` (your IP).
3. Restart `npm run dev`.
4. On your phone browser, open `http://192.168.1.10:3000`.

Note: WhatsApp links to **HTTP** LAN URLs only work for you on that network. For real WhatsApp sharing with others, deploy with **HTTPS** (Step 3).

---

## Step 3 — Put the site on the internet (Vercel, free)

Vercel gives you a URL like `https://my-doc-vault.vercel.app` with HTTPS — required for reliable mobile and WhatsApp use.

### 3.1 Create a GitHub account and repository (if needed)

1. Sign up: **[https://github.com/signup](https://github.com/signup)**.
2. Install **Git** for Windows if needed: [https://git-scm.com/download/win](https://git-scm.com/download/win).
3. Create a new repository on GitHub:
   - **[https://github.com/new](https://github.com/new)**
   - Name: e.g. `my-doc-vault`
   - **Private** is recommended (your code is not public).
   - Do **not** add README/license if this folder already has files.

4. Push your project from PowerShell (replace `YOUR_USER`):

```powershell
cd C:\Users\ptarun\Projects\my-doc-vault
git add .
git commit -m "Initial Doc Vault app"
git branch -M main
git remote add origin https://github.com/YOUR_USER/my-doc-vault.git
git push -u origin main
```

`.env.local` is in `.gitignore` and will **not** be pushed (your keys stay safe).

### 3.2 Create a Vercel account

1. Go to **[https://vercel.com/signup](https://vercel.com/signup)**.
2. Sign up with **GitHub** (easiest for deploy).
3. Authorize Vercel to access your GitHub when asked.

### 3.3 Import and deploy the project

1. Open **[https://vercel.com/new](https://vercel.com/new)**.
2. **Import** your `my-doc-vault` GitHub repository.
3. **Framework Preset** should be **Next.js** (auto-detected).
4. Before clicking Deploy, expand **Environment Variables** and add:

| Name | Value |
|------|--------|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Your Supabase service_role key |
| `AUTH_SECRET` | Same long random string as in `.env.local` |
| `NEXT_PUBLIC_SITE_URL` | Leave empty for first deploy; set after Step 3.4 |

5. Click **Deploy** and wait until the build finishes.

### 3.4 Set your public site URL

1. After deploy, Vercel shows a URL, e.g. `https://my-doc-vault-abc.vercel.app`.
2. In Vercel: **Project → Settings → Environment Variables**.
3. Add or edit:
   - `NEXT_PUBLIC_SITE_URL` = `https://my-doc-vault-abc.vercel.app` (your real URL, no trailing slash)
4. **Redeploy**: **Deployments** → latest deployment → **⋯** → **Redeploy**.

Shared WhatsApp links now use the correct HTTPS address.

### 3.5 Custom domain (optional, still free on many registrars)

- Vercel → **Project → Settings → Domains** → add your domain and follow DNS instructions.

---

## Step 4 — Use on mobile and WhatsApp

1. On your phone, open your Vercel URL → **Sign in** as the right user (`user1` … `user4`).
2. Upload a document (it belongs to that user only).
3. Tap **Share on WhatsApp** and pick a chat.
4. The recipient opens the link → **Sign in** with their own account (or `admin`).
5. Only the **uploader** or **admin** can open the file; tap **Download file** to save.

**Admin on phone:** sign in as `admin` to see **All files**, rename any title, or delete.

### Add to home screen (app-like icon)

| Phone | Steps |
|-------|--------|
| **Android (Chrome)** | Menu (⋮) → **Install app** or **Add to Home screen** |
| **iPhone (Safari)** | Share → **Add to Home Screen** |

### QR code

On the document or share screen, tap **Show QR code** so another phone can scan and open the link.

---

## Quick checklist

- [ ] Supabase project created and **Active**
- [ ] Ran `supabase/schema.sql` in SQL Editor
- [ ] Storage bucket **`documents`** created as **public**
- [ ] Copied URL, anon key, and **service_role** key into `.env.local`
- [ ] Ran `supabase/seed-users.sql` (or your custom usernames in `app_users`)
- [ ] Ran `supabase/verify-login-function.sql`
- [ ] Set `AUTH_SECRET` in `.env.local` and Vercel
- [ ] `npm install` && `npm run dev` — upload works locally
- [ ] Code on GitHub (optional)
- [ ] Vercel deploy with all environment variables
- [ ] `NEXT_PUBLIC_SITE_URL` set to Vercel HTTPS URL and **redeployed**
- [ ] Tested upload + WhatsApp share on your phone

---

## Troubleshooting

| Problem | What to check |
|---------|----------------|
| **Upload failed / Server not configured** | `.env.local` or Vercel env vars missing or wrong. Restart dev server after editing `.env.local`. |
| **Invalid username or password** | (1) Run [`verify-login-function.sql`](./supabase/verify-login-function.sql). (2) Ensure `password_hash` is a **hash**, not plain text — run [`reset-passwords-1234.sql`](./supabase/reset-passwords-1234.sql) to set all passwords back to `1234`. (3) Username must match `app_users.username` exactly (login list is loaded from DB). |
| **Unauthorized / redirect to login** | Session expired — sign in again. Set `AUTH_SECRET` on Vercel and redeploy. |
| **Forbidden on a document link** | Signed in as another user; only owner or `admin` can open that file. |
| **Bucket not found** | Supabase Storage bucket must be named exactly `documents`. |
| **File uploads but link 404** | SQL table not created — run `schema.sql` again. |
| **WhatsApp link shows wrong URL** | Set `NEXT_PUBLIC_SITE_URL` to your live HTTPS URL and redeploy. |
| **npm certificate error** (`UNABLE_TO_GET_ISSUER_CERT_LOCALLY`) | Your network (often **Zscaler**/corporate SSL) blocks npm until Node trusts the company root CA. Fix options: (1) run `npm install` on home/mobile hotspot; (2) ask IT for the corporate root `.pem` and set `NODE_EXTRA_CA_CERTS=C:\path\to\corp-root.pem` in PowerShell before `npm install`; (3) configure npm `cafile` to that cert — see [npm ca docs](https://docs.npmjs.com/cli/v10/using-npm/config#cafile). The `devdir` warning in npm is harmless. |
| **PDF does not preview on iPhone** | Use **Download file** or **Open in new tab**; iOS Safari sometimes limits inline PDFs. |
| **QR code does not load** | Needs internet; QR image is generated by a public API (`api.qrserver.com`). |

---

## Project limits

- Default max upload: **25 MB** per file (change `MAX_UPLOAD_BYTES` in [`src/lib/documents.ts`](./src/lib/documents.ts) and upload route if needed).
- Supabase free storage is shared across all files.
- File list comes from the database (per user or all for admin).

---

## Update usernames and passwords in the database

All login accounts live in **`public.app_users`** in Supabase (not in `.env` files). Passwords are stored as **hashes** — you never store plain `1234` in a column; you store the output of `crypt()` or bcrypt.

### Where to run SQL

1. Open **[Supabase Dashboard](https://supabase.com/dashboard)** → your project.
2. **SQL Editor** → **New query** → paste → **Run**.

You can also use **Table Editor** → `app_users` to **view** usernames and roles (password column is a long hash string).

### Login list vs database

The **login screen loads usernames from `app_users`** (`GET /api/auth/usernames`). Editing only a `.sql` file on your PC does not change the database until you **Run** that SQL in Supabase. If you renamed users in the DB, refresh the login page — you should see the new names.

Do **not** put plain passwords in `password_hash`. Only use `crypt('yourpassword', gen_salt('bf'))` or a bcrypt hash from `scripts/hash-password.mjs`.

### Change one user’s password (recommended: SQL + `crypt`)

Requires [`verify-login-function.sql`](./supabase/verify-login-function.sql). Use [`supabase/update-user-password.sql`](./supabase/update-user-password.sql) as a template:

```sql
update public.app_users
set password_hash = crypt('MyNewPassword99', gen_salt('bf'))
where username = 'user1';
```

Repeat for each user (`user2`, `user3`, `user4`, `admin`). Use a **strong** password for `admin`.

**Examples:**

```sql
-- user2 new password
update public.app_users
set password_hash = crypt('BlueTeam2026!', gen_salt('bf'))
where username = 'user2';

-- admin new password
update public.app_users
set password_hash = crypt('AdminOnly_Secret!', gen_salt('bf'))
where username = 'admin';
```

No app redeploy is needed for password-only changes — only the database updates.

### Change password using Node (if `crypt()` login fails)

Some environments need hashes from the same library as the app:

```powershell
cd C:\Users\ptarun\Projects\my-doc-vault
npm install
node scripts/hash-password.mjs "MyNewPassword99"
```

Copy the printed `update public.app_users set password_hash = '...'` into Supabase SQL Editor and set `USERNAME`.

### Rename a username (advanced)

Usernames are primary keys. Files point to `owner_username`, so rename in order:

```sql
begin;
update public.documents set owner_username = 'user1a' where owner_username = 'user1';
update public.app_users set username = 'user1a' where username = 'user1';
commit;
```

Or create a new row in `app_users` and leave old files on the old name.

### Add a new user

See [`supabase/add-user.sql`](./supabase/add-user.sql):

```sql
insert into public.app_users (username, password_hash, role) values
  ('user5', crypt('TheirPassword', gen_salt('bf')), 'user');
```

To add another **admin**:

```sql
update public.app_users set role = 'admin' where username = 'user2';
```

### Promote / demote admin

```sql
update public.app_users set role = 'admin' where username = 'user4';
update public.app_users set role = 'user' where username = 'admin';  -- only if another admin exists
```

### Default accounts reference

| Column | Meaning |
|--------|---------|
| `username` | What you pick on the login screen (`user1`, `admin`, …) |
| `password_hash` | Bcrypt hash — set via `crypt('plaintext', gen_salt('bf'))` |
| `role` | `user` = own files only; `admin` = all files |

---

## Security note

- **Passwords** live only in Supabase `app_users.password_hash`. Change default `1234` before production use.
- **Sessions** use `AUTH_SECRET` on the server (Vercel / `.env.local`) — keep it secret and long.
- **Links** still use random document IDs; opening a link requires a valid **login** as owner or admin.
- The storage bucket is **public** at the Supabase URL level; the app enforces access. Use strong passwords and HTTPS (Vercel).

---

## Local development commands

```powershell
npm run dev      # Start dev server at http://localhost:3000
npm run build    # Production build test
npm run start    # Run production build locally
```

## Test logins and database (smoke test)

After `.env.local` is filled and Supabase SQL (`schema`, `seed-users`, `verify-login-function`) is run:

```powershell
npm install
npm run test:smoke
```

This checks: env vars, `app_users` / `documents` tables, password hashes, `verify_app_user` RPC, and (optional) HTTP login.

With the dev server running in another terminal:

```powershell
$env:BASE_URL="http://localhost:3000"
npm run test:smoke
```

If RPC fails, run [`supabase/reset-passwords-1234.sql`](./supabase/reset-passwords-1234.sql) and test again with password `1234`.

---

## File reference

| Path | Purpose |
|------|---------|
| [**`DEPLOYMENT.md`**](./DEPLOYMENT.md) | **All dependencies, libraries, env vars, deploy steps** |
| [`supabase/schema.sql`](./supabase/schema.sql) | Tables `app_users` + `documents` |
| [`supabase/seed-users.sql`](./supabase/seed-users.sql) | user1–user4 + admin, password `1234` |
| [`supabase/verify-login-function.sql`](./supabase/verify-login-function.sql) | **Required** — checks `crypt()` passwords |
| [`supabase/reset-passwords-1234.sql`](./supabase/reset-passwords-1234.sql) | Reset all users to password `1234` |
| [`supabase/update-user-password.sql`](./supabase/update-user-password.sql) | Template to change passwords |
| [`supabase/add-user.sql`](./supabase/add-user.sql) | Add users or change roles |
| [`supabase/migrate-to-login.sql`](./supabase/migrate-to-login.sql) | Upgrade old projects |
| [`scripts/hash-password.mjs`](./scripts/hash-password.mjs) | Generate bcrypt hash for SQL UPDATE |
| [`.env.example`](./.env.example) | Supabase + `AUTH_SECRET` |
| [`public/manifest.json`](./public/manifest.json) | PWA / home screen metadata |

---

## Cost summary

| Service | Typical cost for personal use |
|---------|-------------------------------|
| Supabase | $0 on free tier |
| Vercel | $0 on Hobby |
| GitHub | $0 for private repos |
| WhatsApp | $0 (normal app) |

You only pay if you exceed free limits or add paid domains/hosting upgrades.