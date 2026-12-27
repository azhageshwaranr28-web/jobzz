import type { ApplicationRecord, Job, Profile } from "./data";

export type JobFilters = {
  query: string;
  category: string;
  location: string;
  type: string;
  workplace: string;
  salary: string;
  verification: string;
  region: string;
};

export const emptyFilters: JobFilters = {
  query: "",
  category: "All roles",
  location: "All locations",
  type: "All types",
  workplace: "Any workplace",
  salary: "Any compensation",
  verification: "Any source status",
  region: "Everywhere",
};

const normalize = (value: string) =>
  value.toLowerCase().replace(/[^a-z0-9+#]/g, "").replace(/nextjs/g, "next.js");

export function calculateMatch(job: Job, profile: Profile) {
  const profileSkills = profile.skills.map(normalize);
  const jobSkills = job.skills.map(normalize);
  const matchedSkills = job.skills.filter((skill) =>
    profileSkills.some((profileSkill) => profileSkill === normalize(skill)),
  );
  const jobText = normalize(`${job.title} ${job.category} ${job.description} ${job.skills.join(" ")}`);
  const roleMatch = profile.preferences.roles.some((role) =>
    jobText.includes(normalize(role)),
  );
  const locationText = normalize(`${job.location} ${job.region} ${job.workplace}`);
  const locationMatch = profile.preferences.locations.some((location) =>
    locationText.includes(normalize(location)),
  );
  const remoteMatch = profile.preferences.remoteOnly && job.workplace === "Remote";
  const typeMatch = profile.preferences.jobTypes.includes(job.type);
  const seniorityPenalty =
    /senior|principal|staff|lead/i.test(job.title) && profile.experienceYears < 4 ? -12 : 0;
  const seniorityBoost =
    profile.experienceYears >= 5 && /senior|principal|staff|lead/i.test(job.title) ? 5 : 0;

  const score = Math.max(
    42,
    Math.min(
      98,
      57 +
        matchedSkills.length * 5 +
        (roleMatch ? 6 : 0) +
        (locationMatch ? 5 : 0) +
        (remoteMatch ? 5 : 0) +
        (typeMatch ? 3 : 0) +
        (job.verification === "verified" ? 3 : 0) +
        seniorityBoost +
        seniorityPenalty,
    ),
  );

  const reasons = [
    matchedSkills.length ? `${matchedSkills.slice(0, 3).join(", ")} match your skills` : "Explore your skill match",
    roleMatch ? "Matches your target role" : "A new role to explore",
    locationMatch ? "Fits your location preference" : job.region === "World" ? "Worldwide opportunity" : "India opportunity",
  ];

  return { score, matchedSkills, reasons };
}

export function filterJobs(jobs: Job[], filters: JobFilters, profile: Profile) {
  const query = filters.query.trim().toLowerCase();
  return jobs
    .filter((job) => {
      const searchable = `${job.title} ${job.company} ${job.description} ${job.skills.join(" ")} ${job.location}`.toLowerCase();
      if (query && !searchable.includes(query)) return false;
      const techCategories = ["Engineering", "Data & AI", "DevOps & Cloud", "Customer Engineering"];
      if (filters.category === "Non-IT" && techCategories.includes(job.category)) return false;
      if (filters.category !== "All roles" && filters.category !== "Non-IT" && job.category !== filters.category) return false;
      if (filters.location !== "All locations" && !job.location.toLowerCase().includes(filters.location.toLowerCase())) return false;
      if (filters.type !== "All types" && job.type !== filters.type) return false;
      if (filters.workplace !== "Any workplace" && job.workplace !== filters.workplace) return false;
      if (filters.region !== "Everywhere" && job.region !== filters.region) return false;
      if (filters.salary === "Salary listed" && !job.salaryListed) return false;
      if (filters.salary === "Salary not listed" && job.salaryListed) return false;
      if (filters.verification !== "Any source status" && job.verification !== filters.verification) return false;
      return true;
    })
    .map((job) => ({ job, match: calculateMatch(job, profile) }))
    .sort((a, b) => b.match.score - a.match.score || a.job.company.localeCompare(b.job.company));
}

export function safeExternalUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : "#";
  } catch {
    return "#";
  }
}

export function getInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase() || "J";
}

export function formatDate(value: string | null | undefined) {
  if (!value) return "Not applied yet";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function relativeDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const days = Math.floor((Date.now() - date.getTime()) / 86400000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days} days ago`;
  return formatDate(value);
}

export function profileCompleteness(profile: Profile) {
  const fields = [
    Boolean(profile.fullName.trim()),
    Boolean(profile.headline.trim()),
    Boolean(profile.location.trim()),
    profile.experienceYears >= 0,
    profile.skills.length >= 3,
    Boolean(profile.resumeText.trim()),
    profile.preferences.roles.length > 0,
    profile.preferences.locations.length > 0,
  ];
  return Math.round((fields.filter(Boolean).length / fields.length) * 100);
}

export function applicationCounts(applications: ApplicationRecord[]) {
  return {
    active: applications.filter((item) => !["rejected", "withdrawn"].includes(item.status)).length,
    interviews: applications.filter((item) => item.status === "interview").length,
    offers: applications.filter((item) => item.status === "offer").length,
    responseRate: applications.length
      ? Math.round((applications.filter((item) => ["screening", "interview", "offer"].includes(item.status)).length / applications.length) * 100)
      : 0,
  };
}

export function applicationsToCsv(applications: ApplicationRecord[]) {
  const escape = (value: string | null | undefined) => `"${String(value ?? "").replaceAll('"', '""')}"`;
  const rows = [
    ["Exported at", "Job", "Company", "Location", "Status", "Applied at", "Source URL", "Notes"],
    ...applications.map((item) => [
      new Date().toISOString(),
      item.title,
      item.company,
      item.location,
      item.status,
      item.appliedAt ?? "",
      item.sourceUrl,
      item.notes,
    ]),
  ];
  return rows.map((row) => row.map(escape).join(",")).join("\n");
}

export function downloadTextFile(filename: string, content: string, type = "text/plain") {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
