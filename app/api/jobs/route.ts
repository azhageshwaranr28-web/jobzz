import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import type { Job } from "@/lib/data";
import { isIndiaLocation } from "@/lib/locations";

export const dynamic = "force-dynamic";
const FEED_REVALIDATE = 21600;

type FeedStatus = { source: string; status: "live" | "unavailable"; count: number };

function plainText(value: unknown, maxLength = 700) {
  const text = String(value || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > maxLength ? `${text.slice(0, maxLength - 1)}…` : text;
}

function jobType(value: unknown): Job["type"] {
  const text = String(value || "").toLowerCase();
  if (text.includes("part")) return "Part-time";
  if (text.includes("intern")) return "Internship";
  if (text.includes("contract") || text.includes("freelance")) return "Contract";
  return "Full-time";
}

function colorFor(company: string) {
  const colors = ["#4f46e5", "#0d9488", "#e76f51", "#7656d6", "#0078d4", "#e85d75"];
  return colors[company.length % colors.length];
}

function feedDate(value: unknown) {
  const text = String(value || "").trim();
  const numeric = Number(text);
  if (text && Number.isFinite(numeric)) {
    const date = new Date(numeric * (numeric < 1_000_000_000_000 ? 1000 : 1));
    if (!Number.isNaN(date.getTime())) return date.toISOString().slice(0, 10);
  }
  return text.slice(0, 10) || "Recently added";
}

async function fetchJson(url: string) {
  const response = await fetch(url, {
    headers: { accept: "application/json", "user-agent": "Jobzz/1.0 (job discovery dashboard)" },
    signal: AbortSignal.timeout(8000),
    next: { revalidate: FEED_REVALIDATE },
  });
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
  return response.json();
}

async function remotiveJobs(): Promise<Job[]> {
  const payload = await fetchJson("https://remotive.com/api/remote-jobs?limit=20");
  const jobs = Array.isArray(payload.jobs) ? payload.jobs : [];
  return jobs.slice(0, 16).map((item: Record<string, unknown>) => {
    const url = String(item.url || "https://remotive.com/remote-jobs");
    const applyUrl = String(item.apply_url || item.application_url || item.applyUrl || url);
    const company = String(item.company_name || "Company");
    const location = String(item.candidate_required_location || "Worldwide · Remote");
    const description = plainText(item.description, 850);
    return {
      id: `remotive-${String(item.id)}`,
      title: String(item.title || "Remote role"),
      company,
      location,
      region: isIndiaLocation(location) ? "India" : "World",
      workplace: "Remote",
      type: jobType(item.job_type),
      category: String(item.category || "Engineering"),
      salary: String(item.salary || "Not listed"),
      salaryListed: Boolean(item.salary),
      posted: feedDate(item.publication_date),
      source: "Remotive",
      sourceUrl: url,
      applyUrl,
      description: description || "View the original listing for the complete job description.",
      requirements: description ? [description] : [],
      skills: Array.isArray(item.tags) ? (item.tags as unknown[]).slice(0, 7).map(String) : [],
      verification: "source",
      checks: ["Public Remotive feed", "Original listing URL and attribution"],
      color: colorFor(company),
      logoUrl: item.company_logo_url ? String(item.company_logo_url) : undefined,
    } satisfies Job;
  });
}

async function arbeitnowJobs(): Promise<Job[]> {
  const payload = await fetchJson("https://www.arbeitnow.com/api/job-board-api");
  const jobs = Array.isArray(payload.data) ? payload.data : [];
  return jobs.slice(0, 16).map((item: Record<string, unknown>) => {
    const company = String(item.company_name || "Company");
    const location = String(item.location || (item.remote ? "Remote" : "Location not listed"));
    const url = String(item.job_url || item.url || `https://www.arbeitnow.com/job-board/${String(item.slug || "")}`);
    const applyUrl = String(item.apply_url || item.application_url || item.applyUrl || url);
    const description = plainText(item.description, 850);
    const types = Array.isArray(item.job_types) ? item.job_types.map(String) : [];
    return {
      id: `arbeitnow-${String(item.slug || company)}`,
      title: String(item.title || "Job opportunity"),
      company,
      location,
      region: isIndiaLocation(location) ? "India" : "World",
      workplace: item.remote ? "Remote" : /hybrid/i.test(String(item.location || "")) ? "Hybrid" : "On-site",
      type: jobType(types.join(" ")),
      category: Array.isArray(item.tags) && item.tags.length ? String(item.tags[0]) : "Engineering",
      salary: "Not listed",
      salaryListed: false,
      posted: feedDate(item.created_at),
      source: "Arbeitnow",
      sourceUrl: url,
      applyUrl,
      description: description || "View the original listing for the complete job description.",
      requirements: description ? [description] : [],
      skills: Array.isArray(item.tags) ? (item.tags as unknown[]).slice(0, 7).map(String) : [],
      verification: "source",
      checks: ["Public Arbeitnow feed", "Original employer listing URL"],
      color: colorFor(company),
    } satisfies Job;
  });
}

function authenticationRequired() {
  return NextResponse.json(
    { error: "Sign in with Supabase before searching jobs." },
    { status: 401, headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function GET(request: Request) {
  const authorization = request.headers.get("authorization");
  const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1]?.trim();
  if (!token) return authenticationRequired();

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey) {
    return NextResponse.json(
      { error: "Supabase authentication is not configured." },
      { status: 503, headers: { "Cache-Control": "private, no-store" } },
    );
  }

  const authClient = createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  try {
    const { data, error } = await authClient.auth.getUser(token);
    if (error || !data.user) return authenticationRequired();
  } catch {
    return NextResponse.json(
      { error: "The authentication service is temporarily unavailable." },
      { status: 503, headers: { "Cache-Control": "private, no-store" } },
    );
  }

  const [remotive, arbeitnow] = await Promise.allSettled([remotiveJobs(), arbeitnowJobs()]);
  const feedStatus: FeedStatus[] = [
    {
      source: "Remotive",
      status: remotive.status === "fulfilled" ? "live" : "unavailable",
      count: remotive.status === "fulfilled" ? remotive.value.length : 0,
    },
    {
      source: "Arbeitnow",
      status: arbeitnow.status === "fulfilled" ? "live" : "unavailable",
      count: arbeitnow.status === "fulfilled" ? arbeitnow.value.length : 0,
    },
  ];
  const liveJobs = [
    ...(remotive.status === "fulfilled" ? remotive.value : []),
    ...(arbeitnow.status === "fulfilled" ? arbeitnow.value : []),
  ];

  return NextResponse.json(
    {
      jobs: liveJobs,
      feedStatus,
      generatedAt: new Date().toISOString(),
      note: "Public feed listings are not independently verified. Confirm the original employer listing and complete two independent Arena-agent checks before treating a role as confirmed.",
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
