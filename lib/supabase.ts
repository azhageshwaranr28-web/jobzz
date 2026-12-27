"use client";

import { createClient, type User } from "@supabase/supabase-js";
import {
  defaultProfile,
  type ApplicationRecord,
  type ApplicationStatus,
  type Job,
  type Profile,
} from "./data";
import { asRecordUuid, type CommunityLeadRecord, type ConnectionRecord, type SavedSearchRecord } from "./integrations";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

export const supabase = isSupabaseConfigured && supabaseUrl && supabaseKey
  ? createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null;

const STORAGE_KEYS = {
  profile: "profile",
  applications: "applications",
  saved: "saved-jobs",
  leads: "community-leads",
  connections: "connections",
  savedSearches: "saved-searches",
};

type LocalUser = User | null | undefined;

// Signed-in records are namespaced by Supabase auth.users.id. The demo
// namespace is separate so a signed-out browser cannot inherit another
// user's cloud records from local storage.
function localKey(key: string, user?: LocalUser) {
  return user ? `jobzz:user:${user.id}:${key}` : `jobzz:demo:${key}`;
}

function readLocal<T>(key: string, fallback: T, user?: LocalUser): T {
  if (typeof window === "undefined") return fallback;
  try {
    const value = window.localStorage.getItem(localKey(key, user));
    if (value) return JSON.parse(value) as T;
    // Migrate the original demo-only keys once. Never use these legacy values
    // as a fallback for a signed-in user.
    if (!user) {
      const legacy = window.localStorage.getItem(`jobzz:${key}`);
      if (legacy) {
        const parsed = JSON.parse(legacy) as T;
        writeLocal(key, parsed, user);
        return parsed;
      }
    }
    return fallback;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T, user?: LocalUser) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(localKey(key, user), JSON.stringify(value));
}

export function getLocalProfile(user?: LocalUser): Profile {
  return { ...defaultProfile, ...readLocal<Partial<Profile>>(STORAGE_KEYS.profile, {}, user) };
}

export function saveLocalProfile(profile: Profile, user?: LocalUser) {
  writeLocal(STORAGE_KEYS.profile, profile, user);
}

export function getLocalApplications(user?: LocalUser): ApplicationRecord[] {
  return readLocal<ApplicationRecord[]>(STORAGE_KEYS.applications, [], user);
}

export function saveLocalApplications(applications: ApplicationRecord[], user?: LocalUser) {
  writeLocal(STORAGE_KEYS.applications, applications, user);
}

export function getLocalSavedJobs(user?: LocalUser): Job[] {
  return readLocal<Job[]>(STORAGE_KEYS.saved, [], user);
}

export function saveLocalSavedJobs(jobs: Job[], user?: LocalUser) {
  writeLocal(STORAGE_KEYS.saved, jobs, user);
}

export function getLocalLeads<T>(user?: LocalUser): T[] {
  return readLocal<T[]>(STORAGE_KEYS.leads, [], user);
}

export function saveLocalLeads<T>(leads: T[], user?: LocalUser) {
  writeLocal(STORAGE_KEYS.leads, leads, user);
}

export function getLocalConnections(user?: LocalUser): ConnectionRecord[] {
  return readLocal<ConnectionRecord[]>(STORAGE_KEYS.connections, [], user);
}

export function saveLocalConnections(connections: ConnectionRecord[], user?: LocalUser) {
  writeLocal(STORAGE_KEYS.connections, connections, user);
}

export function getLocalSavedSearches(user?: LocalUser): SavedSearchRecord[] {
  return readLocal<SavedSearchRecord[]>(STORAGE_KEYS.savedSearches, [], user);
}

export function saveLocalSavedSearches(searches: SavedSearchRecord[], user?: LocalUser) {
  writeLocal(STORAGE_KEYS.savedSearches, searches, user);
}

type ProfileRow = {
  full_name: string;
  headline: string;
  location: string;
  experience_years: number;
  skills: string[];
  resume_text: string;
  preferences: Profile["preferences"];
};

type ApplicationRow = {
  id: string;
  job_id: string;
  title: string;
  company: string;
  location: string;
  status: ApplicationStatus;
  applied_at: string | null;
  notes: string;
  source_url: string;
  updated_at: string;
};

type SavedRow = { job_id: string; job: Job };

type ConnectionRow = {
  id: string;
  user_id: string;
  provider: string;
  label: string;
  status: ConnectionRecord["status"];
  mode: ConnectionRecord["mode"];
  permissions: string[];
  note: string;
  connected_at: string;
  updated_at: string;
};

type SavedSearchRow = {
  id: string;
  user_id: string;
  role: string;
  location: string;
  frequency: string;
  source: SavedSearchRecord["source"];
  status: SavedSearchRecord["status"];
  last_checked_at: string | null;
  created_at: string;
  updated_at: string;
};

type IntegrationEventRow = {
  kind: string;
  payload: Record<string, unknown>;
  created_at: string;
};

