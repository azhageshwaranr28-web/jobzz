"use client";

import { useState, type FormEvent } from "react";
import {
  ArrowUpRight,
  BadgeCheck,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  CheckCircle2,
  CircleHelp,
  Download,
  ExternalLink,
  FileText,
  Globe2,
  LockKeyhole,
  Mail,
  MapPin,
  Save,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { ApplicationRecord, ApplicationStatus, Job, Profile } from "@/lib/data";
import { calculateMatch, formatDate, safeExternalUrl } from "@/lib/jobs";
import { CompanyLogo, Modal, VerificationBadge } from "./JobzzUI";

export type AuthCredentials = { mode: "signin" | "signup"; email: string; password: string; fullName: string };

export function AuthModal({
  onClose,
  onSubmit,
  busy,
  error,
  message,
}: {
  onClose: () => void;
  onSubmit: (credentials: AuthCredentials) => Promise<void>;
  busy: boolean;
  error: string;
  message: string;
}) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void onSubmit({ mode, email, password, fullName });
  };

  return (
    <Modal onClose={onClose} title={mode === "signin" ? "Welcome back" : "Create your private workspace"} eyebrow="Jobzz account">
      <div className="auth-intro"><span className="auth-lock"><LockKeyhole size={21} /></span><p>Your resume, saved jobs, and application history stay private to your account.</p></div>
      <div className="auth-tabs"><button className={mode === "signin" ? "active" : ""} onClick={() => setMode("signin")}>Sign in</button><button className={mode === "signup" ? "active" : ""} onClick={() => setMode("signup")}>Create account</button></div>
      <form className="stack-form" onSubmit={submit}>
        {mode === "signup" && <label>Full name<input value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Your name" autoComplete="name" /></label>}
        <label>Email address<div className="input-with-icon"><Mail size={16} /><input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" autoComplete="email" /></div></label>
        <label>Password<input type="password" required minLength={6} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 6 characters" autoComplete={mode === "signin" ? "current-password" : "new-password"} /></label>
        {error && <div className="form-message error">{error}</div>}
        {message && <div className="form-message success"><CheckCircle2 size={16} />{message}</div>}
        <button className="button button-primary button-full" disabled={busy}>{busy ? "Please wait…" : mode === "signin" ? "Sign in securely" : "Create account"}<ArrowUpRight size={16} /></button>
      </form>
      <div className="auth-footer"><span>New to Jobzz? Your demo workspace is always available.</span><button className="text-button" onClick={onClose}>Explore demo <ArrowUpRight size={14} /></button></div>
      <p className="fine-print">Email confirmation may be required for a new account. We never ask for your password by email or chat.</p>
    </Modal>
  );
}

