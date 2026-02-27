-- Migration 002: Projects

create type public.project_status as enum ('planning', 'in_progress', 'completed', 'on_hold');

create table if not exists public.projects (
  id uuid default gen_random_uuid() primary key,
  owner_id uuid references public.profiles(id) on delete cascade not null,
  name text not null,
  description text,
  address text,
  status public.project_status default 'planning' not null,
  cover_image_path text,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

-- Indexes
create index idx_projects_owner on public.projects(owner_id);

-- Enable RLS
alter table public.projects enable row level security;

-- Owner has full access
create policy "Owner full access to projects"
  on public.projects for all
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

-- Shared users can view projects (will be refined in migration 007)
create policy "Shared users can view projects"
  on public.projects for select
  using (
    exists (
      select 1 from public.project_shares ps
      where ps.project_id = projects.id
      and ps.shared_with_user_id = auth.uid()
    )
  );

-- Updated-at trigger
create trigger projects_updated_at
  before update on public.projects
  for each row execute function public.update_updated_at_column();
