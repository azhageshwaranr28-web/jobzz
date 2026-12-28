# Jobzz

A responsive, local-first job-search workspace built with Next.js and React. Jobzz includes ranked matches from the Remotive and Arbeitnow public feeds, free-text location search for any Indian city/state/country plus worldwide and Remote, direct original-source and application links, application tracking, manual public-feed saved searches, a daily walk-in checklist, and an official source/access directory.

There is no Jobzz account, sign-in flow, session, or backend authentication. Public job search and the local workspace are available immediately.

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. No environment variables or credentials are required for the local-first app.

```bash
npm run typecheck
npm run build
npm run start
```

## Local workspace and backups

Profiles, applications, shortlisted jobs, community leads, and public saved searches are stored in this browser under the `jobzz:local:` storage namespace. Existing local workspace data is preserved; obsolete demo records are cleaned up without importing user-namespaced or cloud records.

The workspace does not synchronize between devices or browsers. Use **Export workspace**, **Download JSON backup**, or **Export CSV** to keep a portable copy. Clearing browser storage can remove local records, so download a backup before clearing site data.

No passwords, OTPs, cookies, OAuth tokens, inbox contents, or portal credentials are collected by Jobzz.

## Public feeds and job API

`GET /api/jobs` is public and does not require an Authorization header or any other login. It returns the available Remotive and Arbeitnow listings together with per-feed status. A feed outage produces an empty feed result and an unavailable status rather than turning research leads into verified jobs.

Public-feed listings retain their original source and application links. Portal search links are fallbacks for locations or roles not present in the feeds. Always open the original listing and confirm the employer's official domain before applying.

The location input is free text with suggestions, not a fixed city list. Enter any Indian city, state, or country, `India (all cities)`, `Worldwide (all regions)`, or `Remote`. The job explorer opens Indeed, LinkedIn, and Naukri searches in their own websites.

## Optional official account integrations

Gmail, Google Drive, and Google Sheets integrations, when implemented, must use the official Google account OAuth flow with narrowly scoped permissions:

- Gmail: `gmail.readonly`
- Drive: `drive.file` for Jobzz-created backups, or `drive.readonly` only when read access is explicitly needed
- Sheets: `spreadsheets.readonly` for a spreadsheet the user explicitly shares

These are separate server-side integrations, not a Jobzz login. Use the user's own Google account, keep client secrets and tokens on a server, and never put them in browser code or chat. Agent-side development connectors are not automatically end-user connections in the deployed app. This local-first version does not read private mailbox, Drive, or spreadsheet contents.

Other portals and channels follow the same rule: use an official login, authorized export, partner API, or explicitly permitted bot flow. Jobzz does not automate portal passwords, reuse cookies, or monitor arbitrary private accounts.

## Job verification policy

Jobzz distinguishes three states:

- **Source checked / verified:** the original listing was opened and two independent Arena-agent checks passed.
- **Source feed:** a public Remotive or Arbeitnow listing with attribution; it still needs independent verification.
- **Needs review:** a research or community lead; it is not apply-ready inventory.

Research leads remain excluded from the public feed inventory. Public-feed and review items can link to their original source, but users should review the listing before applying. Never pay a fee, share an OTP, or send bank details to secure a job.

## Deployment

The existing public deployment is:

```text
https://jobzz-ten.vercel.app/
```

The app requires no account-backend environment variables. Do not commit `.env.local`, service-role keys, client secrets, or tokens. Local environment files do not automatically configure a deployment. The job API remains dynamic and fetches only the public feeds; no private account data is requested.
