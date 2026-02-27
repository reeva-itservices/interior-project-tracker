-- Migration 005: Tasks (Kanban)

create type public.task_status as enum ('backlog', 'todo', 'in_progress', 'review', 'done');
create type public.task_priority as enum ('low', 'medium', 'high');

create table if not exists public.tasks (
  id uuid default gen_random_uuid() primary key,
  project_id uuid references public.projects(id) on delete cascade not null,
  room_id uuid references public.rooms(id) on delete set null,
  category_id uuid references public.work_categories(id) on delete set null,
  assigned_agency_id uuid references public.agencies(id) on delete set null,
  title text not null,
  description text,
  status public.task_status default 'backlog' not null,
  priority public.task_priority default 'medium' not null,
  due_date date,
  sort_order integer default 0 not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

-- Composite index for fast Kanban column queries
create index idx_tasks_kanban on public.tasks(project_id, status, sort_order);
create index idx_tasks_room on public.tasks(room_id);

alter table public.tasks enable row level security;

create policy "Owner access to tasks"
  on public.tasks for all
  using (exists (select 1 from public.projects p where p.id = tasks.project_id and p.owner_id = auth.uid()))
  with check (exists (select 1 from public.projects p where p.id = tasks.project_id and p.owner_id = auth.uid()));

create policy "Shared users can view tasks"
  on public.tasks for select
  using (exists (select 1 from public.project_shares ps where ps.project_id = tasks.project_id and ps.shared_with_user_id = auth.uid()));

-- Editors can also modify tasks
create policy "Editors can modify tasks"
  on public.tasks for update
  using (
    exists (
      select 1 from public.project_shares ps
      where ps.project_id = tasks.project_id
      and ps.shared_with_user_id = auth.uid()
      and ps.role = 'editor'
    )
  )
  with check (
    exists (
      select 1 from public.project_shares ps
      where ps.project_id = tasks.project_id
      and ps.shared_with_user_id = auth.uid()
      and ps.role = 'editor'
    )
  );

create trigger tasks_updated_at before update on public.tasks
  for each row execute function public.update_updated_at_column();
