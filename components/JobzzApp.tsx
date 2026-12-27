"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Bell,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock3,
  Cloud,
  Code2,
  Download,
  ExternalLink,
  FileText,
  FolderOpen,
  Globe2,
  Heart,
  LayoutDashboard,
  LayoutGrid,
  List,
  Loader2,
  LockKeyhole,
  LogOut,
  Mail,
  MapPin,
  Menu,
  MoreHorizontal,
  Search,
  Send,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Target,
  TrendingUp,
  UserRound,
  Users,
  X,
} from "lucide-react";
import {
  defaultProfile,
  sources,
  walkInPortals,
  type ApplicationRecord,
  type ApplicationStatus,
  type Job,
  type Profile,
} from "@/lib/data";
import {
  applicationCounts,
  applicationsToCsv,
  calculateMatch,
  downloadTextFile,
  emptyFilters,
  filterJobs,
  formatDate,
  getPortalSearchLinks,
  locationSuggestions,
  profileCompleteness,
  safeExternalUrl,
  type JobFilters,
} from "@/lib/jobs";
import { createRecordId, type CommunityLeadRecord, type SavedSearchRecord } from "@/lib/integrations";
import {
  deleteSavedSearch,
  fetchUserData,
  getLocalApplications,
  getLocalLeads,
  getLocalProfile,
  getLocalSavedJobs,
  getLocalSavedSearches,
  isSupabaseConfigured,
  logIntegrationEvent,
  removeLegacyDemoRecords,
  persistApplication,
  persistProfile,
  persistSavedJob,
  persistSavedSearch,
  saveLocalApplications,
  saveLocalLeads,
  supabase,
} from "@/lib/supabase";
import {
  CompanyLogo,
  EmptyState,
  FilterPanel,
  JobCard,
  ProgressRing,
  SectionHeading,
  StatCard,
  Toast,
} from "./JobzzUI";
import { ConnectionsWorkspace } from "./ConnectionsWorkspace";
import {
  AuthModal,
  IntegrationModal,
  JobDetailModal,
  SafetyModal,
  SaveSearchModal,
  TrackModal,
  type AuthCredentials,
  type OAuthProvider,
} from "./Modals";

type Page = "overview" | "jobs" | "applications" | "walkin" | "sources" | "connections" | "profile";
type FeedStatus = { source: string; status: "live" | "unavailable"; count: number };
type SortMode = "match" | "newest" | "company";
type CommunityLead = CommunityLeadRecord;

const techCategories = ["Engineering", "Data & AI", "DevOps & Cloud", "Customer Engineering"];

function CategoryGlyph({ name }: { name: string }) {
  if (name === "Engineering") return <Code2 size={21} />;
  if (name === "Data & AI") return <Sparkles size={21} />;
  if (name === "DevOps & Cloud") return <Cloud size={21} />;
  if (name === "Non-IT") return <Users size={21} />;
  return <BriefcaseBusiness size={21} />;
}

function jobFromRecord(record: ApplicationRecord): Job {
  return {
    id: record.jobId,
    title: record.title,
    company: record.company,
    location: record.location,
    region: "India",
    workplace: "Remote",
    type: "Full-time",
    category: "Engineering",
    salary: "Not listed",
    salaryListed: false,
    posted: "Saved application",
    source: "Jobzz tracker",
    sourceUrl: record.sourceUrl,
    applyUrl: record.sourceUrl,
    description: "This role is saved in your private application tracker. Open the original source for the latest listing.",
    requirements: [],
    skills: [],
    verification: "review",
    checks: ["Saved from a source listing", "Re-check the original posting"],
    color: "#64748b",
  };
}