export async function fetchUserData(user: User) {
  if (!supabase) throw new Error("Supabase is not configured");
  const [profileResult, applicationsResult, savedResult, connectionsResult, savedSearchesResult, eventsResult] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase.from("applications").select("*").eq("user_id", user.id).order("updated_at", { ascending: false }),
    supabase.from("saved_jobs").select("job_id,job").eq("user_id", user.id),
    supabase.from("connections").select("*").eq("user_id", user.id).order("updated_at", { ascending: false }),
    supabase.from("saved_searches").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
    supabase.from("integration_events").select("kind,payload,created_at").eq("user_id", user.id).order("created_at", { ascending: false }),
  ]);

  if (profileResult.error) throw profileResult.error;
  if (applicationsResult.error) throw applicationsResult.error;
  if (savedResult.error) throw savedResult.error;
  if (connectionsResult.error) throw connectionsResult.error;
  if (savedSearchesResult.error) throw savedSearchesResult.error;
  if (eventsResult.error) throw eventsResult.error;

  const row = profileResult.data as ProfileRow | null;
  const profile: Profile = row
    ? {
        fullName: row.full_name,
        headline: row.headline,
        location: row.location,
        experienceYears: row.experience_years,
        skills: row.skills || [],
        resumeText: row.resume_text || "",
        preferences: { ...defaultProfile.preferences, ...(row.preferences || {}) },
      }
    : { ...defaultProfile, fullName: String(user.user_metadata?.full_name || "") };

  const applications: ApplicationRecord[] = ((applicationsResult.data || []) as ApplicationRow[]).map((item) => ({
    id: item.id,
    jobId: item.job_id,
    title: item.title,
    company: item.company,
    location: item.location,
    status: item.status,
    appliedAt: item.applied_at,
    notes: item.notes || "",
    sourceUrl: item.source_url || "",
    updatedAt: item.updated_at,
  }));

  const savedJobs = ((savedResult.data || []) as SavedRow[])
    .map((item) => item.job)
    .filter(Boolean);

  const connections: ConnectionRecord[] = ((connectionsResult.data || []) as ConnectionRow[]).map((item) => ({
    id: item.id,
    provider: item.provider,
    label: item.label,
    status: item.status,
    mode: item.mode,
    permissions: item.permissions || [],
    note: item.note || "",
    userId: item.user_id,
    connectedAt: item.connected_at,
    updatedAt: item.updated_at,
  }));

  const savedSearches: SavedSearchRecord[] = ((savedSearchesResult.data || []) as SavedSearchRow[]).map((item) => ({
    id: item.id,
    role: item.role,
    location: item.location,
    frequency: item.frequency,
    source: item.source,
    status: item.status,
    lastCheckedAt: item.last_checked_at,
    createdAt: item.created_at,
    updatedAt: item.updated_at,
    userId: item.user_id,
  }));

  const leads: CommunityLeadRecord[] = ((eventsResult.data || []) as IntegrationEventRow[])
    .filter((event) => event.kind === "community_lead_submitted")
    .map((event) => {
      const payload = event.payload || {};
      return {
        id: String(payload.id || event.created_at),
        url: String(payload.url || ""),
        company: String(payload.company || "Company not supplied"),
        role: String(payload.role || "Role not supplied"),
        status: "Needs review" as const,
        createdAt: String(payload.createdAt || event.created_at),
        userId: user.id,
      };
    })
    .filter((lead) => lead.url.startsWith("https://") || lead.url.startsWith("http://"));

  return { profile, applications, savedJobs, connections, savedSearches, leads };
}

export async function persistProfile(user: User | null, profile: Profile) {
  if (!user || !supabase) {
    saveLocalProfile(profile, user);
    return { synced: false };
  }
  const { error } = await supabase.from("profiles").upsert({
    id: user.id,
    full_name: profile.fullName,
    headline: profile.headline,
    location: profile.location,
    experience_years: profile.experienceYears,
    skills: profile.skills,
    resume_text: profile.resumeText,
    preferences: profile.preferences,
    updated_at: new Date().toISOString(),
  });
  if (error) throw error;
  saveLocalProfile(profile, user);
  return { synced: true };
}

export async function persistApplication(user: User | null, record: ApplicationRecord) {
  if (!user || !supabase) {
    const applications = getLocalApplications(user);
    const existing = applications.findIndex((item) => item.jobId === record.jobId);
    if (existing >= 0) applications[existing] = record;
    else applications.unshift(record);
    saveLocalApplications(applications, user);
    return { synced: false, record };
  }
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("applications")
    .upsert(
      {
        user_id: user.id,
        job_id: record.jobId,
        title: record.title,
        company: record.company,
        location: record.location,
        status: record.status,
        applied_at: record.appliedAt,
        notes: record.notes,
        source_url: record.sourceUrl,
        updated_at: now,
      },
      { onConflict: "user_id,job_id" },
    )
    .select("id")
    .single();
  if (error) throw error;
  const saved = { ...record, id: data.id as string, updatedAt: now };
  const applications = getLocalApplications(user);
  const existing = applications.findIndex((item) => item.jobId === record.jobId);
  if (existing >= 0) applications[existing] = saved;
  else applications.unshift(saved);
  saveLocalApplications(applications, user);
  return { synced: true, record: saved };
}