export function JobDetailModal({
  job,
  match,
  saved,
  onSave,
  onTrack,
  onClose,
}: {
  job: Job;
  match: ReturnType<typeof calculateMatch>;
  saved: boolean;
  onSave: (job: Job) => void;
  onTrack: (job: Job) => void;
  onClose: () => void;
}) {
  return (
    <Modal onClose={onClose} title="Job details" eyebrow={job.source} wide>
      <div className="job-detail-hero">
        <CompanyLogo job={job} size="large" />
        <div className="job-detail-title"><div className="job-company-line"><span>{job.company}</span><VerificationBadge job={job} /></div><h3>{job.title}</h3><div className="job-meta"><MapPin size={15} />{job.location}<span className="meta-dot">·</span>{job.workplace}<span className="meta-dot">·</span>{job.type}</div></div>
        <div className="detail-match"><strong>{match.score}%</strong><span>skill match</span></div>
      </div>
      <div className="detail-action-row"><div className="detail-tags">{job.skills.map((skill) => <span className="skill-chip" key={skill}>{skill}</span>)}</div><div className="detail-actions"><button className={`button button-secondary ${saved ? "is-saved" : ""}`} onClick={() => onSave(job)}><Save size={15} />{saved ? "Saved" : "Save job"}</button><button className="button button-secondary" onClick={() => onTrack(job)}><BriefcaseBusiness size={15} />Track</button>{job.verification === "verified" ? <a className="button button-primary" href={safeExternalUrl(job.applyUrl)} target="_blank" rel="noreferrer">Apply on source <ArrowUpRight size={15} /></a> : <span className="review-pill">Two checks required</span>}</div></div>
      <div className="detail-content-grid">
        <div className="detail-main-content">
          <section><h4>About the role</h4><p>{job.description}</p></section>
          <section><h4>What they’re looking for</h4><ul className="requirement-list">{job.requirements.map((requirement, index) => <li key={`${requirement}-${index}`}><Check size={14} /><span>{requirement}</span></li>)}</ul></section>
          <section><h4>Skills in this listing</h4><div className="detail-tags">{job.skills.map((skill) => <span className="skill-chip" key={skill}>{skill}</span>)}</div></section>
        </div>
        <aside className="detail-aside">
          <div className="match-explain"><div className="eyebrow"><Sparkles size={13} /> Why this match?</div><ul>{match.reasons.map((reason) => <li key={reason}><Check size={13} />{reason}</li>)}</ul><p>Matches update when you edit your profile.</p></div>
          <div className="verification-explain"><div className="eyebrow"><ShieldCheck size={13} /> Source check</div><ul>{job.checks.map((check) => <li key={check}>{job.verification === "verified" ? <BadgeCheck size={13} /> : <CircleHelp size={13} />}{check}</li>)}</ul><p>Always confirm the employer’s official domain before sharing documents.</p></div>
          <div className="detail-meta-list"><span><CalendarDays size={14} />Posted: {job.posted}</span><span><Globe2 size={14} />{job.region}</span><span><FileText size={14} />{job.salary}</span></div>
          <a className="source-link" href={safeExternalUrl(job.sourceUrl)} target="_blank" rel="noreferrer">View original listing <ExternalLink size={14} /></a>
        </aside>
      </div>
      <div className="scam-reminder"><ShieldCheck size={17} /><span><strong>Before you apply:</strong> never pay a fee, share an OTP, or send bank details to secure a job.</span></div>
    </Modal>
  );
}

const statusOptions: { value: ApplicationStatus; label: string }[] = [
  { value: "saved", label: "Saved for later" },
  { value: "applied", label: "Applied" },
  { value: "screening", label: "Screening" },
  { value: "interview", label: "Interview" },
  { value: "offer", label: "Offer" },
  { value: "rejected", label: "Not selected" },
  { value: "withdrawn", label: "Withdrawn" },
];

export function TrackModal({
  job,
  existing,
  onSave,
  onClose,
}: {
  job: Job;
  existing?: ApplicationRecord;
  onSave: (record: ApplicationRecord) => Promise<void>;
  onClose: () => void;
}) {
  const [status, setStatus] = useState<ApplicationStatus>(existing?.status || "saved");
  const [notes, setNotes] = useState(existing?.notes || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true); setError("");
    const now = new Date().toISOString();
    const shouldHaveDate = ["applied", "screening", "interview", "offer"].includes(status);
    try {
      await onSave({
        id: existing?.id || (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `${job.id}-${Date.now()}`),
        jobId: job.id,
        title: job.title,
        company: job.company,
        location: job.location,
        status,
        appliedAt: shouldHaveDate ? existing?.appliedAt || now : existing?.appliedAt || null,
        notes,
        sourceUrl: job.sourceUrl,
        updatedAt: now,
      });
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save this application. Please try again.");
    } finally { setBusy(false); }
  };

  return (
    <Modal onClose={onClose} title="Track this application" eyebrow="Private application tracker">
      <div className="track-job-summary"><CompanyLogo job={job} size="small" /><div><strong>{job.title}</strong><span>{job.company} · {job.location}</span></div></div>
      <form className="stack-form" onSubmit={submit}>
        <label>Current stage<div className="select-wrap"><select value={status} onChange={(event) => setStatus(event.target.value as ApplicationStatus)}>{statusOptions.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}</select></div></label>
        <label>Notes<textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={5} placeholder="Recruiter, referral, interview date, or a reminder for follow-up…" /></label>
        <div className="track-date-note"><CalendarDays size={15} /><span>{existing?.appliedAt ? `Application date: ${formatDate(existing.appliedAt)}` : "We’ll add today’s date when you mark a stage as Applied or later."}</span></div>
        {error && <div className="form-message error">{error}</div>}
        <div className="modal-actions"><button type="button" className="button button-secondary" onClick={onClose}>Cancel</button><button className="button button-primary" disabled={busy}>{busy ? "Saving…" : "Save application"}<Check size={15} /></button></div>
      </form>
    </Modal>
  );
}

