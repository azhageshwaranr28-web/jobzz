-- Jobzz private workspace schema. Run in a fresh Supabase project.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  headline text not null default '',
  location text not null default '',
  experience_years integer not null default 0 check (experience_years >= 0 and experience_years <= 60),
  skills text[] not null default '{}',
  resume_text text not null default '',
  preferences jsonb not null default '{"roles":[],"locations":[],"jobTypes":[],"salaryMin":0,"remoteOnly":false}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  job_id text not null,
  title text not null,
  company text not null,
  location text not null default '',
  status text not null default 'saved' check (status in ('saved','applied','screening','interview','offer','rejected','withdrawn')),
  applied_at timestamptz,
  notes text not null default '',
  source_url text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, job_id)
);

create table if not exists public.saved_jobs (
  user_id uuid not null references auth.users(id) on delete cascade,
  job_id text not null,
  job jsonb not null,
  created_at timestamptz not null default now(),
  primary key (user_id, job_id)
);

create table if not exists public.integration_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null,
  payload jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create index if not exists applications_user_updated_idx on public.applications (user_id, updated_at desc);
create index if not exists integration_events_user_created_idx on public.integration_events (user_id, created_at desc);

alter table public.profiles enable row level security;
alter table public.applications enable row level security;
alter table public.saved_jobs enable row level security;
alter table public.integration_events enable row level security;

revoke all on public.profiles, public.applications, public.saved_jobs, public.integration_events from anon;
grant select, insert, update, delete on public.profiles, public.applications, public.saved_jobs, public.integration_events to authenticated;

drop policy if exists profiles_own_row on public.profiles;
create policy profiles_own_row on public.profiles for all to authenticated
  using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists applications_own_rows on public.applications;
create policy applications_own_rows on public.applications for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists saved_jobs_own_rows on public.saved_jobs;
create policy saved_jobs_own_rows on public.saved_jobs for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists integration_events_own_rows on public.integration_events;
create policy integration_events_own_rows on public.integration_events for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
