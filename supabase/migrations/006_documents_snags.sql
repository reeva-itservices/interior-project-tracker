-- Migration 006: Documents & Snag Items

-- ─── Documents ───────────────────────────────────────────────────
create type public.doc_type as enum ('floor_plan', '3d_render', 'quotation', 'invoice', 'receipt', 'other');

create table if not exists public.documents (
  id uuid default gen_random_uuid() primary key,
  project_id uuid references public.projects(id) on delete cascade not null,
  room_id uuid references public.rooms(id) on delete set null,
  category_id uuid references public.work_categories(id) on delete set null,
  doc_type public.doc_type default 'other' not null,
  name text not null,
  file_path text not null,
  file_size bigint default 0 not null,
  mime_type text not null,
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz default now() not null
);

create index idx_documents_project on public.documents(project_id);
create index idx_documents_room on public.documents(room_id);
create index idx_documents_type on public.documents(project_id, doc_type);

alter table public.documents enable row level security;

create policy "Owner access to documents"
  on public.documents for all
  using (exists (select 1 from public.projects p where p.id = documents.project_id and p.owner_id = auth.uid()))
  with check (exists (select 1 from public.projects p where p.id = documents.project_id and p.owner_id = auth.uid()));

create policy "Shared users can view documents"
  on public.documents for select
  using (exists (select 1 from public.project_shares ps where ps.project_id = documents.project_id and ps.shared_with_user_id = auth.uid()));

-- ─── Snag Items ──────────────────────────────────────────────────
create type public.snag_status as enum ('open', 'fixed', 'verified');

create table if not exists public.snag_items (
  id uuid default gen_random_uuid() primary key,
  project_id uuid references public.projects(id) on delete cascade not null,
  room_id uuid references public.rooms(id) on delete set null,
  title text not null,
  description text,
  status public.snag_status default 'open' not null,
  photo_urls text[] default '{}' not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

create index idx_snags_project on public.snag_items(project_id);
create index idx_snags_room on public.snag_items(room_id);

alter table public.snag_items enable row level security;

create policy "Owner access to snag_items"
  on public.snag_items for all
  using (exists (select 1 from public.projects p where p.id = snag_items.project_id and p.owner_id = auth.uid()))
  with check (exists (select 1 from public.projects p where p.id = snag_items.project_id and p.owner_id = auth.uid()));

create policy "Shared users can view snag_items"
  on public.snag_items for select
  using (exists (select 1 from public.project_shares ps where ps.project_id = snag_items.project_id and ps.shared_with_user_id = auth.uid()));

create trigger snag_items_updated_at before update on public.snag_items
  for each row execute function public.update_updated_at_column();