export default function JobzzApp() {
  const [page, setPage] = useState<Page>("overview");
  const [jobs, setJobs] = useState<Job[]>([]);
  const [feedStatus, setFeedStatus] = useState<FeedStatus[]>([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [filters, setFilters] = useState<JobFilters>(emptyFilters);
  const [sort, setSort] = useState<SortMode>("match");
  const [jobView, setJobView] = useState<"list" | "grid">("list");
  const [profile, setProfile] = useState<Profile>(defaultProfile);
  const [profileDraft, setProfileDraft] = useState<Profile>(defaultProfile);
  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [savedJobs, setSavedJobs] = useState<Job[]>([]);
  const [savedSearches, setSavedSearches] = useState<SavedSearchRecord[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const sessionUserRef = useRef<string | null | undefined>(undefined);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [trackJob, setTrackJob] = useState<Job | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [saveSearchOpen, setSaveSearchOpen] = useState(false);
  const [integration, setIntegration] = useState<"gmail" | "drive" | "sheets" | null>(null);
  const [safetyOpen, setSafetyOpen] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [appFilter, setAppFilter] = useState("all");
  const [activeTab, setActiveTab] = useState<"foryou" | "india" | "world" | "remote">("foryou");
  const [sourceQuery, setSourceQuery] = useState("");
  const [heroQuery, setHeroQuery] = useState("");
  const [heroLocation, setHeroLocation] = useState("All locations");
  const [toast, setToast] = useState<string | null>(null);
  const [today, setToday] = useState("Your daily digest");
  const [leads, setLeads] = useState<CommunityLead[]>([]);
  const [leadUrl, setLeadUrl] = useState("");
  const [leadCompany, setLeadCompany] = useState("");
  const [leadRole, setLeadRole] = useState("");

  const notify = useCallback((message: string) => setToast(message), []);
  const closeToast = useCallback(() => setToast(null), []);

  const fetchJobs = useCallback(async () => {
    if (!supabase) {
      setJobs([]);
      setFeedStatus([]);
      setLoadingJobs(false);
      setAuthOpen(true);
      notify("Supabase authentication is not configured. Job search requires sign-in.");
      return;
    }
    setLoadingJobs(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setJobs([]);
        setFeedStatus([]);
        setAuthOpen(true);
        notify("Sign in to search jobs.");
        return;
      }
      const response = await fetch("/api/jobs", {
        cache: "no-store",
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      if (response.status === 401 || response.status === 403) {
        setJobs([]);
        setFeedStatus([]);
        setAuthOpen(true);
        notify("Your session has expired. Please sign in again to search jobs.");
        return;
      }
      if (!response.ok) throw new Error("Job feed is temporarily unavailable");
      const payload = await response.json() as { jobs: Job[]; feedStatus: FeedStatus[] };
      const unique = new Map<string, Job>();
      payload.jobs.forEach((job) => unique.set(job.id, job));
      setJobs(Array.from(unique.values()));
      setFeedStatus(payload.feedStatus || []);
    } catch {
      setFeedStatus([
        { source: "Remotive", status: "unavailable", count: 0 },
        { source: "Arbeitnow", status: "unavailable", count: 0 },
      ]);
      notify("Live feeds are unavailable. No listing is marked confirmed until two independent checks pass.");
    } finally { setLoadingJobs(false); }
  }, [notify]);

  const loadUserData = useCallback(async (nextUser: User) => {
    try {
      const data = await fetchUserData(nextUser);
      setProfile(data.profile);
      setProfileDraft(data.profile);
      setApplications(data.applications);
      setSavedJobs(data.savedJobs);
      setSavedSearches(data.savedSearches.filter((item) => item.source === "public"));
      setLeads(data.leads);
    } catch {
      const localProfile = getLocalProfile(nextUser);
      setProfile(localProfile);
      setProfileDraft(localProfile);
      setApplications(getLocalApplications(nextUser));
      setSavedJobs(getLocalSavedJobs(nextUser));
      setSavedSearches(getLocalSavedSearches(nextUser).filter((item) => item.source === "public"));
      setLeads(getLocalLeads<CommunityLead>(nextUser));
      notify("Signed in. Could not sync cloud data, so this user’s device-local copy is shown.");
    }
  }, [notify]);

  useEffect(() => {
    removeLegacyDemoRecords();
    const localProfile = getLocalProfile();
    setProfile(localProfile);
    setProfileDraft(localProfile);
    setApplications(getLocalApplications());
    setSavedJobs(getLocalSavedJobs());
    setSavedSearches(getLocalSavedSearches().filter((item) => item.source === "public"));
    setLeads(getLocalLeads<CommunityLead>());
    setToday(new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long" }).format(new Date()));

    if (!supabase) {
      setAuthReady(true);
      setLoadingJobs(false);
      return;
    }

    let mounted = true;
    const applySession = (nextUser: User | null) => {
      if (!mounted) return;
      removeLegacyDemoRecords(nextUser);
      setUser(nextUser);
      setAuthReady(true);
      const nextUserId = nextUser?.id ?? null;
      if (sessionUserRef.current === nextUserId) return;
      sessionUserRef.current = nextUserId;

      if (nextUser) {
        window.setTimeout(() => {
          if (!mounted) return;
          void loadUserData(nextUser);
          void fetchJobs();
        }, 0);
      } else {
        const localProfile = getLocalProfile();
        setProfile(localProfile);
        setProfileDraft(localProfile);
        setApplications(getLocalApplications());
        setSavedJobs(getLocalSavedJobs());
        setSavedSearches(getLocalSavedSearches().filter((item) => item.source === "public"));
        setLeads(getLocalLeads<CommunityLead>());
        setJobs([]);
        setFeedStatus([]);
        setLoadingJobs(false);
        setSelectedJob(null);
        setTrackJob(null);
      }
    };

    void supabase.auth.getSession().then(({ data }) => applySession(data.session?.user || null));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => applySession(session?.user || null));
    return () => { mounted = false; listener.subscription.unsubscribe(); };
  }, [fetchJobs, loadUserData]);

  useEffect(() => { setProfileDraft(profile); }, [profile]);

  const filteredMatches = useMemo(() => filterJobs(jobs, filters, profile), [jobs, filters, profile]);
  const visibleMatches = useMemo(() => {
    const result = [...filteredMatches];
    if (sort === "company") result.sort((a, b) => a.job.company.localeCompare(b.job.company));
    if (sort === "newest") result.sort((a, b) => b.job.posted.localeCompare(a.job.posted));
    return result;
  }, [filteredMatches, sort]);

  const overviewMatches = useMemo(() => {
    let result = filterJobs(jobs, emptyFilters, profile);
    if (activeTab === "india") result = result.filter((item) => item.job.region === "India");
    if (activeTab === "world") result = result.filter((item) => item.job.region === "World");
    if (activeTab === "remote") result = result.filter((item) => item.job.workplace === "Remote");
    return result.slice(0, 10);
  }, [jobs, profile, activeTab]);

  const categoryOptions = useMemo(() => ["All roles", "Non-IT", ...Array.from(new Set(jobs.map((job) => job.category))).sort()], [jobs]);
  const savedIds = useMemo(() => new Set(savedJobs.map((job) => job.id)), [savedJobs]);
  const counts = applicationCounts(applications);
  const completion = profileCompleteness(profile);
  const displayName = profile.fullName || String(user?.user_metadata?.full_name || "Job seeker");
  const liveFeeds = feedStatus.filter((feed) => feed.status === "live");
  const indiaCount = jobs.filter((job) => job.region === "India").length;
  const worldCount = jobs.filter((job) => job.region === "World").length;
  const maxRegionCount = Math.max(indiaCount, worldCount, 1);
  const filteredApplications = appFilter === "all" ? applications : applications.filter((item) => item.status === appFilter);
  const filteredSources = sources.filter((source) => `${source.name} ${source.domain} ${source.region} ${source.kind}`.toLowerCase().includes(sourceQuery.toLowerCase()));

  const navigate = (nextPage: Page) => {
    setPage(nextPage);
    setMobileNav(false);
    setFilterOpen(false);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const updateFilter = (key: keyof JobFilters, value: string) => setFilters((current) => ({ ...current, [key]: value }));
  const clearFilters = () => setFilters(emptyFilters);
  const openAuth = () => { setAuthError(""); setAuthMessage(""); setAuthOpen(true); };
  const openSaveSearch = () => {
    if (!user) {
      openAuth();
      notify("Sign in to save a public job search.");
      return;
    }
    setSaveSearchOpen(true);
  };
  const openTrack = (job: Job) => { setSelectedJob(null); setTrackJob(job); };

  const handleSaveJob = async (job: Job) => {
    const isSaved = savedIds.has(job.id);
    try {
      const result = await persistSavedJob(user, job, !isSaved);
      setSavedJobs(result.jobs);
      notify(result.synced ? (isSaved ? "Removed from your cloud shortlist." : "Saved to your private shortlist.") : (isSaved ? "Removed from this device’s shortlist." : "Saved on this device. Sign in to sync."));
    } catch (error) { notify(error instanceof Error ? error.message : "Could not update your shortlist."); }
  };

  const handlePersistApplication = async (record: ApplicationRecord) => {
    const result = await persistApplication(user, record);
    setApplications((current) => {
      const next = [result.record, ...current.filter((item) => item.jobId !== record.jobId)];
      if (!user) saveLocalApplications(next, user);
      return next;
    });
    notify(result.synced ? "Application updated in your private workspace." : "Application saved on this device. Sign in to sync.");
  };

  const handleStatusChange = async (record: ApplicationRecord, status: ApplicationStatus) => {
    const now = new Date().toISOString();
    const shouldHaveDate = ["applied", "screening", "interview", "offer"].includes(status);
    try {
      await handlePersistApplication({ ...record, status, appliedAt: shouldHaveDate ? record.appliedAt || now : record.appliedAt, updatedAt: now });
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not update the application stage.");
    }
  };

  const handleProfileSave = async (event: FormEvent) => {
    event.preventDefault();
    try {
      const result = await persistProfile(user, profileDraft);
      setProfile(profileDraft);
      notify(result.synced ? "Profile saved securely to Supabase." : "Profile saved on this device. Sign in to sync across devices.");
    } catch (error) { notify(error instanceof Error ? error.message : "Could not save your profile."); }
  };

  const handleAuth = async (credentials: AuthCredentials) => {
    if (!supabase) { setAuthError("Supabase authentication is not configured yet."); return; }
    setAuthBusy(true); setAuthError(""); setAuthMessage("");
    try {
      if (credentials.mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: credentials.email,
          password: credentials.password,
          options: { data: { full_name: credentials.fullName } },
        });
        if (error) throw error;
        if (data.session && data.user) {
          sessionUserRef.current = data.user.id;
          setUser(data.user); setAuthReady(true); await loadUserData(data.user); void fetchJobs(); setAuthOpen(false); notify("Your private Jobzz workspace is ready.");
        } else setAuthMessage("Check your inbox to confirm your email, then sign in.");
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email: credentials.email, password: credentials.password });
        if (error) throw error;
        if (data.user) {
          sessionUserRef.current = data.user.id;
          setUser(data.user); setAuthReady(true); await loadUserData(data.user); void fetchJobs(); setAuthOpen(false); notify("Welcome back to your private workspace.");
        }
      }
    } catch (error) { setAuthError(error instanceof Error ? error.message : "Could not authenticate. Please try again."); }
    finally { setAuthBusy(false); }
  };

  const handleOAuth = async (provider: OAuthProvider) => {
    if (!supabase) { setAuthError("Supabase authentication is not configured yet."); return; }
    setAuthBusy(true); setAuthError(""); setAuthMessage("");
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: `${window.location.origin}/` },
      });
      if (error) throw error;
    } catch (error) {
      const providerName = provider === "google" ? "Google" : "GitHub";
      setAuthError(`${providerName} sign-in needs OAuth keys enabled in Supabase Auth → Sign In / Providers. ${error instanceof Error ? error.message : "Please try again."}`);
    } finally { setAuthBusy(false); }
  };

  const handleMagicLink = async (email: string) => {
    if (!supabase) { setAuthError("Supabase authentication is not configured yet."); return; }
    setAuthBusy(true); setAuthError(""); setAuthMessage("");
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: `${window.location.origin}/` },
      });
      if (error) throw error;
      setAuthMessage("Check your inbox for a secure sign-in link. The link expires shortly.");
    } catch (error) { setAuthError(error instanceof Error ? error.message : "Could not send a sign-in link."); }
    finally { setAuthBusy(false); }
  };

  const handleSignOut = async () => {
    if (supabase) await supabase.auth.signOut();
    removeLegacyDemoRecords();
    const localProfile = getLocalProfile();
    sessionUserRef.current = null;
    setUser(null);
    setAuthReady(true);
    setProfile(localProfile); setProfileDraft(localProfile);
    setApplications(getLocalApplications()); setSavedJobs(getLocalSavedJobs());
    setSavedSearches(getLocalSavedSearches().filter((item) => item.source === "public"));
    setLeads(getLocalLeads<CommunityLead>());
    setJobs([]); setFeedStatus([]); setLoadingJobs(false);
    setSelectedJob(null); setTrackJob(null);
    notify("Signed out. Your separate local workspace is still available.");
  };

  const handleExportCsv = () => {
    if (!applications.length) { notify("Track a job first, then export your application history."); return; }
    downloadTextFile(`jobzz-applications-${new Date().toISOString().slice(0, 10)}.csv`, applicationsToCsv(applications), "text/csv");
    notify("Dated application CSV downloaded.");
  };

  const handleExportBackup = () => {
    const backup = { exportedAt: new Date().toISOString(), ownerId: user?.id || "local-workspace", profile, applications, savedJobs, savedSearches, leads };
    downloadTextFile(`jobzz-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(backup, null, 2), "application/json");
    notify("Private JSON backup downloaded. Automatic Drive upload requires end-user OAuth.");
  };

  const handleSaveSearch = async (role: string, location: string) => {
    if (!user) {
      setSaveSearchOpen(false);
      setAuthOpen(true);
      notify("Sign in to save a job search.");
      return;
    }
    const now = new Date().toISOString();
    const id = createRecordId();
    const record: SavedSearchRecord = {
      id, role: role || "All roles", location, frequency: "Only when I visit", source: "public",
      status: "active",
      lastCheckedAt: null, createdAt: now, updatedAt: now,
    };
    const result = await persistSavedSearch(user, record);
    setSavedSearches((current) => [result.record, ...current.filter((item) => item.id !== record.id)]);
    try { await logIntegrationEvent(user, "saved_search", { role: record.role, location: record.location, frequency: record.frequency, source: record.source }); } catch { /* The workspace record is already saved. */ }
    notify(result.synced ? "Saved search synced to your private cloud workspace." : "Saved search stored on this device.");
  };

  const handleRemoveSearch = async (record: SavedSearchRecord) => {
    try {
      await deleteSavedSearch(user, record);
      setSavedSearches((current) => current.filter((item) => item.id !== record.id));
      notify("Saved search removed.");
    } catch (error) { notify(error instanceof Error ? error.message : "Could not remove the saved search."); }
  };

  const handleCheckSearch = async (record: SavedSearchRecord) => {
    if (!user) {
      setAuthOpen(true);
      notify("Sign in to refresh public job feeds.");
      return;
    }
    const now = new Date().toISOString();
    try {
      const result = await persistSavedSearch(user, { ...record, lastCheckedAt: now });
      setSavedSearches((current) => current.map((item) => item.id === record.id ? result.record : item));
      await fetchJobs();
      notify("Public feeds refreshed. Listings remain source-attributed review items.");
    } catch (error) { notify(error instanceof Error ? error.message : "Could not refresh this saved search."); }
  };

  const handleSubmitLead = async (event: FormEvent) => {
    event.preventDefault();
    const url = safeExternalUrl(leadUrl);
    if (url === "#") { notify("Paste a valid http(s) link for review."); return; }
    const lead: CommunityLead = { id: `${Date.now()}`, url, company: leadCompany.trim() || "Company not supplied", role: leadRole.trim() || "Role not supplied", status: "Needs review", createdAt: new Date().toISOString() };
    const next = [lead, ...leads];
    setLeads(next); saveLocalLeads(next, user);
    try { await logIntegrationEvent(user, "community_lead_submitted", lead); } catch { /* Keep the local review record if the audit event fails. */ }
    setLeadUrl(""); setLeadCompany(""); setLeadRole("");
    notify("Lead saved as Needs review. It will not appear as a verified job.");
  };

  const submitHeroSearch = (event: FormEvent) => {
    event.preventDefault();
    setFilters((current) => ({ ...current, query: heroQuery, location: heroLocation }));
    navigate("jobs");
    if (!user) openAuth();
  };

  const navItems: { id: Page; label: string; icon: ReactNode }[] = [
    { id: "overview", label: "Overview", icon: <LayoutDashboard size={18} /> },
    { id: "jobs", label: "Find jobs", icon: <Search size={18} /> },
    { id: "applications", label: "Applications", icon: <BriefcaseBusiness size={18} /> },
    { id: "walkin", label: "Daily walk-ins", icon: <CalendarDays size={18} /> },
    { id: "sources", label: "Sources & integrations", icon: <Globe2 size={18} /> },
    { id: "connections", label: "Feeds & searches", icon: <Bell size={18} /> },
    { id: "profile", label: "My profile", icon: <UserRound size={18} /> },
  ];
  const pageLabel = navItems.find((item) => item.id === page)?.label || "Overview";

  const renderOverview = () => (
    <div className="page overview-page">
      <div className="page-heading">
        <div><div className="eyebrow">{today}</div><h1>Your next move, <span>made clearer.</span></h1><p>Fresh matches, trusted sources, and every application—together in one private workspace.</p></div>
        <div className="heading-actions"><button className="button button-secondary" onClick={() => void fetchJobs()} disabled={loadingJobs}>{loadingJobs ? <Loader2 className="spin" size={16} /> : <TrendingUp size={16} />}Refresh feed</button><button className="button button-primary" onClick={openSaveSearch}><Bell size={16} />Save a search</button></div>
      </div>

      <section className="hero-card">
        <div className="hero-copy"><div className="hero-eyebrow"><Sparkles size={14} /> YOUR PRIVATE JOB WORKSPACE</div><h2>Less searching.<br /><em>More opportunities.</em></h2><p>Search any Indian city and worldwide roles with skill-based matches and original source links.</p></div>
        <form className="hero-search" onSubmit={submitHeroSearch}>
          <div className="hero-search-field"><Search size={18} /><input value={heroQuery} onChange={(event) => setHeroQuery(event.target.value)} placeholder="Role, skill, or company" aria-label="Search role, skill, or company" /></div>
          <div className="hero-search-divider" />
          <div className="hero-search-field hero-location"><MapPin size={18} /><input value={heroLocation} onChange={(event) => setHeroLocation(event.target.value)} list="hero-location-suggestions" placeholder="Any city or country" aria-label="Search any Indian city or country" /><datalist id="hero-location-suggestions">{locationSuggestions.map((location) => <option key={location} value={location} />)}</datalist></div>
          <button className="button button-primary hero-search-button">Find jobs <ArrowRight size={16} /></button>
        </form>
        <div className="hero-visual" aria-hidden="true"><div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" /><div className="hero-mini-card"><span className="mini-card-icon"><Target size={18} /></span><div><strong>{jobs.length}</strong><span>roles in your workspace</span></div></div><div className="hero-float"><ShieldCheck size={15} /> Source aware</div></div>
      </section>

      <div className="stats-grid">
        <StatCard icon={<Target size={20} />} label="Top matches" value={jobs.length} note="Ranked for your profile" />
        <StatCard icon={<ShieldCheck size={20} />} label="Source checked" value={jobs.filter((job) => job.verification === "verified").length} note="Two independent checks required" tone="blue" />
        <StatCard icon={<BriefcaseBusiness size={20} />} label="Applications" value={applications.length} note={applications.length ? `${counts.interviews} interviews in motion` : "Start tracking your next move"} tone="violet" />
        <StatCard icon={<Heart size={20} />} label="Shortlisted" value={savedJobs.length} note="Your saved opportunities" tone="amber" />
      </div>

      <div className="dashboard-grid">
        <section className="panel matches-panel">
          <SectionHeading eyebrow="Curated for you" title="Top 10 matches for you" action={<button className="text-button" onClick={() => navigate("jobs")}>View all jobs <ArrowRight size={14} /></button>} />
          {!user ? <EmptyState icon={<LockKeyhole size={25} />} title="Sign in to see your matches" description="Your local profile is ready. Sign in with Supabase to load public-feed listings and original application links." action={<button className="button button-primary" onClick={openAuth}>Sign in to search jobs <ArrowRight size={15} /></button>} /> : <>
            <div className="tab-row">{([{ id: "foryou", label: "For you" }, { id: "india", label: "India" }, { id: "world", label: "Worldwide" }, { id: "remote", label: "Remote" }] as const).map((tab) => <button key={tab.id} className={activeTab === tab.id ? "active" : ""} onClick={() => setActiveTab(tab.id)}>{tab.label}</button>)}</div>
            <p className="panel-description">Public-feed links open the original listing. Review the source and employer before applying; verification badges remain separate.</p>
            <div className="overview-job-list">{overviewMatches.map(({ job, match }) => <JobCard key={job.id} job={job} match={match} saved={savedIds.has(job.id)} onSave={(item) => void handleSaveJob(item)} onOpen={setSelectedJob} compact />)}</div>
            {!overviewMatches.length && <EmptyState icon={<Search size={25} />} title="No matches in this view" description="Try another tab or explore all jobs with your filters." action={<button className="button button-secondary" onClick={() => navigate("jobs")}>Explore all jobs</button>} />}
          </>}
        </section>

        <aside className="dashboard-side">
          <section className="panel profile-snapshot">
            <div className="snapshot-top"><div><div className="eyebrow">Your profile</div><h3>{displayName}</h3><p>{profile.headline || "Add your professional headline"}</p></div><ProgressRing value={completion} size={70} /></div>
            <div className="snapshot-location"><MapPin size={14} />{profile.location || "Add your location"}<span>·</span>{profile.experienceYears} yrs experience</div>
            <div className="snapshot-skills">{profile.skills.slice(0, 4).map((skill) => <span key={skill}>{skill}</span>)}{profile.skills.length > 4 && <span>+{profile.skills.length - 4}</span>}</div>
            <button className="button button-secondary button-full" onClick={() => navigate("profile")}>Complete your profile <ArrowRight size={15} /></button>
          </section>

          <section className="panel pulse-card">
            <SectionHeading title="Job search pulse" action={<span className="live-dot-label"><i />Live</span>} />
            <div className="pulse-chart"><div className="pulse-bar-group"><div className="pulse-bar india" style={{ height: `${Math.max(18, (indiaCount / maxRegionCount) * 100)}%` }} /><span>India</span><strong>{indiaCount}</strong></div><div className="pulse-bar-group"><div className="pulse-bar world" style={{ height: `${Math.max(18, (worldCount / maxRegionCount) * 100)}%` }} /><span>World</span><strong>{worldCount}</strong></div><div className="pulse-copy"><TrendingUp size={18} /><p><strong>{liveFeeds.length || 2} feeds</strong><br />checking for fresh roles</p></div></div>
            <div className="feed-status-list">{feedStatus.length ? feedStatus.map((feed) => <div key={feed.source}><span className={feed.status === "live" ? "status-dot live" : "status-dot"} />{feed.source}<strong>{feed.status === "live" ? `${feed.count} roles` : "Retry"}</strong></div>) : <div><span className="status-dot live" />Public job feeds<strong>Ready</strong></div>}</div>
          </section>

          <section className="panel safety-card"><div className="safety-card-icon"><ShieldCheck size={22} /></div><div><h3>Scam-safe by design</h3><p>Official links first. Community leads stay in review until checked.</p><button className="text-button" onClick={() => setSafetyOpen(true)}>How verification works <ArrowRight size={14} /></button></div></section>
        </aside>
      </div>

      <section className="category-section"><SectionHeading eyebrow="Explore your options" title="Roles that fit your next chapter" action={<button className="text-button" onClick={() => { clearFilters(); navigate("jobs"); }}>Browse everything <ArrowRight size={14} /></button>} /><div className="category-grid">{[{ name: "Engineering", label: "Engineering", note: "Build products & platforms" }, { name: "Data & AI", label: "Data & AI", note: "Models, pipelines & insights" }, { name: "DevOps & Cloud", label: "DevOps & Cloud", note: "Infrastructure & reliability" }, { name: "Non-IT", label: "Non-IT & other", note: "Design, sales, finance & more" }].map((category) => { const count = category.name === "Non-IT" ? jobs.filter((job) => !techCategories.includes(job.category)).length : jobs.filter((job) => job.category === category.name).length; return <button className="category-card" key={category.name} onClick={() => { setFilters({ ...emptyFilters, category: category.name }); navigate("jobs"); }}><span className="category-icon"><CategoryGlyph name={category.name} /></span><div><strong>{category.label}</strong><span>{category.note}</span></div><span className="category-count">{count}</span><ChevronRight size={17} /></button>; })}</div></section>
    </div>
  );

  const renderSessionLoading = () => (
    <div className="page jobs-page">
      <section className="panel"><EmptyState icon={<Loader2 className="spin" size={26} />} title="Checking your session" description="Job search becomes available after Supabase confirms your sign-in." /></section>
    </div>
  );

  const renderAuthRequired = () => (
    <div className="page jobs-page">
      <div className="page-heading"><div><div className="eyebrow">Job explorer</div><h1>Sign in to <span>find work.</span></h1><p>Your local profile and workspace are still available. Sign in to load official public-feed listings.</p></div></div>
      <section className="panel"><EmptyState icon={<LockKeyhole size={26} />} title="Authentication required" description="Job search and feed refreshes require a Supabase account. We never ask for a portal password, OTP, cookie, or private account token." action={<button className="button button-primary" onClick={openAuth}><LockKeyhole size={15} />Sign in to search jobs <ArrowRight size={15} /></button>} /></section>
    </div>
  );

  const renderJobs = () => (
    <div className="page jobs-page">
      <div className="page-heading"><div><div className="eyebrow">Job explorer</div><h1>Find work that <span>fits you.</span></h1><p>Search official listings and public feeds with filters that put your preferences first.</p></div><div className="heading-actions"><button className="button button-secondary" onClick={() => void fetchJobs()} disabled={loadingJobs}>{loadingJobs ? <Loader2 className="spin" size={16} /> : <TrendingUp size={16} />}Refresh feed</button><button className="button button-primary" onClick={openSaveSearch}><Bell size={16} />Save search</button></div></div>
      <div className="jobs-search-bar"><div className="jobs-search-input"><Search size={19} /><input value={filters.query} onChange={(event) => updateFilter("query", event.target.value)} placeholder="Search by role, company, skill, or keyword…" /></div><button className="button button-primary" onClick={() => navigate("jobs")}>Search <ArrowRight size={16} /></button></div>
      <div className="portal-search-links"><span><Globe2 size={14} />Search this location on:</span>{getPortalSearchLinks(filters.query, filters.location).map((portal) => <a key={portal.name} href={safeExternalUrl(portal.url)} target="_blank" rel="noopener noreferrer">{portal.name}<ArrowUpRight size={12} /></a>)}<small>Opens the portal’s own search; no private login is used.</small></div>
      <div className="jobs-layout">
        <aside className={`filter-sidebar ${filterOpen ? "filter-open" : ""}`}><FilterPanel filters={filters} onChange={updateFilter} onClear={clearFilters} categories={categoryOptions} /></aside>
        {filterOpen && <button className="filter-overlay" onClick={() => setFilterOpen(false)} aria-label="Close filters" />}
        <section className="results-area">
          <div className="results-toolbar"><div><strong>{visibleMatches.length}</strong> opportunities <span>·</span> ranked by your profile</div><div className="results-controls"><button className="button button-secondary filter-mobile-button" onClick={() => setFilterOpen(true)}><SlidersHorizontal size={15} />Filters</button><div className="select-wrap compact-select"><select value={sort} onChange={(event) => setSort(event.target.value as SortMode)}><option value="match">Best match</option><option value="newest">Newest first</option><option value="company">Company A–Z</option></select><ChevronDown size={14} /></div><div className="view-toggle"><button className={jobView === "list" ? "active" : ""} onClick={() => setJobView("list")} aria-label="List view"><List size={16} /></button><button className={jobView === "grid" ? "active" : ""} onClick={() => setJobView("grid")} aria-label="Grid view"><LayoutGrid size={16} /></button></div></div></div>
          <div className="results-caption"><span><i className="status-dot live" />{liveFeeds.length ? `${liveFeeds.length} public feeds connected · review required` : "Public feeds unavailable · use the portal search links"}</span><span>Always open the original listing before applying.</span></div>
          <div className={`results-list ${jobView === "grid" ? "results-grid" : ""}`}>{visibleMatches.map(({ job, match }) => <JobCard key={job.id} job={job} match={match} saved={savedIds.has(job.id)} onSave={(item) => void handleSaveJob(item)} onOpen={setSelectedJob} />)}</div>
          {!visibleMatches.length && <EmptyState icon={<Search size={26} />} title={jobs.length ? "No roles match those filters" : "Public feeds are unavailable"} description={jobs.length ? "Try widening your location, role, or source-status filters." : "The public feeds did not return listings. You can still search any city on Indeed, LinkedIn, or Naukri using the links above."} action={jobs.length ? <button className="button button-primary" onClick={clearFilters}>Clear all filters</button> : <button className="button button-primary" onClick={() => navigate("sources")}>Browse official sources <ArrowRight size={15} /></button>} />}
        </section>
      </div>
    </div>
  );

  const renderApplications = () => (
    <div className="page applications-page">
      <div className="page-heading"><div><div className="eyebrow">Your private pipeline</div><h1>Application <span>tracker.</span></h1><p>Know where every opportunity stands, from saved to offer.</p></div><div className="heading-actions"><button className="button button-secondary" onClick={handleExportCsv}><Download size={16} />Export CSV</button><button className="button button-primary" onClick={() => navigate("jobs")}><BriefcaseBusiness size={16} />Track a job</button></div></div>
      <div className="stats-grid application-stats"><StatCard icon={<BriefcaseBusiness size={20} />} label="Active applications" value={counts.active} note="Across your pipeline" /><StatCard icon={<Users size={20} />} label="Interviews" value={counts.interviews} note="Keep those conversations moving" tone="blue" /><StatCard icon={<BadgeCheck size={20} />} label="Offers" value={counts.offers} note="Celebrate the good news" tone="violet" /><StatCard icon={<TrendingUp size={20} />} label="Response rate" value={`${counts.responseRate}%`} note="Screening, interview & offer" tone="amber" /></div>
      <div className="integration-banner"><div className="integration-banner-icon"><Mail size={20} /></div><div><strong>Gmail matching is opt-in, not automatic.</strong><p>This browser does not have end-user Gmail OAuth configured. You can export your records or connect a read-only integration in production.</p></div><button className="text-button" onClick={() => setIntegration("gmail")}>Setup guide <ArrowRight size={14} /></button></div>
      <section className="panel applications-panel"><SectionHeading title="Your applications" action={<div className="select-wrap compact-select"><select value={appFilter} onChange={(event) => setAppFilter(event.target.value)}><option value="all">All stages</option><option value="saved">Saved</option><option value="applied">Applied</option><option value="screening">Screening</option><option value="interview">Interview</option><option value="offer">Offer</option><option value="rejected">Not selected</option><option value="withdrawn">Withdrawn</option></select><ChevronDown size={14} /></div>} />
        {filteredApplications.length ? <div className="application-table"><div className="application-table-head"><span>Role & company</span><span>Stage</span><span>Last updated</span><span>Notes</span><span /></div>{filteredApplications.map((record) => { const job = jobs.find((item) => item.id === record.jobId) || jobFromRecord(record); return <div className="application-row" key={record.id}><div className="application-role"><CompanyLogo job={job} size="small" /><div><strong>{record.title}</strong><span>{record.company} · {record.location}</span></div></div><div><div className="select-wrap status-select"><select value={record.status} onChange={(event) => void handleStatusChange(record, event.target.value as ApplicationStatus)}><option value="saved">Saved</option><option value="applied">Applied</option><option value="screening">Screening</option><option value="interview">Interview</option><option value="offer">Offer</option><option value="rejected">Not selected</option><option value="withdrawn">Withdrawn</option></select><ChevronDown size={13} /></div></div><span className="application-date">{formatDate(record.updatedAt)}</span><span className="application-notes">{record.notes || "—"}</span><button className="icon-button" onClick={() => openTrack(job)} aria-label="Edit application"><MoreHorizontal size={18} /></button></div>; })}</div> : <EmptyState icon={<BriefcaseBusiness size={27} />} title={applications.length ? "No applications at this stage" : "Your next opportunity starts here"} description={applications.length ? "Choose another stage to see your records." : "Save a job or mark a role as applied and it will appear here with its own timeline."} action={<button className="button button-primary" onClick={() => navigate("jobs")}>Find your next role <ArrowRight size={15} /></button>} />}
      </section>
      <div className="tracker-footer-note"><ShieldCheck size={16} /><span>Your application records are protected by Supabase row-level security when you sign in.</span><button className="text-button" onClick={() => setIntegration("drive")}>Backup to Drive <Download size={14} /></button></div>
    </div>
  );

  const renderWalkIns = () => (
    <div className="page walkin-page">
      <div className="page-heading"><div><div className="eyebrow">{today}</div><h1>Daily walk-ins & <span>hiring radar.</span></h1><p>Check official hiring pages first, then review community leads without lowering your guard.</p></div><div className="heading-actions"><button className="button button-secondary" onClick={() => setSafetyOpen(true)}><ShieldCheck size={16} />Safety checklist</button></div></div>
      <div className="walkin-highlight"><div className="walkin-highlight-icon"><CalendarDays size={25} /></div><div><div className="eyebrow">TODAY’S OFFICIAL CHECKLIST</div><h2>Start with the employer. End with confidence.</h2><p>These are official career portals—not claims that a walk-in is happening today. Confirm the date, venue, and recruiter before you go.</p></div><button className="button button-light" onClick={() => navigate("sources")}>Browse source directory <ArrowRight size={15} /></button></div>
      <div className="walkin-grid">{walkInPortals.map((portal) => <a className="walkin-card" href={safeExternalUrl(portal.url)} target="_blank" rel="noreferrer" key={portal.name}><div className="walkin-card-top"><span className="portal-icon"><Building2 size={19} /></span><span className="portal-tag"><BadgeCheck size={12} />{portal.tag}</span><ArrowUpRight size={17} /></div><h3>{portal.name}</h3><p>{portal.detail}</p><span className="text-button">Check official page <ArrowRight size={14} /></span></a>)}</div>
      <div className="walkin-bottom-grid"><section className="panel community-radar"><SectionHeading eyebrow="Community radar" title="Submit a lead for review" action={<span className="review-pill"><Clock3 size={13} />Needs review</span>} /><p className="panel-description">WhatsApp, Telegram, and other community links can be helpful—but they are not automatically genuine.</p><form className="lead-form" onSubmit={handleSubmitLead}><label>Link<input type="url" required value={leadUrl} onChange={(event) => setLeadUrl(event.target.value)} placeholder="https://…" /></label><div className="lead-form-row"><label>Company<input value={leadCompany} onChange={(event) => setLeadCompany(event.target.value)} placeholder="Company name" /></label><label>Role<input value={leadRole} onChange={(event) => setLeadRole(event.target.value)} placeholder="Role or city" /></label></div><button className="button button-primary" type="submit"><Send size={15} />Save for review</button></form>{leads.length > 0 && <div className="lead-list"><h4>Your review queue</h4>{leads.map((lead) => <div className="lead-row" key={lead.id}><div><strong>{lead.role}</strong><span>{lead.company} · {formatDate(lead.createdAt)}</span></div><span className="review-pill">Needs review</span><a href={safeExternalUrl(lead.url)} target="_blank" rel="noreferrer" aria-label="Open submitted lead"><ExternalLink size={15} /></a></div>)}</div>}</section><aside className="panel safety-checklist"><div className="safety-card-icon"><ShieldCheck size={22} /></div><h3>Before you trust a lead</h3><ul><li><Check size={14} />Confirm the official company domain</li><li><Check size={14} />Verify the role on a second source</li><li><Check size={14} />Never pay to secure an interview</li><li><Check size={14} />Never share OTPs or bank details</li></ul><button className="text-button" onClick={() => setSafetyOpen(true)}>Read the full checklist <ArrowRight size={14} /></button></aside></div>
    </div>
  );

  const renderSources = () => (
    <div className="page sources-page">
      <div className="page-heading"><div><div className="eyebrow">Coverage, without the noise</div><h1>Sources & <span>integrations.</span></h1><p>A transparent directory of job portals, employer career pages, and workspace access options.</p></div><div className="heading-actions"><button className="button button-primary" onClick={() => navigate("connections")}><Bell size={15} />Feeds & saved searches</button><div className="source-count-badge"><Globe2 size={18} /><strong>{sources.length}</strong><span>curated sources</span></div></div></div>
      <div className="integration-grid"><section className="integration-card"><div className="integration-card-icon gmail"><Mail size={22} /></div><div><div className="eyebrow">INBOX INTELLIGENCE</div><h3>Gmail application matching</h3><p>Find job-related confirmations and recruiter messages after explicit, read-only access.</p></div><button className="button button-secondary" onClick={() => setIntegration("gmail")}>Setup guide <ArrowUpRight size={14} /></button></section><section className="integration-card"><div className="integration-card-icon drive"><FolderOpen size={22} /></div><div><div className="eyebrow">PRIVATE BACKUP</div><h3>Google Drive records</h3><p>Download dated application backups for your private jobzz folder. No public sharing.</p></div><button className="button button-secondary" onClick={() => setIntegration("drive")}>Backup options <ArrowUpRight size={14} /></button></section><section className="integration-card"><div className="integration-card-icon drive"><FolderOpen size={22} /></div><div><div className="eyebrow">SHARED TRACKER</div><h3>Google Sheets reader</h3><p>Read a job tracker only after you explicitly share it with a read-only Google OAuth integration.</p></div><button className="button button-secondary" onClick={() => setIntegration("sheets")}>Setup guide <ArrowUpRight size={14} /></button></section></div>
      <div className="source-directory-heading"><SectionHeading eyebrow="Source directory" title="Where your job search looks" /><div className="jobs-search-input source-search"><Search size={17} /><input value={sourceQuery} onChange={(event) => setSourceQuery(event.target.value)} placeholder="Search sources…" /></div></div>
      <div className="source-grid">{filteredSources.map((source) => <a className="source-card" href={safeExternalUrl(source.url)} target="_blank" rel="noreferrer" key={source.name}><div className="source-card-top"><span className="source-domain-icon"><Globe2 size={18} /></span><span className={`source-kind ${source.kind === "Live feed" ? "live" : ""}`}>{source.kind === "Live feed" && <i />}{source.kind}</span><ArrowUpRight size={16} /></div><h3>{source.name}</h3><span className="source-domain">{source.domain}</span><p>{source.description}</p><div className="source-card-footer"><span>{source.region}</span><span>{source.kind === "Live feed" ? "Cached feed" : "Opens source"}</span></div></a>)}</div>
      {!filteredSources.length && <EmptyState icon={<Globe2 size={25} />} title="No sources found" description="Try a different portal name or region." />}
      <div className="source-disclaimer"><ShieldCheck size={18} /><p><strong>Coverage note:</strong> Jobzz does not claim to scrape every private portal or messaging channel. It connects public feeds and official directories, and makes the coverage limits visible.</p></div>
    </div>
  );

  const renderConnections = () => (
    <ConnectionsWorkspace
      user={user}
      savedSearches={savedSearches}
      feedCount={liveFeeds.length}
      onCheckSearch={handleCheckSearch}
      onRemoveSearch={handleRemoveSearch}
      onNewSearch={openSaveSearch}
      onOpenIntegration={(kind) => setIntegration(kind)}
      onOpenAuth={openAuth}
      onExport={handleExportBackup}
    />
  );

  const renderProfile = () => (
    <div className="page profile-page">
      <div className="page-heading"><div><div className="eyebrow">Your private job profile</div><h1>Tell Jobzz <span>what matters.</span></h1><p>Better profile details mean more relevant skill matches and a more useful shortlist.</p></div><div className="profile-heading-card"><ProgressRing value={profileCompleteness(profileDraft)} size={66} /><div><strong>{displayName}</strong><span>{user ? user.email : "Local profile · saved on this device"}</span></div></div></div>
      <form className="profile-layout" onSubmit={handleProfileSave}>
        <div className="profile-form-column"><section className="panel profile-form-section"><SectionHeading eyebrow="The basics" title="Professional profile" /><div className="profile-form-grid"><label>Full name<input value={profileDraft.fullName} onChange={(event) => setProfileDraft({ ...profileDraft, fullName: event.target.value })} placeholder="Your name" /></label><label>Professional headline<input value={profileDraft.headline} onChange={(event) => setProfileDraft({ ...profileDraft, headline: event.target.value })} placeholder="e.g. Full-stack engineer" /></label><label>Location<input value={profileDraft.location} onChange={(event) => setProfileDraft({ ...profileDraft, location: event.target.value })} placeholder="City, country" /></label><label>Experience (years)<input type="number" min="0" max="60" value={profileDraft.experienceYears} onChange={(event) => setProfileDraft({ ...profileDraft, experienceYears: Number(event.target.value) })} /></label></div><label className="full-field">Skills <span className="label-hint">Separate with commas</span><input value={profileDraft.skills.join(", ")} onChange={(event) => setProfileDraft({ ...profileDraft, skills: event.target.value.split(",").map((skill) => skill.trim()).filter(Boolean) })} placeholder="React, Python, SQL, Cloud" /></label></section>
          <section className="panel profile-form-section"><SectionHeading eyebrow="Resume context" title="Resume highlights" action={<FileText size={19} />} /><p className="panel-description">Paste the parts you want to match against job descriptions. Avoid sensitive identity or financial details.</p><textarea className="resume-textarea" rows={8} value={profileDraft.resumeText} onChange={(event) => setProfileDraft({ ...profileDraft, resumeText: event.target.value })} placeholder="Paste your resume highlights, projects, technologies, and experience here…" /><div className="privacy-inline"><LockKeyhole size={14} />Stored privately with your profile. Never included in public job listings.</div></section>
          <section className="panel profile-form-section"><SectionHeading eyebrow="Job preferences" title="What you’re looking for" /><div className="profile-form-grid"><label>Target roles <span className="label-hint">Comma separated</span><input value={profileDraft.preferences.roles.join(", ")} onChange={(event) => setProfileDraft({ ...profileDraft, preferences: { ...profileDraft.preferences, roles: event.target.value.split(",").map((role) => role.trim()).filter(Boolean) } })} placeholder="Software Engineer, AI / ML" /></label><label>Preferred locations <span className="label-hint">Comma separated</span><input value={profileDraft.preferences.locations.join(", ")} onChange={(event) => setProfileDraft({ ...profileDraft, preferences: { ...profileDraft.preferences, locations: event.target.value.split(",").map((location) => location.trim()).filter(Boolean) } })} placeholder="Bengaluru, India, Remote" /></label><label>Minimum salary (annual)<input type="number" min="0" value={profileDraft.preferences.salaryMin} onChange={(event) => setProfileDraft({ ...profileDraft, preferences: { ...profileDraft.preferences, salaryMin: Number(event.target.value) } })} placeholder="0" /></label><label className="checkbox-field"><input type="checkbox" checked={profileDraft.preferences.remoteOnly} onChange={(event) => setProfileDraft({ ...profileDraft, preferences: { ...profileDraft.preferences, remoteOnly: event.target.checked } })} /><span><strong>Remote only</strong><small>Prioritize remote roles in your matches</small></span></label></div><div className="job-type-picker"><span>Employment types</span><div>{["Full-time", "Part-time", "Contract", "Internship"].map((type) => <label key={type} className={profileDraft.preferences.jobTypes.includes(type) ? "selected" : ""}><input type="checkbox" checked={profileDraft.preferences.jobTypes.includes(type)} onChange={(event) => setProfileDraft({ ...profileDraft, preferences: { ...profileDraft.preferences, jobTypes: event.target.checked ? [...profileDraft.preferences.jobTypes, type] : profileDraft.preferences.jobTypes.filter((item) => item !== type) } })} />{type}</label>)}</div></div></section>
          <div className="profile-save-bar"><span>{user ? <><CheckCircle2 size={15} />Cloud sync enabled</> : <><LockKeyhole size={15} />Local workspace · sign in to sync</>}</span><button className="button button-primary" type="submit"><SaveIcon />Save profile</button></div>
        </div>
        <aside className="profile-side-column"><section className="panel privacy-card"><div className="safety-card-icon"><ShieldCheck size={22} /></div><h3>Your data stays yours</h3><p>Profiles, saved jobs, applications, and public saved searches use owner-only row-level security in Supabase when signed in.</p><div className="privacy-status"><span className="status-dot live" /><div><strong>Supabase {isSupabaseConfigured ? "configured" : "not configured"}</strong><span>{user ? `Owner ID ${user.id.slice(0, 8)}…` : "Local workspace"}</span></div></div><button type="button" className="button button-secondary button-full" onClick={user ? () => void handleSignOut() : openAuth}>{user ? <LogOut size={15} /> : <UserRound size={15} />}{user ? "Sign out" : "Sign in to sync"}</button></section><section className="panel backup-card"><div className="backup-icon"><Download size={21} /></div><h3>Backup & portability</h3><p>Download a dated JSON snapshot of your profile, shortlist, and applications.</p><button type="button" className="button button-secondary button-full" onClick={handleExportBackup}><Download size={15} />Download JSON backup</button><button type="button" className="text-button" onClick={() => setIntegration("drive")}>Google Drive options <ArrowRight size={14} /></button></section><section className="panel profile-tip"><Sparkles size={20} /><div><strong>A small tip</strong><p>Add 3–6 skills you can discuss in an interview. Specific beats long.</p></div></section></aside>
      </form>
    </div>
  );

  return (
    <div className="jobzz-app">
      <aside className={`sidebar ${mobileNav ? "sidebar-open" : ""}`}>
        <div className="sidebar-logo"><div className="logo-mark"><span>J</span><i /></div><div><strong>jobzz</strong><span>find your next</span></div><button className="sidebar-close" onClick={() => setMobileNav(false)}><X size={19} /></button></div>
        <div className="sidebar-workspace"><span>WORKSPACE</span><strong>My job search</strong><ChevronDown size={14} /></div>
        <nav className="sidebar-nav">{navItems.map((item) => <button key={item.id} className={page === item.id ? "active" : ""} onClick={() => navigate(item.id)}>{item.icon}<span>{item.label}</span>{item.id === "applications" && applications.length > 0 && <b>{applications.length}</b>}{page === item.id && <i />}</button>)}</nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-privacy"><ShieldCheck size={18} /><div><strong>Private by design</strong><span>{isSupabaseConfigured ? "RLS-protected workspace" : "Local workspace · cloud setup required"}</span></div></div>
        <div className="sidebar-user"><div className="avatar">{displayName.slice(0, 2).toUpperCase()}</div><div><strong>{displayName}</strong><span>{user ? user.email : "Local workspace"}</span></div><button onClick={user ? () => void handleSignOut() : openAuth} aria-label={user ? "Sign out" : "Sign in"}>{user ? <LogOut size={16} /> : <Settings2 size={16} />}</button></div>
      </aside>
      {mobileNav && <button className="nav-overlay" onClick={() => setMobileNav(false)} aria-label="Close navigation" />}
      <div className="main-area">
        <header className="topbar"><div className="topbar-left"><button className="mobile-menu" onClick={() => setMobileNav(true)} aria-label="Open navigation"><Menu size={20} /></button><div className="breadcrumb"><span>Workspace</span><ChevronRight size={13} /><strong>{pageLabel}</strong></div></div><div className="topbar-search"><Search size={16} /><input value={filters.query} onChange={(event) => { updateFilter("query", event.target.value); if (page !== "jobs") navigate("jobs"); }} placeholder="Search your job search…" aria-label="Global job search" /><kbd>⌘ K</kbd></div><div className="topbar-actions"><span className="feed-health"><i className={liveFeeds.length ? "live" : ""} />{liveFeeds.length ? "Feeds live · review required" : "Feed review"}</span><button className="icon-button notification-button" onClick={() => navigate("connections")} aria-label="Saved searches"><Bell size={18} /><i /></button><button className="topbar-avatar" onClick={() => navigate("profile")} aria-label="Open profile">{displayName.slice(0, 2).toUpperCase()}</button></div></header>
        <main className="content-area">{page === "overview" && renderOverview()}{page === "jobs" && (!authReady ? renderSessionLoading() : user ? renderJobs() : renderAuthRequired())}{page === "applications" && renderApplications()}{page === "walkin" && renderWalkIns()}{page === "sources" && renderSources()}{page === "connections" && renderConnections()}{page === "profile" && renderProfile()}</main>
        <footer className="app-footer"><span><span className="logo-mark footer-logo">J</span> jobzz</span><span>Find work with confidence. Verify before you apply.</span><button onClick={() => setSafetyOpen(true)}>Trust & safety</button></footer>
      </div>

      {selectedJob && <JobDetailModal job={selectedJob} match={calculateMatch(selectedJob, profile)} saved={savedIds.has(selectedJob.id)} onSave={(job) => void handleSaveJob(job)} onTrack={openTrack} onClose={() => setSelectedJob(null)} />}
      {trackJob && <TrackModal job={trackJob} existing={applications.find((item) => item.jobId === trackJob.id)} onSave={handlePersistApplication} onClose={() => setTrackJob(null)} />}
      {authOpen && <AuthModal onClose={() => setAuthOpen(false)} onSubmit={handleAuth} onOAuth={handleOAuth} onMagicLink={handleMagicLink} busy={authBusy} error={authError} message={authMessage} />}
      {saveSearchOpen && <SaveSearchModal initialRole={filters.category} initialLocation={filters.location} onSave={handleSaveSearch} onClose={() => setSaveSearchOpen(false)} />}
      {integration && <IntegrationModal kind={integration} onClose={() => setIntegration(null)} onExport={handleExportBackup} />}
      {safetyOpen && <SafetyModal onClose={() => setSafetyOpen(false)} />}
      {toast && <Toast message={toast} onClose={closeToast} />}
    </div>
  );
}

function SaveIcon() {
  return <Check size={15} />;
}
