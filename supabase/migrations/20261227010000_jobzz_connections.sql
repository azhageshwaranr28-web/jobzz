-- Per-user private connection records and saved-search preferences.
-- No OAuth tokens or portal passwords belong in these tables.
create table if not exists public.connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null,
  label text not null,
  status text not null default 'demo' check (status in ('demo','connected','setup_required')),
  mode text not null default 'demo' check (mode in ('demo','oauth','manual','api')),
  permissions text[] not null default '{}',
  note text not null default '',
  connected_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, provider)
);

create table if not exists public.saved_searches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default '',
  location text not null default '',
  frequency text not null default 'Only when I visit',
  source text not null default 'public' check (source in ('public','private')),
  status text not null default 'active' check (status in ('active','demo')),
  last_checked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists connections_user_updated_idx on public.connections (user_id, updated_at desc);
create index if not exists saved_searches_user_created_idx on public.saved_searches (user_id, created_at desc);

alter table public.connections enable row level security;
alter table public.saved_searches enable row level security;

revoke all on public.connections, public.saved_searches from anon;
grant select, insert, update, delete on public.connections, public.saved_searches to authenticated;

drop policy if exists connections_own_rows on public.connections;
create policy connections_own_rows on public.connections for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists saved_searches_own_rows on public.saved_searches;
create policy saved_searches_own_rows on public.saved_searches for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
