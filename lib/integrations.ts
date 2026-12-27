const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** IDs stored in the Supabase UUID columns must remain valid UUIDs. */
export function createRecordId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = new Uint8Array(16);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") crypto.getRandomValues(bytes);
  else for (let index = 0; index < bytes.length; index += 1) bytes[index] = Math.floor(Math.random() * 256);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function asRecordUuid(value: string) {
  return UUID_PATTERN.test(value) ? value : createRecordId();
}

export type ConnectionRecord = {
  id: string;
  provider: string;
  label: string;
  status: "demo" | "connected" | "setup_required";
  mode: "demo" | "oauth" | "manual" | "api";
  permissions: string[];
  note: string;
  userId?: string;
  connectedAt: string;
  updatedAt: string;
};

export type CommunityLeadRecord = {
  id: string;
  url: string;
  company: string;
  role: string;
  status: "Needs review";
  createdAt: string;
  userId?: string;
};

export type SavedSearchRecord = {
  id: string;
  role: string;
  location: string;
  frequency: string;
  source: "public" | "private";
  status: "active" | "demo";
  lastCheckedAt: string | null;
  createdAt: string;
  updatedAt: string;
  userId?: string;
};

export type ConnectionSource = {
  id: string;
  name: string;
  category: "Job portal" | "Google workspace" | "Messaging channel" | "ATS / career portal";
  access: "Public" | "Public + partner/API" | "Login required" | "OAuth required" | "Partner/API required" | "Bot API required" | "Business API required";
  login: string;
  method: string;
  permissions: string[];
  url: string;
  description: string;
  googleIntegration?: "gmail" | "drive" | "sheets";
  demoRecord: boolean;
};

/**
 * This is a capability directory, not a list of credentials or a claim that
 * every service has a public job-search API. Private data is never requested
 * by the demo connection button.
 */
