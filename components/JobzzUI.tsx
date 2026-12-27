"use client";

import { useEffect, type ReactNode } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  BriefcaseBusiness,
  Check,
  ChevronDown,
  CircleHelp,
  Clock3,
  Heart,
  MapPin,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import type { Job } from "@/lib/data";
import { calculateMatch, getInitials, locationSuggestions, safeExternalUrl, type JobFilters } from "@/lib/jobs";

export function Modal({
  children,
  onClose,
  title,
  eyebrow,
  wide = false,
}: {
  children: ReactNode;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  wide?: boolean;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className={`modal ${wide ? "modal-wide" : ""}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-header">
          <div>
            {eyebrow && <div className="eyebrow">{eyebrow}</div>}
            <h2>{title}</h2>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Close dialog"><X size={19} /></button>
        </div>
        {children}
      </section>
    </div>
  );
}

export function CompanyLogo({ job, size = "normal" }: { job: Job; size?: "small" | "normal" | "large" }) {
  return (
    <div className={`company-logo company-logo-${size}`} style={{ background: `${job.color}16`, color: job.color }} aria-hidden="true">
      {getInitials(job.company)}
    </div>
  );
}

export function VerificationBadge({ job, compact = false }: { job: Job; compact?: boolean }) {
  if (job.verification === "verified") {
    return <span className="verification-badge verified"><BadgeCheck size={13} />{!compact && "Source checked"}</span>;
  }
  if (job.verification === "source") {
    return <span className="verification-badge source"><ShieldCheck size={13} />{!compact && "Source feed"}</span>;
  }
  return <span className="verification-badge review"><CircleHelp size={13} />{!compact && "Needs review"}</span>;
}

export function ProgressRing({ value, size = 76 }: { value: number; size?: number }) {
  return (
    <div className="progress-ring" style={{ width: size, height: size, background: `conic-gradient(#1c9b72 ${value * 3.6}deg, #e7eee9 0deg)` }}>
      <div className="progress-ring-inner"><strong>{value}%</strong><span>complete</span></div>
    </div>
  );
}

export function StatCard({ icon, label, value, note, tone = "green" }: { icon: ReactNode; label: string; value: string | number; note: string; tone?: string }) {
  return (
    <div className={`stat-card stat-${tone}`}>
      <div className="stat-icon">{icon}</div>
      <div className="stat-copy"><span>{label}</span><strong>{value}</strong><small>{note}</small></div>
    </div>
  );
}

export function SectionHeading({ eyebrow, title, action }: { eyebrow?: string; title: string; action?: ReactNode }) {
  return (
    <div className="section-heading">
      <div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h2>{title}</h2></div>
      {action}
    </div>
  );
}

export function JobCard({
  job,
  match,
  saved,
  onSave,
  onOpen,
  compact = false,
}: {
  job: Job;
  match: ReturnType<typeof calculateMatch>;
  saved: boolean;
  onSave: (job: Job) => void;
  onOpen: (job: Job) => void;
  compact?: boolean;
}) {
  const applyUrl = safeExternalUrl(job.applyUrl || job.sourceUrl);
  return (
    <article className={`job-card ${compact ? "job-card-compact" : ""}`}>
      <div className="job-card-main">
        <CompanyLogo job={job} />
        <div className="job-card-copy">
          <div className="job-company-line"><span>{job.company}</span><VerificationBadge job={job} compact /></div>
          <button className="job-title-link" onClick={() => onOpen(job)}>{job.title}</button>
          <div className="job-meta"><MapPin size={14} /><span>{job.location}</span><span className="meta-dot">·</span><span>{job.workplace}</span><span className="meta-dot">·</span><span>{job.type}</span></div>
        </div>
        <div className="match-pill"><strong>{match.score}%</strong><span>skill match</span></div>
        <button className={`icon-button save-button ${saved ? "saved" : ""}`} onClick={() => onSave(job)} aria-label={saved ? "Remove saved job" : "Save job"}>
          <Heart size={18} fill={saved ? "currentColor" : "none"} />
        </button>
      </div>
      <div className="job-card-tags">
        {job.skills.slice(0, compact ? 3 : 4).map((skill) => <span className="skill-chip" key={skill}>{skill}</span>)}
        <span className="salary-chip">{job.salary}</span>
      </div>
      <div className="job-card-footer">
        <div className="source-line"><ShieldCheck size={14} /><span>{job.source}</span><span className="meta-dot">·</span><Clock3 size={13} /><span>{job.posted}</span></div>
        <div className="job-card-actions">
          <button className="text-button" onClick={() => onOpen(job)}>View details <ArrowRight size={14} /></button>
          {applyUrl !== "#" ? <a className="button button-small button-dark" href={applyUrl} target="_blank" rel="noopener noreferrer">{job.verification === "verified" ? "Apply on source" : "View & apply"}<ArrowUpRight size={14} /></a> : <button className="button button-small button-dark" onClick={() => onOpen(job)}>Review <ArrowRight size={14} /></button>}
        </div>
      </div>
    </article>
  );
}

export function FilterPanel({
  filters,
  onChange,
  onClear,
  categories,
}: {
  filters: JobFilters;
  onChange: (key: keyof JobFilters, value: string) => void;
  onClear: () => void;
  categories: string[];
}) {
  const select = (label: string, key: keyof JobFilters, options: string[]) => (
    <label className="filter-field"><span>{label}</span><div className="select-wrap"><select value={filters[key]} onChange={(event) => onChange(key, event.target.value)}>{options.map((option) => <option key={option} value={option}>{option}</option>)}</select><ChevronDown size={15} /></div></label>
  );
  return (
    <div className="filter-panel-inner">
      <div className="filter-panel-title"><span><Search size={16} /> Refine results</span><button className="text-button" onClick={onClear}>Clear all</button></div>
      {select("Role category", "category", categories)}
      <label className="filter-field location-filter"><span>Location</span><input value={filters.location} onChange={(event) => onChange("location", event.target.value)} list="jobzz-location-suggestions" placeholder="Any Indian city or country" aria-label="Location, type any city or country" /><small>Type any city, state, or country</small><datalist id="jobzz-location-suggestions">{locationSuggestions.map((location) => <option key={location} value={location} />)}</datalist></label>
      {select("Region", "region", ["Everywhere", "India", "World"])}
      {select("Employment type", "type", ["All types", "Full-time", "Part-time", "Contract", "Internship"])}
      {select("Workplace", "workplace", ["Any workplace", "Remote", "Hybrid", "On-site"])}
      {select("Compensation", "salary", ["Any compensation", "Salary listed", "Salary not listed"])}
      {select("Source status", "verification", ["Any source status", "verified", "source", "review"])}
      <div className="filter-note"><ShieldCheck size={17} /><p><strong>Trust comes first.</strong><br />Source checked means the original listing was opened and cross-checked. It is not a guarantee of hiring.</p></div>
    </div>
  );
}

export function EmptyState({ icon, title, description, action }: { icon?: ReactNode; title: string; description: string; action?: ReactNode }) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">{icon || <BriefcaseBusiness size={26} />}</div>
      <h3>{title}</h3><p>{description}</p>{action}
    </div>
  );
}

export function Toast({ message, onClose }: { message: string; onClose: () => void }) {
  useEffect(() => {
    const timer = window.setTimeout(onClose, 4200);
    return () => window.clearTimeout(timer);
  }, [message, onClose]);
  return <div className="toast"><span className="toast-check"><Check size={15} /></span><span>{message}</span><button onClick={onClose} aria-label="Dismiss notification"><X size={15} /></button></div>;
}

