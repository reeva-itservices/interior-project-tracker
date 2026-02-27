# Residential Interior Project Tracker

A personal web app to track residential interior design projects — rooms, budgets, agencies, tasks, documents, snags, and collaboration — all in one place.

**Tech stack:** Next.js 15 (App Router) · Supabase (Auth + Postgres + Storage) · Shadcn/ui · Tailwind CSS v4 · TypeScript

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Local Setup](#local-setup)
3. [Supabase Configuration](#supabase-configuration)
   - [Create Supabase Project](#1-create-supabase-project)
   - [Run Database Migrations](#2-run-database-migrations)
   - [Configure Google OAuth](#3-configure-google-oauth)
   - [Create Storage Bucket](#4-create-storage-bucket)
4. [Environment Variables](#environment-variables)
5. [Running Locally](#running-locally)
6. [Deployment on Vercel](#deployment-on-vercel)
7. [Post-Deployment Checklist](#post-deployment-checklist)
8. [Project Structure](#project-structure)
9. [Customization](#customization)

---

## Prerequisites

- **Node.js** 18.17+ (recommended: 20 LTS)
- **npm** 9+ (comes with Node.js)
- A **Supabase** account (free tier works): https://supabase.com
- A **Google Cloud** project (for OAuth): https://console.cloud.google.com
- A **Vercel** account (for deployment): https://vercel.com

---

## Local Setup

```bash
# 1. Clone the repo
git clone <your-repo-url>
cd InteriorProjectTracker

# 2. Install dependencies
npm install

# 3. Copy environment template
cp .env.example .env.local
```

---

## Supabase Configuration

### 1. Create Supabase Project

1. Go to https://supabase.com/dashboard and click **New Project**.
2. Pick an organization, give it a name (e.g. `interior-tracker`), choose a region close to you, and set a database password.
3. Wait for provisioning to finish.
4. Go to **Project Settings → API** and copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public** key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role** key → `SUPABASE_SERVICE_ROLE_KEY` (keep this secret!)

### 2. Run Database Migrations

The SQL migrations are in `supabase/migrations/`. Run them **in order** via the Supabase SQL Editor:

1. Open **SQL Editor** in your Supabase dashboard.
2. Run each file one by one, in this order:

| Order | File | What it creates |
|-------|------|----------------|
| 1 | `001_profiles.sql` | `profiles` table, auth trigger |
| 2 | `002_projects.sql` | `projects` table with RLS |
| 3 | `003_rooms.sql` | `rooms` table with RLS |
| 4 | `004_budget.sql` | `work_categories`, `agencies`, `contracts`, `expenses` |
| 5 | `005_tasks.sql` | `tasks` table with priority, status, Kanban ordering |
| 6 | `006_documents_snags.sql` | `documents`, `snags` tables |
| 7 | `007_collaboration.sql` | `project_shares`, `room_shares`, `public_links`, `activity_log`, `notifications` |
| 8 | `008_storage.sql` | Creates `project-files` storage bucket + RLS policies |

> **Tip:** Open each `.sql` file, copy the full contents, paste into the SQL Editor, and click **Run**. Ensure there are no errors before proceeding to the next file.

#### Alternative: Supabase CLI

If you have the Supabase CLI installed:

```bash
# Link to your project
npx supabase link --project-ref <your-project-ref>

# Push all migrations
npx supabase db push
```

### 3. Configure Google OAuth

#### A. Google Cloud Console

1. Go to https://console.cloud.google.com/apis/credentials
2. Create a new project (or select existing one).
3. Go to **OAuth consent screen** → choose **External** → fill in app name and email.
4. Go to **Credentials** → **Create Credentials** → **OAuth client ID**.
5. Application type: **Web application**.
6. Add **Authorized redirect URIs**:
   - For local dev: `http://localhost:3000/auth/callback`
   - For Supabase: `https://<your-project-ref>.supabase.co/auth/v1/callback`
   - For production: `https://your-domain.com/auth/callback`
7. Copy the **Client ID** and **Client Secret**.

#### B. Supabase Auth Settings

1. In Supabase Dashboard, go to **Authentication → Providers → Google**.
2. Toggle **Enable Google** ON.
3. Paste your **Client ID** and **Client Secret**.
4. Save.

#### C. Redirect URL Configuration

In Supabase Dashboard → **Authentication → URL Configuration**:
- **Site URL:** `http://localhost:3000` (change to production URL later)
- **Redirect URLs:** Add both:
  - `http://localhost:3000/auth/callback`
  - `https://your-production-domain.com/auth/callback`

### 4. Create Storage Bucket

The migration `008_storage.sql` creates the `project-files` bucket automatically. If it wasn't created:

1. Go to **Storage** in the Supabase dashboard.
2. Click **New Bucket**.
3. Name: `project-files`
4. Set to **Private** (not public).
5. Click **Create**.

---

## Environment Variables

Edit `.env.local` with your values:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...your-anon-key
SUPABASE_SERVICE_ROLE_KEY=eyJ...your-service-role-key

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Email whitelist (comma-separated, optional — leave empty to allow all authenticated users)
ALLOWED_EMAILS=your-email@gmail.com,another@example.com
```

| Variable | Required | Description |
|----------|----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase anonymous (public) API key |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Supabase service role key (server-side only) |
| `NEXT_PUBLIC_APP_URL` | Yes | Your app's base URL |
| `ALLOWED_EMAILS` | No | Comma-separated email addresses allowed to sign in. If empty, all authenticated Google users can access the app. |

---

## Running Locally

```bash
# Start the dev server
npm run dev
```

Open http://localhost:3000 — you'll see the login page. Sign in with Google.

---

## Deployment on Vercel

### Step 1: Push to GitHub

```bash
git add .
git commit -m "Initial commit"
git push origin main
```

### Step 2: Import on Vercel

1. Go to https://vercel.com/new
2. Import your GitHub repository.
3. Framework Preset: **Next.js** (auto-detected).
4. **Environment Variables** — add all variables from `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_APP_URL` → set to your Vercel domain (e.g. `https://your-app.vercel.app`)
   - `ALLOWED_EMAILS` → your email(s)
5. Click **Deploy**.

### Step 3: Update Redirect URLs

After deployment, update these URLs:

1. **Supabase Dashboard → Authentication → URL Configuration:**
   - **Site URL:** `https://your-app.vercel.app`
   - **Redirect URLs:** Add `https://your-app.vercel.app/auth/callback`

2. **Google Cloud Console → Credentials → Your OAuth Client:**
   - Add to **Authorized redirect URIs:**
     - `https://your-app.vercel.app/auth/callback`
     - `https://<your-project-ref>.supabase.co/auth/v1/callback`

---

## Post-Deployment Checklist

- [ ] Verify Google sign-in works on production
- [ ] Confirm email whitelist is working (try with an allowed & disallowed email)
- [ ] Create a test project and verify all features
- [ ] Test sharing: invite another user by email
- [ ] Test public link sharing
- [ ] Upload a document to verify Storage is working
- [ ] Report a snag with photos
- [ ] Check Kanban drag-and-drop
- [ ] Verify budget calculations
- [ ] Test on mobile (responsive design)

---

## Project Structure

```
src/
├── app/
│   ├── (auth)/login/          # Login page (Google OAuth)
│   ├── (dashboard)/           # Authenticated app shell
│   │   ├── page.tsx           # Projects list (homepage)
│   │   ├── projects/
│   │   │   ├── new/           # New project form
│   │   │   └── [projectId]/
│   │   │       ├── page.tsx   # Project dashboard
│   │   │       ├── rooms/     # Rooms list + detail
│   │   │       ├── budget/    # Budget & expenses
│   │   │       ├── agencies/  # Agency management
│   │   │       ├── tasks/     # Kanban board
│   │   │       ├── documents/ # Document uploads
│   │   │       ├── snags/     # Snag list
│   │   │       └── settings/  # Project settings & sharing
│   │   └── notifications/     # Notification center
│   ├── shared/[token]/        # Public shared views
│   ├── auth/callback/         # OAuth callback handler
│   └── api/supabase-image/    # Private image proxy
├── components/
│   ├── ui/                    # Shadcn/ui primitives
│   ├── layout/                # Sidebar, Header, MobileNav
│   ├── budget/                # Budget-specific components
│   ├── rooms/                 # Room form dialog
│   ├── agencies/              # Agency form dialog
│   ├── tasks/                 # Kanban board, task forms
│   ├── documents/             # Upload dialog
│   ├── snags/                 # Snag forms, status toggle
│   ├── sharing/               # Share forms, public links
│   ├── settings/              # Project edit, delete
│   └── notifications/         # Mark-all-read button
├── hooks/
│   ├── use-realtime.ts        # Supabase realtime subscriptions
│   └── use-optimistic-action.ts # Server action wrapper
├── lib/
│   ├── supabase/              # Supabase client factories
│   ├── actions/               # Server Actions (8 domain files)
│   ├── constants.ts           # Enums, labels, colors, presets
│   ├── utils.ts               # Common utilities
│   └── utils/                 # Domain-specific utils (currency, etc.)
└── middleware.ts               # Auth guard + email whitelist
```

---

## Customization

### Theme Colors

Edit `src/app/globals.css` — the design system uses oklch color tokens:

```css
:root {
  --primary: oklch(0.55 0.1 155);    /* Sage Green #7C9A82 */
  --background: oklch(0.98 0.005 90); /* Warm White */
}
```

### Work Categories

Default budget categories (painting, flooring, electrical, etc.) are defined in `src/lib/constants.ts` → `DEFAULT_WORK_CATEGORIES`. Add/remove items as needed.

### Room Types

Room types (living_room, kitchen, bedroom, etc.) are in `src/lib/constants.ts` → `ROOM_TYPE_LABELS`. Add custom room types by extending the object and updating the `rooms` migration.

### Email Whitelist

The `ALLOWED_EMAILS` env var controls who can sign in. Leave empty to allow all Google-authenticated users. This is enforced in `src/middleware.ts`.

### Currency

Currency formatting defaults to INR (₹) with Lakh/Crore abbreviations. To change, edit `src/lib/utils/currency.ts`.

---

## Key Features

- **Multi-project support** — track multiple interior projects simultaneously
- **Room-by-room organization** — break projects into rooms with individual tracking
- **Category-centric budgeting** — preset work categories, expense tracking, payment statuses
- **Agency & contractor management** — contacts, contracts, expense linking
- **Kanban task board** — 5-column drag-and-drop (Backlog → To Do → In Progress → Review → Done)
- **Document management** — upload floor plans, designs, invoices to private Supabase Storage
- **Snag/punch list** — report issues with photos, track resolution
- **Collaboration** — share projects with other users (viewer/editor roles)
- **Public links** — generate time-limited read-only links for contractors/family
- **Notifications** — get notified when someone shares a project with you
- **Real-time updates** — optional Supabase Realtime subscriptions
- **Mobile responsive** — bottom tab navigation on mobile, sidebar on desktop
- **Dark mode** — automatic light/dark theme via oklch tokens
- **INR formatting** — Lakh/Crore compact notation for Indian budgets
