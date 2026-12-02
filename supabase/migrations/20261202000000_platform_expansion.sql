-- ==============================================================================
-- Yemen Developers Community — Supabase PostgreSQL Migration (Platform Expansion)
-- Tables: projects, project_collaboration_requests, user_bookmarks, developer_notes
-- Strict Row Level Security (RLS) Policies
-- ==============================================================================

-- 1. Developer Projects Table
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 3 and 80),
  summary_ar text not null check (char_length(summary_ar) between 10 and 500),
  summary_en text not null default '',
  stack text[] not null default '{}',
  maturity text not null check (maturity in ('open-source', 'prototype', 'active-dev')),
  contributors_needed text[] not null default '{}',
  repo_url text,
  stars_count integer not null default 0 check (stars_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists projects_owner_idx on public.projects (owner_id, created_at desc);
create index if not exists projects_maturity_idx on public.projects (maturity, created_at desc);

alter table public.projects enable row level security;

drop policy if exists projects_select_public on public.projects;
create policy projects_select_public on public.projects
for select to anon, authenticated
using (true);

drop policy if exists projects_insert_owner on public.projects;
create policy projects_insert_owner on public.projects
for insert to authenticated
with check (owner_id = auth.uid());

drop policy if exists projects_update_owner on public.projects;
create policy projects_update_owner on public.projects
for update to authenticated
using (owner_id = auth.uid())
with check (owner_id = auth.uid());

drop policy if exists projects_delete_owner on public.projects;
create policy projects_delete_owner on public.projects
for delete to authenticated
using (owner_id = auth.uid());

-- 2. Project Collaboration Requests Table
create table if not exists public.project_collaboration_requests (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  requester_id uuid not null references auth.users(id) on delete cascade,
  role_requested text not null default 'contributor' check (char_length(role_requested) between 2 and 80),
  message text not null default '' check (char_length(message) <= 500),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  unique (project_id, requester_id)
);

create index if not exists collab_project_idx on public.project_collaboration_requests (project_id, created_at desc);

alter table public.project_collaboration_requests enable row level security;

drop policy if exists collab_select_involved on public.project_collaboration_requests;
create policy collab_select_involved on public.project_collaboration_requests
for select to authenticated
using (
  requester_id = auth.uid()
  or exists (
    select 1 from public.projects p
    where p.id = project_id and p.owner_id = auth.uid()
  )
);

drop policy if exists collab_insert_self on public.project_collaboration_requests;
create policy collab_insert_self on public.project_collaboration_requests
for insert to authenticated
with check (requester_id = auth.uid());

drop policy if exists collab_update_project_owner on public.project_collaboration_requests;
create policy collab_update_project_owner on public.project_collaboration_requests
for update to authenticated
using (
  exists (
    select 1 from public.projects p
    where p.id = project_id and p.owner_id = auth.uid()
  )
)
with check (
  exists (
    select 1 from public.projects p
    where p.id = project_id and p.owner_id = auth.uid()
  )
);

drop policy if exists collab_delete_self on public.project_collaboration_requests;
create policy collab_delete_self on public.project_collaboration_requests
for delete to authenticated
using (requester_id = auth.uid());

-- 3. Unified User Bookmarks Table (Strictly Private)
create table if not exists public.user_bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id text not null check (char_length(item_id) between 1 and 120),
  category text not null check (category in ('post', 'project', 'tool', 'idea', 'learning', 'ai-update')),
  created_at timestamptz not null default now(),
  unique (user_id, item_id)
);

create index if not exists user_bookmarks_user_idx on public.user_bookmarks (user_id, created_at desc);

alter table public.user_bookmarks enable row level security;

drop policy if exists bookmarks_select_self on public.user_bookmarks;
create policy bookmarks_select_self on public.user_bookmarks
for select to authenticated
using (user_id = auth.uid());

drop policy if exists bookmarks_insert_self on public.user_bookmarks;
create policy bookmarks_insert_self on public.user_bookmarks
for insert to authenticated
with check (user_id = auth.uid());

drop policy if exists bookmarks_delete_self on public.user_bookmarks;
create policy bookmarks_delete_self on public.user_bookmarks
for delete to authenticated
using (user_id = auth.uid());

-- 4. Developer Technical Notes Table (Strictly Private)
create table if not exists public.developer_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 120),
  content text not null check (char_length(content) between 5 and 10000),
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists developer_notes_user_idx on public.developer_notes (user_id, updated_at desc);

alter table public.developer_notes enable row level security;

drop policy if exists notes_select_self on public.developer_notes;
create policy notes_select_self on public.developer_notes
for select to authenticated
using (user_id = auth.uid());

drop policy if exists notes_insert_self on public.developer_notes;
create policy notes_insert_self on public.developer_notes
for insert to authenticated
with check (user_id = auth.uid());

drop policy if exists notes_update_self on public.developer_notes;
create policy notes_update_self on public.developer_notes
for update to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists notes_delete_self on public.developer_notes;
create policy notes_delete_self on public.developer_notes
for delete to authenticated
using (user_id = auth.uid());