export async function persistSavedJob(user: User | null, job: Job, saved: boolean) {
  if (!user || !supabase) {
    const jobs = getLocalSavedJobs(user);
    const next = saved ? [job, ...jobs.filter((item) => item.id !== job.id)] : jobs.filter((item) => item.id !== job.id);
    saveLocalSavedJobs(next, user);
    return { synced: false, jobs: next };
  }
  if (saved) {
    const { error } = await supabase.from("saved_jobs").upsert({ user_id: user.id, job_id: job.id, job });
    if (error) throw error;
  } else {
    const { error } = await supabase.from("saved_jobs").delete().eq("user_id", user.id).eq("job_id", job.id);
    if (error) throw error;
  }
  const result = await supabase.from("saved_jobs").select("job_id,job").eq("user_id", user.id);
  if (result.error) throw result.error;
  const jobs = ((result.data || []) as SavedRow[]).map((item) => item.job).filter(Boolean);
  saveLocalSavedJobs(jobs, user);
  return { synced: true, jobs };
}

export async function persistConnection(user: User | null, record: ConnectionRecord) {
  const now = new Date().toISOString();
  const next = { ...record, id: asRecordUuid(record.id), userId: user?.id, updatedAt: now };
  if (!user || !supabase) {
    const connections = getLocalConnections(user);
    const existing = connections.findIndex((item) => item.provider === record.provider);
    if (existing >= 0) connections[existing] = next;
    else connections.unshift(next);
    saveLocalConnections(connections, user);
    return { synced: false, record: next };
  }
  const { data, error } = await supabase.from("connections").upsert({
    id: next.id,
    user_id: user.id,
    provider: record.provider,
    label: record.label,
    status: record.status,
    mode: record.mode,
    permissions: record.permissions,
    note: record.note,
    connected_at: record.connectedAt,
    updated_at: now,
  }, { onConflict: "user_id,provider" }).select("id").single();
  if (error) throw error;
  const saved = { ...next, id: data.id as string };
  const connections = getLocalConnections(user);
  const existing = connections.findIndex((item) => item.provider === record.provider);
  if (existing >= 0) connections[existing] = saved;
  else connections.unshift(saved);
  saveLocalConnections(connections, user);
  return { synced: true, record: saved };
}

export async function deleteConnection(user: User | null, record: ConnectionRecord) {
  if (!user || !supabase) {
    const connections = getLocalConnections(user).filter((item) => item.id !== record.id && item.provider !== record.provider);
    saveLocalConnections(connections, user);
    return { synced: false };
  }
  const { error } = await supabase.from("connections").delete().eq("id", record.id).eq("user_id", user.id);
  if (error) throw error;
  const connections = getLocalConnections(user).filter((item) => item.id !== record.id);
  saveLocalConnections(connections, user);
  return { synced: true };
}

export async function persistSavedSearch(user: User | null, record: SavedSearchRecord) {
  const now = new Date().toISOString();
  const next = { ...record, id: asRecordUuid(record.id), userId: user?.id, updatedAt: now };
  if (!user || !supabase) {
    const searches = getLocalSavedSearches(user);
    const existing = searches.findIndex((item) => item.id === record.id || item.id === next.id);
    if (existing >= 0) searches[existing] = next;
    else searches.unshift(next);
    saveLocalSavedSearches(searches, user);
    return { synced: false, record: next };
  }
  const { data, error } = await supabase.from("saved_searches").upsert({
    id: next.id,
    user_id: user.id,
    role: record.role,
    location: record.location,
    frequency: record.frequency,
    source: record.source,
    status: record.status,
    last_checked_at: record.lastCheckedAt,
    created_at: record.createdAt,
    updated_at: now,
  }, { onConflict: "id" }).select("id").single();
  if (error) throw error;
  const saved = { ...next, id: data.id as string };
  const searches = getLocalSavedSearches(user);
  const existing = searches.findIndex((item) => item.id === record.id || item.id === next.id);
  if (existing >= 0) searches[existing] = saved;
  else searches.unshift(saved);
  saveLocalSavedSearches(searches, user);
  return { synced: true, record: saved };
}

export async function deleteSavedSearch(user: User | null, record: SavedSearchRecord) {
  if (!user || !supabase) {
    saveLocalSavedSearches(getLocalSavedSearches(user).filter((item) => item.id !== record.id), user);
    return { synced: false };
  }
  const { error } = await supabase.from("saved_searches").delete().eq("id", record.id).eq("user_id", user.id);
  if (error) throw error;
  saveLocalSavedSearches(getLocalSavedSearches(user).filter((item) => item.id !== record.id), user);
  return { synced: true };
}

export async function logIntegrationEvent(user: User | null, kind: string, payload: Record<string, unknown>) {
  if (!user || !supabase) return;
  await supabase.from("integration_events").insert({ user_id: user.id, kind, payload });
}
