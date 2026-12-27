# Jobzz

A premium, responsive job-search workspace built with Next.js, React, and Supabase. It includes a private profile/resume workspace, ranked matches, India and worldwide filters, job details, application tracking, saved searches, a daily walk-in checklist, and a public-source directory.

## Run locally

```bash
npm install
cp .env.example .env.local
# Add your public Supabase project URL and publishable key to .env.local
npm run dev
```

Open `http://localhost:3000`. The app also works in a local demo mode without Supabase; in that mode records stay in browser local storage and are not private cloud backups.

```bash
npm run typecheck
npm run build
npm run start
```

## Supabase

The project uses email authentication and four private tables: `profiles`, `applications`, `saved_jobs`, and `integration_events`. Row-level security policies restrict every table to `auth.uid()`; anonymous access is revoked in the migration.

For a new project, apply:

```text
supabase/migrations/20261227000000_jobzz_core.sql
```

Set the Supabase Auth site URL and redirect allow list to the deployed Vercel origin. Do not put a service-role key in browser code or commit `.env.local`.

## Job verification policy

Jobzz distinguishes three states:

- **Source checked / verified:** the original listing was opened and two independent Arena-agent checks passed.
- **Source feed:** a public Remotive or Arbeitnow listing with attribution; it still needs independent verification.
- **Needs review:** a research or community lead; it is not apply-ready inventory.

The current research leads are deliberately excluded from the apply-ready inventory. Public feeds are labeled as requiring review, and apply buttons are only enabled for verified listings. Always confirm the employer's official domain, role details, and application destination. Never pay a fee, share an OTP, or send bank details to secure a job.

## Google Drive and Gmail

The requested private Drive folder is named `jobzz`. The app provides dated JSON and CSV exports with an export date on every application row. End-user Google OAuth is required for automatic Drive uploads and read-only Gmail matching; no OAuth tokens or inbox credentials are stored in this repository. The integration dialog explains the required consent and review steps.

## Deployment

The source is intended for GitHub and Vercel. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` as Vercel environment variables, then deploy the Next.js project from the repository root. The job API is dynamic and fetches public feeds at runtime; a feed outage never silently turns research leads into verified jobs.

## Current deployment

Public preview: `https://jobzz-ten.vercel.app/`

The Vercel project is `jobzz` in the `azhagu` team. Its browser Supabase variables are intentionally not stored in GitHub or pasted into chat. Add the two variable names above in the Vercel dashboard using the values from the Supabase project settings, then redeploy to enable cloud authentication and per-user sync. Until then, the deployed app correctly identifies itself as local/demo mode.
