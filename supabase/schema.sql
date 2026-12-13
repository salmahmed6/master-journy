-- Master Class 2026 / master-journy
-- Run this file once in the Supabase SQL Editor.

create table if not exists public.items(id uuid primary key default gen_random_uuid(), created_at timestamptz default now(), course text, type text, parent text, title text, url text, note text, author text, date text);

alter table public.items enable row level security;

grant select, insert on public.items to anon, authenticated;

drop policy if exists "Public can read items" on public.items;
create policy "Public can read items"
  on public.items
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Public can add items" on public.items;
create policy "Public can add items"
  on public.items
  for insert
  to anon, authenticated
  with check (true);

insert into storage.buckets (id, name, public, file_size_limit)
values ('materials', 'materials', true, 52428800)
on conflict (id) do update
set public = true,
    file_size_limit = 52428800;

drop policy if exists "Public can read materials" on storage.objects;
create policy "Public can read materials"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'materials');

drop policy if exists "Public can upload materials" on storage.objects;
create policy "Public can upload materials"
  on storage.objects
  for insert
  to anon, authenticated
  with check (bucket_id = 'materials');
