# Jobzz

A responsive job-search workspace built with Next.js, React, and Supabase. It includes ranked matches from the existing Remotive and Arbeitnow public feeds, free-text location search for any Indian city/state/country plus worldwide and Remote, direct original-source and application links, application tracking, manual public-feed saved searches, a daily walk-in checklist, and an official source/access directory.

## Run locally

```bash
npm install
cp .env.example .env.local
# Add your public Supabase project URL and publishable key to .env.local
npm run dev
```

Open `http://localhost:3000`. The profile and other workspace fallback remain available in a separate `jobzz:local:` browser namespace without Supabase; they are not cloud backups and are not shared between signed-in users. Job search requires Supabase authentication.

```bash
npm run typecheck
npm run build
npm run start
```

## Supabase authentication and private data

The app supports:

- email/password sign-up and sign-in;
- email magic links for email addresses, including Gmail addresses;
- Google and GitHub OAuth buttons through `supabase.auth.signInWithOAuth`;
- per-user profiles, applications, shortlists, community leads, and public saved-search preferences.
- a server-verified Supabase bearer token for every job-feed request; missing or invalid sessions receive `401`.

Google and GitHub buttons require OAuth provider configuration in **Supabase Dashboard → Authentication → Sign In / Providers**. The buttons are intentionally present even when a provider is not enabled; Supabase will return a setup/error message rather than pretending sign-in succeeded. No OAuth client secret belongs in browser code or chat.

For each provider, create the OAuth app in the provider's developer console and use the Supabase callback URL shown in the provider panel, normally:

```text
https://<project-ref>.supabase.co/auth/v1/callback
```

Set the Supabase Auth site URL to the deployed app origin and allow the app redirect, for example `https://jobzz-ten.vercel.app/**`. Add the provider client ID and secret only in the Supabase dashboard or a secure server-side secret store.

The database migrations are:

```text
supabase/migrations/20261227000000_jobzz_core.sql
supabase/migrations/20261227010000_jobzz_connections.sql
supabase/migrations/20261227020000_remove_demo_monitoring.sql
```

The current app reads and writes `profiles`, `applications`, `saved_jobs`, `integration_events`, and `saved_searches`. The older `connections` table is not read or written by the current UI. The final migration removes only legacy demo rows and changes demo-era defaults; it does not drop tables or alter RLS. Row-level security policies restrict the user tables to `auth.uid()`; anonymous access is revoked. No passwords, cookies, OAuth tokens, inbox contents, or portal credentials are stored by Jobzz.

## Location and application links

The location input is free text with suggestions, not a fixed city list. Enter any Indian city, state, or country, `India (all cities)`, `Worldwide (all regions)`, or `Remote`. The job explorer also opens Indeed, LinkedIn, and Naukri searches for the selected role and location in their own websites. Public-feed aggregation is not exhaustive; those portal links are the fallback for locations not present in the feeds.

Every job with a valid `applyUrl` or `sourceUrl` has a **View & apply** / **Apply on source** link. A feed or review badge still describes the verification state; a link is not a claim that a listing was independently verified. Always open the original listing and confirm the employer's official domain before applying.

## Job verification policy

Jobzz distinguishes three states:

- **Source checked / verified:** the original listing was opened and two independent Arena-agent checks passed.
- **Source feed:** a public Remotive or Arbeitnow listing with attribution; it still needs independent verification.
- **Needs review:** a research or community lead; it is not apply-ready inventory.

Research leads remain excluded from the public feed inventory. Public-feed and review items can link to their original source, but users should review the listing before applying. Never pay a fee, share an OTP, or send bank details to secure a job.

## Public feeds, portals, and access

**Feeds & searches** provides manual refreshes of the existing Remotive and Arbeitnow public feeds and a directory of official portals and access methods. Saved searches are public-feed preferences only; there are no demo connection records, private-account monitors, or scheduled background checks.

- Public-feed listings retain their original source and application links. Portal search links are fallbacks for locations or roles not present in the feeds.
- LinkedIn, Naukri, Indeed account data, Wellfound, and similar portals require manual use, an authorized export, or an approved partner integration. Jobzz does not automate their logins or scrape private pages.
- Gmail, Drive, and Sheets require separate server-side Google OAuth with narrowly scoped permissions. The setup dialog documents `gmail.readonly`, `drive.file`/`drive.readonly`, and `spreadsheets.readonly`.
- Slack bots can read only explicitly invited/permitted conversations. Telegram bots and WhatsApp Business bots only receive messages sent to them; neither can monitor arbitrary private chats.
- Public Greenhouse, Lever, and Ashby career pages do not require a user login. Private tenant access requires employer authorization.

A Supabase `auth.users.id` is an ownership key, not authorization to access another service. Jobzz never asks for a portal password, OTP, cookie, or private account token.

## Google Drive and Gmail

The app provides dated JSON and CSV exports. Automatic Drive uploads and read-only Gmail matching require end-user Google OAuth and a server-side integration; the agent-side Gmail/Drive connectors used during development are not end-user OAuth integrations in the deployed app. No OAuth tokens or inbox credentials are stored in this repository.

## Deployment

The existing public deployment is:

```text
https://jobzz-ten.vercel.app/
```

Set these **public browser** variables in the existing Vercel project using values from the Supabase project settings:

```text
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
```

Do not put a service-role key in browser code, commit `.env.local`, or paste credentials/tokens into chat. Local `.env.local` values do not automatically configure Vercel. If the deployed sign-in dialog reports that Supabase is not configured, add both public variables to the existing project and redeploy. The job API is dynamic, requires a valid Supabase bearer token, and fetches public feeds only after authentication; a feed outage returns an empty result rather than silently turning research leads into verified jobs.