export function SaveSearchModal({
  initialRole,
  initialLocation,
  onSave,
  onClose,
}: {
  initialRole: string;
  initialLocation: string;
  onSave: (role: string, location: string, frequency: string) => Promise<void>;
  onClose: () => void;
}) {
  const [role, setRole] = useState(initialRole === "All roles" ? "" : initialRole);
  const [location, setLocation] = useState(initialLocation === "All locations" ? "" : initialLocation);
  const [frequency, setFrequency] = useState("Daily");
  const [busy, setBusy] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true);
    try { await onSave(role, location, frequency); onClose(); } finally { setBusy(false); }
  };
  return <Modal onClose={onClose} title="Save this job search" eyebrow="Your private preferences"><form className="stack-form" onSubmit={submit}><label>Role or keyword<input value={role} onChange={(event) => setRole(event.target.value)} placeholder="e.g. Full Stack Engineer" /></label><label>Location<input value={location} onChange={(event) => setLocation(event.target.value)} placeholder="e.g. Bengaluru or Remote" /></label><label>Reminder frequency<div className="select-wrap"><select value={frequency} onChange={(event) => setFrequency(event.target.value)}><option>Daily</option><option>Weekly</option><option>Only when I visit</option></select></div></label><div className="form-message success"><ShieldCheck size={16} />Saved to this workspace. Email delivery requires a notification service.</div><div className="modal-actions"><button type="button" className="button button-secondary" onClick={onClose}>Cancel</button><button className="button button-primary" disabled={busy}>{busy ? "Saving…" : "Save search"}<Save size={15} /></button></div></form></Modal>;
}

export function IntegrationModal({ kind, onClose, onExport }: { kind: "gmail" | "drive"; onClose: () => void; onExport: () => void }) {
  const gmail = kind === "gmail";
  return <Modal onClose={onClose} title={gmail ? "Gmail job matching" : "Google Drive backup"} eyebrow="Workspace integrations"><div className="integration-hero">{gmail ? <Mail size={25} /> : <Download size={25} />}<div><h3>{gmail ? "Find application updates in your inbox" : "Keep a dated record of every application"}</h3><p>{gmail ? "A production integration can read only job-related messages after you explicitly connect Gmail." : "Export a dated CSV or JSON snapshot and store it in your private jobzz Drive folder."}</p></div></div><div className="integration-steps"><div><span>1</span><p><strong>Connect explicitly</strong><br />{gmail ? "Use a read-only OAuth consent screen in the deployed app. Do not paste inbox credentials into Jobzz." : "Use Google Drive OAuth in the deployed app, or upload an export manually."}</p></div><div><span>2</span><p><strong>Keep data private</strong><br />Only job-related metadata should be synced. Resumes and message bodies should never be public.</p></div><div><span>3</span><p><strong>Review before syncing</strong><br />Verify sender domains and original job links. An email alone is not proof of a genuine vacancy.</p></div></div><div className="form-message"><LockKeyhole size={16} />This browser does not have end-user Gmail or Drive OAuth configured yet.</div><div className="modal-actions">{!gmail && <button className="button button-primary" onClick={onExport}><Download size={15} />Download dated backup</button>}<button className="button button-secondary" onClick={onClose}>Close</button></div></Modal>;
}

export function SafetyModal({ onClose }: { onClose: () => void }) {
  return <Modal onClose={onClose} title="How Jobzz checks a listing" eyebrow="Trust & safety"><div className="safety-hero"><ShieldCheck size={28} /><div><h3>Two independent checks before a “Source checked” badge</h3><p>Jobzz requires two independent Arena-agent checks before marking a listing verified. Public feeds and community leads remain review items; no badge is a guarantee of a job.</p></div></div><div className="safety-checks"><div><span>01</span><div><strong>Open the original listing</strong><p>Check the title, employer, location, description, and application destination.</p></div></div><div><span>02</span><div><strong>Cross-check company identity</strong><p>Compare the company/careers domain and look for consistent role details.</p></div></div></div><div className="safety-rules"><h4>Red flags to stop immediately</h4><ul><li>Asking for money, gift cards, or bank details</li><li>Requesting an OTP, password, or identity documents through chat</li><li>Using a lookalike domain or a personal email for official hiring</li><li>Pressuring you to apply before verifying the employer</li></ul></div><div className="modal-actions"><button className="button button-primary" onClick={onClose}>Got it</button></div></Modal>;
}
