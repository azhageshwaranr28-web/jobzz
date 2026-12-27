# Jobzz

A responsive job-search workspace built with Next.js, React, and Supabase. It includes ranked matches, free-text location search for any Indian city/state/country plus worldwide and Remote, direct original-source links, application tracking, saved monitors, a daily walk-in checklist, and an authorized-connections directory.

## Run locally

```bash
npm install
cp .env.example .env.local
# Add your public Supabase project URL and publishable key to .env.local
npm run dev
```

Open `http://localhost:3000`. The app also works in local demo mode without Supabase. Demo records are stored in a separate browser namespace; they are not cloud backups and are not shared between signed-in users.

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
- per-user profiles, applications, shortlists, community leads, connection records, and saved-search preferences.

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
```

They create `profiles`, `applications`, `saved_jobs`, `integration_events`, `connections`, and `saved_searches`. Row-level security policies restrict every table to `auth.uid()`; anonymous access is revoked. The connection tables store status, permissions, and preferences only—never passwords, cookies, OAuth tokens, inbox contents, or portal credentials.

## Location and application links

The location input is free text with suggestions, not a fixed city list. Enter any Indian city, state, or country, `India (all cities)`, `Worldwide (all regions)`, or `Remote`. The job explorer also opens Indeed, LinkedIn, and Naukri searches for the selected role and location in their own websites. Public-feed aggregation is not exhaustive; those portal links are the fallback for locations not present in the feeds.

Every job with a valid `applyUrl` or `sourceUrl` has a **View & apply** / **Apply on source** link. A feed or review badge still describes the verification state; a link is not a claim that a listing was independently verified. Always open the original listing and confirm the employer's official domain before applying.

## Job verification policy

Jobzz distinguishes three states:

- **Source checked / verified:** the original listing was opened and two independent Arena-agent checks passed.
- **Source feed:** a public Remotive or Arbeitnow listing with attribution; it still needs independent verification.
- **Needs review:** a research or community lead; it is not apply-ready inventory.

Research leads remain excluded from the public feed inventory. Public-feed and review items can link to their original source, but users should review the listing before applying. Never pay a fee, share an OTP, or send bank details to secure a job.

## Private portals, channels, and monitoring

**Connections & monitoring** is a capability directory and demo workspace. It lists job portals, Google workspace services, messaging channels, and ATS/career portals with their login requirements and official connection methods.

- Public feeds can be refreshed manually from the dashboard or a saved monitor.
- **Add demo record** creates a clearly labeled, per-user demo preference. It does not connect to an account or retrieve private data.
- LinkedIn, Naukri, Indeed account data, Wellfound, and similar portals require manual use, an authorized export, or an approved partner integration. Jobzz does not automate their logins or scrape private pages.
- Gmail, Drive, and Sheets require server-side Google OAuth with narrowly scoped permissions. The setup dialog documents `gmail.readonly`, `drive.file`/`drive.readonly`, and `spreadsheets.readonly`.
- Slack bots can read only explicitly invited/permitted conversations. Telegram bots and WhatsApp Business bots only receive messages sent to them; neither can monitor arbitrary private chats.
- Public Greenhouse, Lever, and Ashby career pages do not require a user login. Private tenant access requires employer authorization.

Scheduled background checks, email alerts, and automatic private-account synchronization require a separate scheduled worker, secure token storage, and notification service. A Supabase `auth.users.id` is an ownership key, not authorization to access another service.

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

Do not put a service-role key in browser code, commit `.env.local`, or paste credentials/tokens into chat. Local `.env.local` values do not automatically configure Vercel. If the deployed sign-in dialog reports that Supabase is not configured, add both public variables to the existing project and redeploy. The job API is dynamic and fetches public feeds at runtime; a feed outage returns an empty result rather than silently turning research leads into verified jobs.
