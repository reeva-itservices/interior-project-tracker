-- Migration 007: Collaboration — Sharing, Public Links, Activity Log, Notifications

-- ─── Project Shares ──────────────────────────────────────────────
create type public.share_role as enum ('viewer', 'editor');

create table if not exists public.project_shares (
  id uuid default gen_random_uuid() primary key,
  project_id uuid references public.projects(id) on delete cascade not null,
  shared_with_email text not null,
  shared_with_user_id uuid references public.profiles(id) on delete cascade,
  role public.share_role default 'viewer' not null,
  created_at timestamptz default now() not null,
  unique(project_id, shared_with_email)
);

create index idx_project_shares_project on public.project_shares(project_id);
create index idx_project_shares_user on public.project_shares(shared_with_user_id);

alter table public.project_shares enable row level security;

-- Owner can manage shares
create policy "Owner manages project shares"
  on public.project_shares for all
  using (exists (select 1 from public.projects p where p.id = project_shares.project_id and p.owner_id = auth.uid()))
  with check (exists (select 1 from public.projects p where p.id = project_shares.project_id and p.owner_id = auth.uid()));

-- Shared users can see their own shares
create policy "Users can see their own shares"
  on public.project_shares for select
  using (shared_with_user_id = auth.uid());

-- ─── Room Shares ─────────────────────────────────────────────────
create table if not exists public.room_shares (
  id uuid default gen_random_uuid() primary key,
  room_id uuid references public.rooms(id) on delete cascade not null,
  shared_with_email text not null,
  shared_with_user_id uuid references public.profiles(id) on delete cascade,
  role public.share_role default 'viewer' not null,
  created_at timestamptz default now() not null,
  unique(room_id, shared_with_email)
);

create index idx_room_shares_room on public.room_shares(room_id);
create index idx_room_shares_user on public.room_shares(shared_with_user_id);

alter table public.room_shares enable row level security;

-- Owner can manage room shares (via project ownership)
create policy "Owner manages room shares"
  on public.room_shares for all
  using (
    exists (
      select 1 from public.rooms r
      join public.projects p on p.id = r.project_id
      where r.id = room_shares.room_id
      and p.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.rooms r
      join public.projects p on p.id = r.project_id
      where r.id = room_shares.room_id
      and p.owner_id = auth.uid()
    )
  );

create policy "Users can see their own room shares"
  on public.room_shares for select
  using (shared_with_user_id = auth.uid());

-- ─── Public Links ────────────────────────────────────────────────
create table if not exists public.public_links (
  id uuid default gen_random_uuid() primary key,
  token text unique not null default encode(gen_random_bytes(32), 'hex'),
  project_id uuid references public.projects(id) on delete cascade not null,
  room_id uuid references public.rooms(id) on delete set null,
  expires_at timestamptz,
  is_active boolean default true not null,
  created_at timestamptz default now() not null
);

create index idx_public_links_token on public.public_links(token);
create index idx_public_links_project on public.public_links(project_id);

alter table public.public_links enable row level security;

create policy "Owner manages public links"
  on public.public_links for all
  using (exists (select 1 from public.projects p where p.id = public_links.project_id and p.owner_id = auth.uid()))
  with check (exists (select 1 from public.projects p where p.id = public_links.project_id and p.owner_id = auth.uid()));

-- ─── Activity Log ────────────────────────────────────────────────
create table if not exists public.activity_log (
  id uuid default gen_random_uuid() primary key,
  project_id uuid references public.projects(id) on delete cascade not null,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb default '{}' not null,
  created_at timestamptz default now() not null
);

create index idx_activity_project on public.activity_log(project_id, created_at desc);

alter table public.activity_log enable row level security;

create policy "Owner can view activity log"
  on public.activity_log for select
  using (exists (select 1 from public.projects p where p.id = activity_log.project_id and p.owner_id = auth.uid()));

create policy "Authenticated users can insert activity"
  on public.activity_log for insert
  with check (auth.role() = 'authenticated');

-- ─── Notifications ───────────────────────────────────────────────
create table if not exists public.notifications (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  project_id uuid references public.projects(id) on delete cascade,
  type text not null,
  title text not null,
  body text,
  is_read boolean default false not null,
  link text,
  created_at timestamptz default now() not null
);

create index idx_notifications_user on public.notifications(user_id, is_read, created_at desc);

alter table public.notifications enable row level security;

create policy "Users manage own notifications"
  on public.notifications for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Allow system inserts (for cron/edge functions)
create policy "Service role can insert notifications"
  on public.notifications for insert
  with check (true);
