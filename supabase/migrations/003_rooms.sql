-- Migration 003: Rooms

create type public.room_type as enum (
  'bedroom', 'kitchen', 'bathroom', 'living',
  'dining', 'balcony', 'utility', 'study', 'foyer', 'other'
);

create table if not exists public.rooms (
  id uuid default gen_random_uuid() primary key,
  project_id uuid references public.projects(id) on delete cascade not null,
  name text not null,
  type public.room_type default 'other' not null,
  area_sqft numeric(10, 2),
  sort_order integer default 0 not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

-- Indexes
create index idx_rooms_project on public.rooms(project_id);
create index idx_rooms_sort on public.rooms(project_id, sort_order);

-- Enable RLS
alter table public.rooms enable row level security;

-- Owner access (via project ownership)
create policy "Owner access to rooms via project"
  on public.rooms for all
  using (
    exists (
      select 1 from public.projects p
      where p.id = rooms.project_id
      and p.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.projects p
      where p.id = rooms.project_id
      and p.owner_id = auth.uid()
    )
  );

-- Project-shared users can view rooms
create policy "Project-shared users can view rooms"
  on public.rooms for select
  using (
    exists (
      select 1 from public.project_shares ps
      where ps.project_id = rooms.project_id
      and ps.shared_with_user_id = auth.uid()
    )
  );

-- Room-shared users can view specific rooms
create policy "Room-shared users can view rooms"
  on public.rooms for select
  using (
    exists (
      select 1 from public.room_shares rs
      where rs.room_id = rooms.id
      and rs.shared_with_user_id = auth.uid()
    )
  );

-- Updated-at trigger
create trigger rooms_updated_at
  before update on public.rooms
  for each row execute function public.update_updated_at_column();
