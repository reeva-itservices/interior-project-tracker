-- Migration 008: Storage bucket and policies

-- Create the private storage bucket for project files
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'project-files',
  'project-files',
  false,
  10485760, -- 10MB
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf']
)
on conflict (id) do nothing;

-- Storage RLS: Owner can upload/manage files in their project folders
create policy "Project owner can upload files"
  on storage.objects for insert
  with check (
    bucket_id = 'project-files'
    and auth.role() = 'authenticated'
    and exists (
      select 1 from public.projects p
      where p.id::text = (storage.foldername(name))[1]
      and p.owner_id = auth.uid()
    )
  );

create policy "Project owner can view files"
  on storage.objects for select
  using (
    bucket_id = 'project-files'
    and exists (
      select 1 from public.projects p
      where p.id::text = (storage.foldername(name))[1]
      and (
        p.owner_id = auth.uid()
        or exists (
          select 1 from public.project_shares ps
          where ps.project_id = p.id
          and ps.shared_with_user_id = auth.uid()
        )
      )
    )
  );

create policy "Project owner can update files"
  on storage.objects for update
  using (
    bucket_id = 'project-files'
    and exists (
      select 1 from public.projects p
      where p.id::text = (storage.foldername(name))[1]
      and p.owner_id = auth.uid()
    )
  );

create policy "Project owner can delete files"
  on storage.objects for delete
  using (
    bucket_id = 'project-files'
    and exists (
      select 1 from public.projects p
      where p.id::text = (storage.foldername(name))[1]
      and p.owner_id = auth.uid()
    )
  );
