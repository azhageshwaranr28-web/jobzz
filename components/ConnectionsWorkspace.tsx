"use client";

import { useState } from "react";
import type { User } from "@supabase/supabase-js";
import {
  ArrowUpRight,
  Bell,
  BriefcaseBusiness,
  Download,
  ExternalLink,
  FolderOpen,
  Globe2,
  Info,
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
  type ConnectionSource,
  type SavedSearchRecord,
} from "@/lib/integrations";
import { formatDate } from "@/lib/jobs";
import { EmptyState, Modal, SectionHeading, StatCard } from "./JobzzUI";

type IntegrationKind = "gmail" | "drive" | "sheets";

type Props = {
  user: User | null;
  savedSearches: SavedSearchRecord[];
  feedCount: number;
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
  savedSearches,
  feedCount,
  onCheckSearch,
  onRemoveSearch,
  onNewSearch,
  onOpenIntegration,
  onOpenAuth,
  onExport,
}: Props) {
  const [selected, setSelected] = useState<ConnectionSource | null>(null);
  const [working, setWorking] = useState<string | null>(null);
  const publicSearches = savedSearches.filter((search) => search.source === "public");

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
        <div>
          <div className="eyebrow">Public feeds, visible limits</div>
          <h1>Feeds & <span>searches.</span></h1>
          <p>Refresh the existing public job feeds, open official portals, and keep your public search preferences in one workspace.</p>
        </div>
        <div className="heading-actions">
          <button className="button button-secondary" onClick={onExport}><Download size={16} />Export workspace</button>
          <button className="button button-primary" onClick={onNewSearch}><Plus size={16} />New public search</button>
        </div>
      </div>

      <section className="workspace-identity">
        <div className="workspace-identity-icon"><UserRound size={22} /></div>
        <div>
          <div className="eyebrow">WORKSPACE OWNER</div>
          <h2>{user ? "Supabase cloud workspace" : "Local workspace"}</h2>
          <p>{user ? "Your records are scoped by your Supabase auth.users.id and protected by owner-only RLS policies." : "Your browser-only preferences stay on this device. Sign in to sync them to your Supabase workspace."}</p>
          {user ? <code className="workspace-id">{user.id}</code> : <button className="text-button" onClick={onOpenAuth}>Sign in to sync <ArrowUpRight size={14} /></button>}
        </div>
        <span className={`workspace-status ${user ? "cloud" : ""}`}><ShieldCheck size={14} />{user ? "User scoped" : "Local only"}</span>
      </section>

      <div className="stats-grid connection-stats">
        <StatCard icon={<Globe2 size={20} />} label="Public feeds" value={feedCount} note="Manual refresh · source attributed" />
        <StatCard icon={<Bell size={20} />} label="Saved searches" value={publicSearches.length} note="Public feed preferences" tone="blue" />
        <StatCard icon={<LockKeyhole size={20} />} label="Credentials stored" value="0" note="No passwords or OAuth tokens here" tone="amber" />
      </div>

      <section className="panel monitor-panel">
        <SectionHeading eyebrow="Public job search" title="Saved job searches" action={<button className="text-button" onClick={onNewSearch}><Plus size={14} />Add search</button>} />
        <p className="panel-description">Check now refreshes the existing Remotive and Arbeitnow feeds on demand. No scheduled or private-account monitoring is included.</p>
        {publicSearches.length ? <div className="monitor-list">{publicSearches.map((search) => <div className="monitor-row" key={search.id}>
          <div className="monitor-icon"><Globe2 size={18} /></div>
          <div className="monitor-copy">
            <strong>{search.role || "All roles"}</strong>
            <span>{search.location || "All locations"} · Manual refresh</span>
            <small>Public feeds · {search.lastCheckedAt ? `Checked ${formatDate(search.lastCheckedAt)}` : "Not checked yet"}</small>
          </div>
          <span className="monitor-source public">Public</span>
          <div className="monitor-actions">
            <button className="button button-secondary button-small" disabled={working === search.id} onClick={() => void run(search.id, () => onCheckSearch(search))}>
              {working === search.id ? <RefreshCw className="spin" size={14} /> : <RefreshCw size={14} />}Check now
            </button>
            <button className="icon-button" aria-label="Remove saved search" disabled={working === search.id} onClick={() => void run(search.id, () => onRemoveSearch(search))}><Trash2 size={16} /></button>
          </div>
        </div>)}</div> : <EmptyState icon={<Bell size={25} />} title="No saved public searches yet" description="Save a role and any Indian city, state, country, or Remote location. Sign in to save or refresh public feeds." action={<button className="button button-primary" onClick={onNewSearch}><Plus size={15} />Save a public search</button>} />}
      </section>

      <div className="connection-section-heading">
        <SectionHeading eyebrow="Official access directory" title="Portals, protocols & channels" />
        <span className="connection-section-note"><Info size={14} />Official access only · a user ID is not an authorization token</span>
      </div>
      <div className="connection-grid">{connectionSources.map((source) => <article className="connection-card" key={source.id}>
        <div className="connection-card-top"><span className="connection-source-icon"><SourceIcon source={source} /></span><span className={`access-badge ${accessClass(source.access)}`}>{source.access}</span></div>
        <div className="connection-card-title"><h3>{source.name}</h3><span>{source.category}</span></div>
        <p>{source.description}</p>
        <div className="connection-method"><LockKeyhole size={13} /><span><strong>Login / access:</strong> {source.login}</span></div>
        <div className="connection-card-footer"><button className="text-button" onClick={() => setSelected(source)}>Access method <ArrowUpRight size={13} /></button></div>
      </article>)}</div>

      <section className="monitoring-limits"><div className="safety-card-icon"><ShieldCheck size={22} /></div><div><h3>Public feeds and official links</h3><p><strong>Available now:</strong> manual Remotive/Arbeitnow refreshes, direct source and application links, saved public preferences, and your local or Supabase-owned workspace. Public feeds do not monitor private accounts or send alerts. Use the official portal link for account-specific searches; no portal password or user ID grants access.</p></div></section>

      {selected && <Modal onClose={() => setSelected(null)} title={selected.name} eyebrow={selected.category}>
        <div className="integration-hero"><SourceIcon source={selected} /><div><h3>{selected.access}</h3><p>{selected.description}</p></div></div>
        <div className="connection-detail-list"><div><span>Login / access</span><strong>{selected.login}</strong></div><div><span>Access method</span><p>{selected.method}</p></div><div><span>Permissions to request</span><p>{selected.permissions.join(" · ")}</p></div></div>
        <div className="form-message error"><LockKeyhole size={16} />Do not paste a password, OTP, cookie, or OAuth token into Jobzz or chat. Only an official OAuth/API flow can authorize private access.</div>
        <div className="modal-actions">
          {selected.googleIntegration && <button className="button button-primary" onClick={() => openIntegration(selected)}>Open OAuth setup <ArrowUpRight size={14} /></button>}
          <a className="button button-secondary" href={selected.url} target="_blank" rel="noopener noreferrer">Open official page <ExternalLink size={14} /></a>
          <button className="icon-button" onClick={() => setSelected(null)} aria-label="Close connection details"><X size={17} /></button>
        </div>
      </Modal>}
    </div>
  );
}
