"use client";

import { useState } from "react";
import type { User } from "@supabase/supabase-js";
import {
  ArrowUpRight,
  Bell,
  BriefcaseBusiness,
  CheckCircle2,
  Download,
  ExternalLink,
  FolderOpen,
  Globe2,
  Info,
  Link,
  LockKeyhole,
  Mail,
  MessageSquare,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import {
  connectionSources,
  type ConnectionRecord,
  type ConnectionSource,
  type SavedSearchRecord,
} from "@/lib/integrations";
import { formatDate } from "@/lib/jobs";
import { EmptyState, Modal, SectionHeading, StatCard } from "./JobzzUI";

type IntegrationKind = "gmail" | "drive" | "sheets";

type Props = {
  user: User | null;
  connections: ConnectionRecord[];
  savedSearches: SavedSearchRecord[];
  feedCount: number;
  onAddDemoConnection: (source: ConnectionSource) => Promise<void>;
  onRemoveConnection: (record: ConnectionRecord) => Promise<void>;
  onCheckSearch: (record: SavedSearchRecord) => Promise<void>;
  onRemoveSearch: (record: SavedSearchRecord) => Promise<void>;
  onNewSearch: () => void;
  onOpenIntegration: (kind: IntegrationKind) => void;
  onOpenAuth: () => void;
  onExport: () => void;
};

function SourceIcon({ source }: { source: ConnectionSource }) {
  if (source.category === "Google workspace") return source.id === "gmail" ? <Mail size={19} /> : <FolderOpen size={19} />;
  if (source.category === "Messaging channel") return <MessageSquare size={19} />;
  if (source.category === "ATS / career portal") return <Globe2 size={19} />;
  return <BriefcaseBusiness size={19} />;
}

function accessClass(access: ConnectionSource["access"]) {
  if (access.startsWith("Public")) return "public";
  if (access === "OAuth required") return "oauth";
  return "restricted";
}

export function ConnectionsWorkspace({
  user,
  connections,
  savedSearches,
  feedCount,
  onAddDemoConnection,
  onRemoveConnection,
  onCheckSearch,
  onRemoveSearch,
  onNewSearch,
  onOpenIntegration,
  onOpenAuth,
  onExport,
}: Props) {
  const [selected, setSelected] = useState<ConnectionSource | null>(null);
  const [working, setWorking] = useState<string | null>(null);

  const run = async (key: string, action: () => Promise<void>) => {
    setWorking(key);
    try { await action(); } finally { setWorking(null); }
  };

  const openIntegration = (source: ConnectionSource) => {
    if (!source.googleIntegration) return;
    setSelected(null);
    onOpenIntegration(source.googleIntegration);
  };

  return (
    <div className="page connections-page">
      <div className="page-heading">
        <div><div className="eyebrow">Authorized access, visible limits</div><h1>Connections & <span>monitoring.</span></h1><p>Refresh public feeds on demand and keep private portal, channel, and workspace preferences in one user-scoped place.</p></div>
        <div className="heading-actions"><button className="button button-secondary" onClick={onExport}><Download size={16} />Export workspace</button><button className="button button-primary" onClick={onNewSearch}><Plus size={16} />New monitor</button></div>
      </div>

      <section className="workspace-identity">
        <div className="workspace-identity-icon"><UserRound size={22} /></div>
        <div><div className="eyebrow">PRIVATE WORKSPACE OWNER</div><h2>{user ? "Supabase cloud workspace" : "Local demo workspace"}</h2><p>{user ? "Your records are scoped by your Supabase auth.users.id and protected by owner-only RLS policies." : "Demo records stay in this browser. Sign in to sync them to your own Supabase user ID."}</p>{user ? <code className="workspace-id">{user.id}</code> : <button className="text-button" onClick={onOpenAuth}>Sign in to sync <ArrowUpRight size={14} /></button>}</div>
        <span className={`workspace-status ${user ? "cloud" : ""}`}><ShieldCheck size={14} />{user ? "User scoped" : "Demo only"}</span>
      </section>

      <div className="stats-grid connection-stats">
        <StatCard icon={<Globe2 size={20} />} label="Public feeds" value={feedCount} note="Manual refresh · source attributed" />
        <StatCard icon={<Bell size={20} />} label="Saved monitors" value={savedSearches.length} note="Public and authorized-portal preferences" tone="blue" />
        <StatCard icon={<Link size={20} />} label="Private records" value={connections.length} note="Demo records never access accounts" tone="violet" />
        <StatCard icon={<LockKeyhole size={20} />} label="Credentials stored" value="0" note="No passwords or OAuth tokens here" tone="amber" />
      </div>

      <section className="panel monitor-panel">
        <SectionHeading eyebrow="Your monitoring queue" title="Saved searches" action={<button className="text-button" onClick={onNewSearch}><Plus size={14} />Add search</button>} />
        <p className="panel-description">Public checks refresh the live feed. Private checks are demo-only until an official, user-authorized connector is configured.</p>
        {savedSearches.length ? <div className="monitor-list">{savedSearches.map((search) => <div className="monitor-row" key={search.id}>
          <div className="monitor-icon">{search.source === "public" ? <Globe2 size={18} /> : <LockKeyhole size={18} />}</div>
          <div className="monitor-copy"><strong>{search.role || "All roles"}</strong><span>{search.location || "All locations"} · {search.frequency}</span><small>{search.source === "public" ? "Public feeds" : "Authorized portal"} · {search.lastCheckedAt ? `Checked ${formatDate(search.lastCheckedAt)}` : "Not checked yet"}</small></div>
          <span className={`monitor-source ${search.source}`}>{search.source === "public" ? "Public" : "Setup required"}</span>
          <div className="monitor-actions"><button className="button button-secondary button-small" disabled={working === search.id || (search.source === "private" && search.status !== "demo")} onClick={() => void run(search.id, () => onCheckSearch(search))}>{working === search.id ? <RefreshCw className="spin" size={14} /> : <RefreshCw size={14} />}{search.source === "private" && search.status !== "demo" ? "Setup needed" : "Check now"}</button><button className="icon-button" aria-label="Remove saved search" disabled={working === search.id} onClick={() => void run(search.id, () => onRemoveSearch(search))}><Trash2 size={16} /></button></div>
        </div>)}</div> : <EmptyState icon={<Bell size={25} />} title="No monitors yet" description="Save a role and any Indian city, state, country, or Remote location. Public checks work now; private connections remain setup-only." action={<button className="button button-primary" onClick={onNewSearch}><Plus size={15} />Create your first monitor</button>} />}
      </section>

      {connections.length > 0 && <section className="panel private-records-panel"><SectionHeading eyebrow="Per-user content" title="Your connection records" action={<span className="review-pill">Demo / setup state</span>} /><p className="panel-description">These records describe what is connected or simulated. They do not contain account data or credentials.</p><div className="private-record-list">{connections.map((record) => <div className="private-record-row" key={record.id}><div><strong>{record.label}</strong><span>{record.permissions.join(" · ") || "No permissions requested"}</span><p>{record.note}</p></div><span className={`connection-state ${record.status}`}>{record.status === "demo" ? "Demo record" : record.status === "connected" ? "Connected" : "Setup required"}</span><button className="icon-button" aria-label={`Remove ${record.label} record`} onClick={() => void run(record.id, () => onRemoveConnection(record))}><Trash2 size={16} /></button></div>)}</div></section>}

      <div className="connection-section-heading"><SectionHeading eyebrow="Capability directory" title="Portals, protocols & channels" /><span className="connection-section-note"><Info size={14} />A user ID is not an authorization token.</span></div>
      <div className="connection-grid">{connectionSources.map((source) => {
        const existing = connections.find((record) => record.provider === source.id);
        return <article className="connection-card" key={source.id}>
          <div className="connection-card-top"><span className="connection-source-icon"><SourceIcon source={source} /></span><span className={`access-badge ${accessClass(source.access)}`}>{source.access}</span></div>
          <div className="connection-card-title"><h3>{source.name}</h3><span>{source.category}</span></div>
          <p>{source.description}</p>
          <div className="connection-method"><LockKeyhole size={13} /><span><strong>Login / access:</strong> {source.login}</span></div>
          <div className="connection-card-footer"><button className="text-button" onClick={() => setSelected(source)}>Connection method <ArrowUpRight size={13} /></button>{source.demoRecord && <button className="button button-secondary button-small" disabled={working === source.id} onClick={() => void run(source.id, () => onAddDemoConnection(source))}>{existing ? <CheckCircle2 size={13} /> : <Plus size={13} />}{existing ? "Update demo" : "Add demo record"}</button>}</div>
        </article>;
      })}</div>

      <section className="monitoring-limits"><div className="safety-card-icon"><ShieldCheck size={22} /></div><div><h3>What this demo can—and cannot—monitor</h3><p><strong>Available now:</strong> public Remotive/Arbeitnow refresh, direct source links, saved preferences, local demo records, and Supabase-owned workspace rows. <strong>Setup required:</strong> scheduled background checks, email alerts, and automatic private account synchronization. A portal login or a Supabase user ID alone never grants monitoring permission.</p></div></section>

      {selected && <Modal onClose={() => setSelected(null)} title={selected.name} eyebrow={selected.category}>
        <div className="integration-hero"><SourceIcon source={selected} /><div><h3>{selected.access}</h3><p>{selected.description}</p></div></div>
        <div className="connection-detail-list"><div><span>Login / access</span><strong>{selected.login}</strong></div><div><span>Connection method</span><p>{selected.method}</p></div><div><span>Permissions to request</span><p>{selected.permissions.join(" · ")}</p></div></div>
        <div className="form-message error"><LockKeyhole size={16} />Do not paste a password, OTP, cookie, or OAuth token into Jobzz or chat. Only an official OAuth/API flow can authorize private access.</div>
        <div className="modal-actions">{selected.googleIntegration && <button className="button button-primary" onClick={() => openIntegration(selected)}>Open OAuth setup <ArrowUpRight size={14} /></button>}<a className="button button-secondary" href={selected.url} target="_blank" rel="noopener noreferrer">Open official page <ExternalLink size={14} /></a>{selected.demoRecord && <button className="button button-secondary" disabled={working === selected.id} onClick={() => { void run(selected.id, async () => { await onAddDemoConnection(selected); setSelected(null); }); }}><Plus size={14} />Add demo record</button>}<button className="icon-button" onClick={() => setSelected(null)} aria-label="Close connection details"><X size={17} /></button></div>
      </Modal>}
    </div>
  );
}
