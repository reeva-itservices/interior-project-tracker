-- Migration 004: Budget — Work Categories, Agencies, Contracts, Expenses

-- ─── Work Categories ─────────────────────────────────────────────
create table if not exists public.work_categories (
  id uuid default gen_random_uuid() primary key,
  project_id uuid references public.projects(id) on delete cascade not null,
  name text not null,
  estimated_budget numeric(14, 2) default 0 not null,
  color text default '#7C9A82' not null,
  sort_order integer default 0 not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

create index idx_work_categories_project on public.work_categories(project_id);
alter table public.work_categories enable row level security;

create policy "Owner access to work_categories"
  on public.work_categories for all
  using (exists (select 1 from public.projects p where p.id = work_categories.project_id and p.owner_id = auth.uid()))
  with check (exists (select 1 from public.projects p where p.id = work_categories.project_id and p.owner_id = auth.uid()));

create policy "Shared users can view work_categories"
  on public.work_categories for select
  using (exists (select 1 from public.project_shares ps where ps.project_id = work_categories.project_id and ps.shared_with_user_id = auth.uid()));

create trigger work_categories_updated_at before update on public.work_categories
  for each row execute function public.update_updated_at_column();

-- ─── Agencies ────────────────────────────────────────────────────
create table if not exists public.agencies (
  id uuid default gen_random_uuid() primary key,
  project_id uuid references public.projects(id) on delete cascade not null,
  name text not null,
  contact_person text,
  phone text,
  email text,
  specialty text,
  notes text,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

create index idx_agencies_project on public.agencies(project_id);
alter table public.agencies enable row level security;

create policy "Owner access to agencies"
  on public.agencies for all
  using (exists (select 1 from public.projects p where p.id = agencies.project_id and p.owner_id = auth.uid()))
  with check (exists (select 1 from public.projects p where p.id = agencies.project_id and p.owner_id = auth.uid()));

create policy "Shared users can view agencies"
  on public.agencies for select
  using (exists (select 1 from public.project_shares ps where ps.project_id = agencies.project_id and ps.shared_with_user_id = auth.uid()));

create trigger agencies_updated_at before update on public.agencies
  for each row execute function public.update_updated_at_column();

-- ─── Contracts ───────────────────────────────────────────────────
create table if not exists public.contracts (
  id uuid default gen_random_uuid() primary key,
  category_id uuid references public.work_categories(id) on delete cascade not null,
  agency_id uuid references public.agencies(id) on delete cascade not null,
  project_id uuid references public.projects(id) on delete cascade not null,
  contract_amount numeric(14, 2) default 0 not null,
  contract_date date,
  notes text,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

create index idx_contracts_category on public.contracts(category_id);
create index idx_contracts_agency on public.contracts(agency_id);
create index idx_contracts_project on public.contracts(project_id);
alter table public.contracts enable row level security;

create policy "Owner access to contracts"
  on public.contracts for all
  using (exists (select 1 from public.projects p where p.id = contracts.project_id and p.owner_id = auth.uid()))
  with check (exists (select 1 from public.projects p where p.id = contracts.project_id and p.owner_id = auth.uid()));

create policy "Shared users can view contracts"
  on public.contracts for select
  using (exists (select 1 from public.project_shares ps where ps.project_id = contracts.project_id and ps.shared_with_user_id = auth.uid()));

create trigger contracts_updated_at before update on public.contracts
  for each row execute function public.update_updated_at_column();

-- ─── Expenses ────────────────────────────────────────────────────
create type public.payment_status as enum ('pending', 'partial', 'paid');

create table if not exists public.expenses (
  id uuid default gen_random_uuid() primary key,
  project_id uuid references public.projects(id) on delete cascade not null,
  category_id uuid references public.work_categories(id) on delete set null,
  agency_id uuid references public.agencies(id) on delete set null,
  room_id uuid references public.rooms(id) on delete set null,
  description text not null,
  amount numeric(14, 2) not null,
  gst_amount numeric(14, 2) default 0 not null,
  payment_status public.payment_status default 'pending' not null,
  payment_date date,
  receipt_path text,
  notes text,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

create index idx_expenses_project on public.expenses(project_id);
create index idx_expenses_category on public.expenses(category_id);
create index idx_expenses_agency on public.expenses(agency_id);
alter table public.expenses enable row level security;

create policy "Owner access to expenses"
  on public.expenses for all
  using (exists (select 1 from public.projects p where p.id = expenses.project_id and p.owner_id = auth.uid()))
  with check (exists (select 1 from public.projects p where p.id = expenses.project_id and p.owner_id = auth.uid()));

create policy "Shared users can view expenses"
  on public.expenses for select
  using (exists (select 1 from public.project_shares ps where ps.project_id = expenses.project_id and ps.shared_with_user_id = auth.uid()));

create trigger expenses_updated_at before update on public.expenses
  for each row execute function public.update_updated_at_column();
