"use client";

import {
  defaultProfile,
  type ApplicationRecord,
  type Job,
  type Profile,
} from "./data";
import { asRecordUuid, type SavedSearchRecord } from "./integrations";

const STORAGE_KEYS = {
  profile: "profile",
  applications: "applications",
  saved: "saved-jobs",
  leads: "community-leads",
  savedSearches: "saved-searches",
} as const;

function localKey(key: string) {
  return `jobzz:local:${key}`;
}

function readLocal<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const value = window.localStorage.getItem(localKey(key));
    if (value) return JSON.parse(value) as T;

    // Preserve existing browser data when it exists. User-namespaced records
    // are deliberately not imported.
    const legacy = window.localStorage.getItem(`jobzz:demo:${key}`) || window.localStorage.getItem(`jobzz:${key}`);
    if (legacy) {
      const parsed = JSON.parse(legacy) as T;
      writeLocal(key, parsed);
      return parsed;
    }
    return fallback;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(localKey(key), JSON.stringify(value));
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

export function getLocalSavedSearches(): SavedSearchRecord[] {
  const stored = readLocal<SavedSearchRecord[]>(STORAGE_KEYS.savedSearches, []);
  if (!Array.isArray(stored)) return [];
  const withoutDemo = stored.filter((item) => String(item.status) !== "demo");
  if (withoutDemo.length !== stored.length) writeLocal(STORAGE_KEYS.savedSearches, withoutDemo);
  return withoutDemo.filter((item) => String(item.source) === "public" && String(item.status) === "active");
}

export function saveLocalSavedSearches(searches: SavedSearchRecord[]) {
  writeLocal(STORAGE_KEYS.savedSearches, searches);
}

function removeDemoSearchesFromKey(key: string) {
  if (typeof window === "undefined") return;
  const raw = window.localStorage.getItem(key);
  if (!raw) return;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return;
    const kept = parsed.filter((item) => String((item as { status?: unknown } | null)?.status) !== "demo");
    if (kept.length === parsed.length) return;
    if (kept.length) window.localStorage.setItem(key, JSON.stringify(kept));
    else window.localStorage.removeItem(key);
  } catch {
    // Leave malformed legacy data untouched; the normal reader falls back safely.
  }
}

/** Remove obsolete demo records without deleting other local workspace data. */
export function removeLegacyDemoRecords() {
  if (typeof window === "undefined") return;
  [
    "jobzz:connections",
    "jobzz:demo:connections",
    localKey("connections"),
  ].forEach((key) => window.localStorage.removeItem(key));
  [
    "jobzz:demo:saved-searches",
    "jobzz:saved-searches",
    localKey("saved-searches"),
  ].forEach(removeDemoSearchesFromKey);
}

/** Persist the local profile; there is no account or cloud synchronization. */
export function persistProfile(profile: Profile) {
  saveLocalProfile(profile);
}

/** Add or replace an application in this browser's workspace. */
export function persistApplication(record: ApplicationRecord) {
  const applications = getLocalApplications();
  const existing = applications.findIndex((item) => item.jobId === record.jobId);
  if (existing >= 0) applications[existing] = record;
  else applications.unshift(record);
  saveLocalApplications(applications);
  return record;
}

/** Save or remove a shortlist item in this browser's workspace. */
export function persistSavedJob(job: Job, saved: boolean) {
  const jobs = getLocalSavedJobs();
  const next = saved ? [job, ...jobs.filter((item) => item.id !== job.id)] : jobs.filter((item) => item.id !== job.id);
  saveLocalSavedJobs(next);
  return next;
}

/** Save a public-search preference without creating a user-owned cloud record. */
export function persistSavedSearch(record: SavedSearchRecord) {
  const next: SavedSearchRecord = {
    ...record,
    source: "public",
    status: "active",
    id: asRecordUuid(record.id),
    updatedAt: new Date().toISOString(),
  };
  const searches = getLocalSavedSearches();
  const existing = searches.findIndex((item) => item.id === record.id || item.id === next.id);
  if (existing >= 0) searches[existing] = next;
  else searches.unshift(next);
  saveLocalSavedSearches(searches);
  return next;
}

export function deleteSavedSearch(record: SavedSearchRecord) {
  saveLocalSavedSearches(getLocalSavedSearches().filter((item) => item.id !== record.id));
}