export const connectionSources: ConnectionSource[] = [
  {
    id: "gmail",
    name: "Gmail",
    category: "Google workspace",
    access: "OAuth required",
    login: "Your Google account",
    method: "Use a server-side Google OAuth flow with the gmail.readonly scope. Jobzz must store the resulting tokens securely and link them to your Supabase user; this demo does not read your inbox.",
    permissions: ["gmail.readonly"],
    url: "https://console.cloud.google.com/",
    description: "Find job-related application emails only after you explicitly authorize read-only access.",
    googleIntegration: "gmail",
    demoRecord: true,
  },
  {
    id: "drive",
    name: "Google Drive",
    category: "Google workspace",
    access: "OAuth required",
    login: "Your Google account",
    method: "Use Google OAuth. drive.file is limited to files created or opened by Jobzz for backups; use drive.readonly only when read access is explicitly needed. Manual JSON export works without OAuth.",
    permissions: ["drive.file", "drive.readonly (optional)"],
    url: "https://console.cloud.google.com/",
    description: "Keep dated backups in a private Drive location without making them public.",
    googleIntegration: "drive",
    demoRecord: true,
  },
  {
    id: "sheets",
    name: "Google Sheets",
    category: "Google workspace",
    access: "OAuth required",
    login: "Your Google account",
    method: "Use Google OAuth with spreadsheets.readonly for an explicitly shared spreadsheet. No spreadsheet contents are accessed by this demo.",
    permissions: ["spreadsheets.readonly"],
    url: "https://console.cloud.google.com/",
    description: "Optionally read a job tracker you choose to share with a read-only integration.",
    googleIntegration: "sheets",
    demoRecord: true,
  },
  {
    id: "linkedin",
    name: "LinkedIn Jobs",
    category: "Job portal",
    access: "Login required",
    login: "Your LinkedIn account",
    method: "Open LinkedIn manually, or use an approved LinkedIn partner integration where one is available. This demo does not automate a LinkedIn login or scrape job pages; account-specific saved jobs need an authorized export or partner route.",
    permissions: ["No credentials collected"],
    url: "https://www.linkedin.com/jobs/",
    description: "A login-gated portal for public and saved job searches across locations.",
    demoRecord: true,
  },
  {
    id: "naukri",
    name: "Naukri",
    category: "Job portal",
    access: "Login required",
    login: "Your Naukri account",
    method: "Use Naukri's website manually or request an approved partnership/export route. This demo does not use passwords, cookies, or undocumented endpoints to read an account.",
    permissions: ["No credentials collected"],
    url: "https://www.naukri.com/",
    description: "An India-focused portal; use its city search for any Indian city.",
    demoRecord: true,
  },
  {
    id: "indeed",
    name: "Indeed India",
    category: "Job portal",
    access: "Public + partner/API",
    login: "Public search; account login for saved data",
    method: "Use Indeed's public search links for any city. Account-specific saved jobs or listings require an approved partner/export flow; this demo does not scrape Indeed or reuse a login.",
    permissions: ["No credentials collected"],
    url: "https://in.indeed.com/",
    description: "Public India and worldwide search links, with account data kept separate.",
    demoRecord: true,
  },
  {
    id: "wellfound",
    name: "Wellfound",
    category: "Job portal",
    access: "Login required",
    login: "Your Wellfound account",
    method: "Open Wellfound manually or use an explicitly authorized export/partner integration. No automatic account monitoring is included in this demo.",
    permissions: ["No credentials collected"],
    url: "https://wellfound.com/jobs",
    description: "Startup roles and company pages; private saved searches require authorization.",
    demoRecord: true,
  },
  {
    id: "slack",
    name: "Slack",
    category: "Messaging channel",
    access: "OAuth required",
    login: "Workspace admin and invited bot",
    method: "Use the official Slack OAuth app and bot scopes. A bot can read only channels or conversations it is explicitly invited to and permitted to access; it cannot read arbitrary private messages.",
    permissions: ["channels:read (invited channels only)", "groups:read (private channels only)", "im:read (direct messages only)"],
    url: "https://api.slack.com/authentication/oauth-v2",
    description: "Optional job alerts in a workspace you authorize, never a general private-message monitor.",
    demoRecord: true,
  },
  {
    id: "telegram",
    name: "Telegram",
    category: "Messaging channel",
    access: "Bot API required",
    login: "Bot token and explicit chat access",
    method: "Use the Telegram Bot API for messages sent to your bot. A bot cannot read arbitrary existing private chats; use a user-supplied export or link instead.",
    permissions: ["Messages sent to the bot only"],
    url: "https://core.telegram.org/bots/api",
    description: "Bot-delivered job updates, not access to a user's private Telegram account.",
    demoRecord: true,
  },
  {
    id: "whatsapp",
    name: "WhatsApp Business",
    category: "Messaging channel",
    access: "Business API required",
    login: "WhatsApp Business Cloud API",
    method: "Use the official Business Cloud API for messages sent to the business bot. This is not a way to monitor personal WhatsApp chats or read a user's inbox.",
    permissions: ["Business bot messages only"],
    url: "https://developers.facebook.com/docs/whatsapp/cloud-api/",
    description: "Business-channel alerts only; personal WhatsApp monitoring is not supported.",
    demoRecord: true,
  },
  {
    id: "greenhouse",
    name: "Greenhouse",
    category: "ATS / career portal",
    access: "Public",
    login: "No login for public career pages",
    method: "Use public Greenhouse career-page feeds or an employer-provided API. Private tenant data requires employer authorization and credentials.",
    permissions: ["Public listings only by default"],
    url: "https://www.greenhouse.io/",
    description: "Employer career pages with original application links.",
    demoRecord: false,
  },
  {
    id: "lever",
    name: "Lever",
    category: "ATS / career portal",
    access: "Public",
    login: "No login for public career pages",
    method: "Use public Lever career-page feeds or an employer-provided integration. Do not reuse an ATS administrator login.",
    permissions: ["Public listings only by default"],
    url: "https://jobs.lever.co/",
    description: "Direct employer listings and application destinations.",
    demoRecord: false,
  },
  {
    id: "ashby",
    name: "Ashby",
    category: "ATS / career portal",
    access: "Public",
    login: "No login for public career pages",
    method: "Use public Ashby career pages or an employer-authorized API. Private tenant access requires separate credentials.",
    permissions: ["Public listings only by default"],
    url: "https://jobs.ashbyhq.com/",
    description: "Employer-hosted openings with direct source links.",
    demoRecord: false,
  },
  {
    id: "workday",
    name: "Workday",
    category: "ATS / career portal",
    access: "Partner/API required",
    login: "Public page or employer API access",
    method: "Use the public career page or an employer-provided Workday API. A portal password or a user ID is not an API authorization.",
    permissions: ["Employer authorization required"],
    url: "https://www.workday.com/en-us/careers.html",
    description: "Public employer career pages; private tenant monitoring needs employer credentials.",
    demoRecord: true,
  },
];

export function connectionSourceById(id: string) {
  return connectionSources.find((source) => source.id === id);
}
