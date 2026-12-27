"use client";

import { createClient, type User } from "@supabase/supabase-js";
import {
  defaultProfile,
  type ApplicationRecord,
  type ApplicationStatus,
  type Job,
  type Profile,
} from "./data";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

export const supabase = isSupabaseConfigured && supabaseUrl && supabaseKey
  ? createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null;

const STORAGE_KEYS = {
  profile: "jobzz:profile",
  applications: "jobzz:applications",
  saved: "jobzz:saved-jobs",
  leads: "jobzz:community-leads",
};

function readLocal<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const value = window.localStorage.getItem(key);
    return value ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(key, JSON.stringify(value));
}

export function getLocalProfile(): Profile {
  return { ...defaultProfile, ...readLocal<Partial<Profile>>(STORAGE_KEYS.profile, {}) };
}

export function saveLocalProfile(profile: Profile) {
  writeLocal(STORAGE_KEYS.profile, profile);
}

export function getLocalApplications(): ApplicationRecord[] {
  return readLocal<ApplicationRecord[]>(STORAGE_KEYS.applications, []);
}

export function saveLocalApplications(applications: ApplicationRecord[]) {
  writeLocal(STORAGE_KEYS.applications, applications);
}

export function getLocalSavedJobs(): Job[] {
  return readLocal<Job[]>(STORAGE_KEYS.saved, []);
}

export function saveLocalSavedJobs(jobs: Job[]) {
  writeLocal(STORAGE_KEYS.saved, jobs);
}

export function getLocalLeads<T>(): T[] {
  return readLocal<T[]>(STORAGE_KEYS.leads, []);
}

export function saveLocalLeads<T>(leads: T[]) {
  writeLocal(STORAGE_KEYS.leads, leads);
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

export async function fetchUserData(user: User) {
  if (!supabase) throw new Error("Supabase is not configured");
  const [profileResult, applicationsResult, savedResult] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase.from("applications").select("*").eq("user_id", user.id).order("updated_at", { ascending: false }),
    supabase.from("saved_jobs").select("job_id,job").eq("user_id", user.id),
  ]);

  if (profileResult.error) throw profileResult.error;
  if (applicationsResult.error) throw applicationsResult.error;
  if (savedResult.error) throw savedResult.error;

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

  return { profile, applications, savedJobs };
}

export async function persistProfile(user: User | null, profile: Profile) {
  if (!user || !supabase) {
    saveLocalProfile(profile);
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
  saveLocalProfile(profile);
  return { synced: true };
}

export async function persistApplication(user: User | null, record: ApplicationRecord) {
  if (!user || !supabase) {
    const applications = getLocalApplications();
    const existing = applications.findIndex((item) => item.jobId === record.jobId);
    if (existing >= 0) applications[existing] = record;
    else applications.unshift(record);
    saveLocalApplications(applications);
    return { synced: false, record };
  }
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
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,job_id" },
    )
    .select("id")
    .single();
  if (error) throw error;
  const saved = { ...record, id: data.id as string, updatedAt: new Date().toISOString() };
  const applications = getLocalApplications();
  const existing = applications.findIndex((item) => item.jobId === record.jobId);
  if (existing >= 0) applications[existing] = saved;
  else applications.unshift(saved);
  saveLocalApplications(applications);
  return { synced: true, record: saved };
}

export async function persistSavedJob(user: User | null, job: Job, saved: boolean) {
  if (!user || !supabase) {
    const jobs = getLocalSavedJobs();
    const next = saved ? [job, ...jobs.filter((item) => item.id !== job.id)] : jobs.filter((item) => item.id !== job.id);
    saveLocalSavedJobs(next);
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
  saveLocalSavedJobs(jobs);
  return { synced: true, jobs };
}

export async function logIntegrationEvent(user: User | null, kind: string, payload: Record<string, unknown>) {
  if (!user || !supabase) return;
  await supabase.from("integration_events").insert({ user_id: user.id, kind, payload });
}
