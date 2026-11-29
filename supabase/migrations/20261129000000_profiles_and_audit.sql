-- ==============================================================================
-- Yemen Developers Community — Supabase PostgreSQL Migration (Phase 2)
-- Tables: profiles, audit_log
-- Storage: private avatars bucket
-- RLS Policies & Triggers
-- ==============================================================================

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null check (username ~ '^[a-z0-9_]{3,30}$'),
  display_name text not null check (char_length(display_name) between 2 and 60),
  email text not null,
  avatar_url text,
  bio text check (bio is null or char_length(bio) <= 500),
  location text check (location is null or char_length(location) <= 100),
  website text check (website is null or website ~ '^https?://'),
  github_url text,
  linkedin_url text,
  is_public boolean not null default true,
  is_admin boolean not null default false,
  suspended_until timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists profiles_username_idx on public.profiles (lower(username));
create index if not exists profiles_public_idx on public.profiles (is_public) where deleted_at is null;

create table if not exists public.audit_log (
  id bigserial primary key,
  actor_id uuid references auth.users(id),
  action text not null,
  target_type text,
  target_id uuid,
  ip_hash text,
  user_agent text,
  metadata jsonb,
  created_at timestamptz not null default now()
);

create index if not exists audit_log_actor_idx on public.audit_log (actor_id, created_at desc);

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_touch on public.profiles;
create trigger profiles_touch
  before update on public.profiles
  for each row execute function public.touch_updated_at();

-- Helper function (SECURITY DEFINER) to check admin role without recursive RLS evaluation
create or replace function public.is_admin_user()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and is_admin = true
      and deleted_at is null
  );
$$;

-- RLS Enable
alter table public.profiles enable row level security;
alter table public.audit_log enable row level security;

-- Policies for profiles
drop policy if exists profiles_select_public on public.profiles;
create policy profiles_select_public on public.profiles
for select using (
  deleted_at is null and (
    is_public = true
    or id = auth.uid()
    or public.is_admin_user()
  )
);

drop policy if exists profiles_insert_self on public.profiles;
create policy profiles_insert_self on public.profiles
for insert with check (id = auth.uid());

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles
for update using (
  id = auth.uid()
  or public.is_admin_user()
)
with check (
  id = auth.uid()
  or public.is_admin_user()
);

drop policy if exists profiles_no_delete on public.profiles;
create policy profiles_no_delete on public.profiles for delete using (false);

-- Policies for audit_log
drop policy if exists audit_log_admin_only on public.audit_log;
create policy audit_log_admin_only on public.audit_log
for select using (public.is_admin_user());

-- Private Storage Bucket for Avatars
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  false,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = false,
    file_size_limit = 2097152,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists avatars_owner_select on storage.objects;
create policy avatars_owner_select on storage.objects
for select to authenticated
using (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists avatars_owner_insert on storage.objects;
create policy avatars_owner_insert on storage.objects
for insert to authenticated
with check (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists avatars_owner_delete on storage.objects;
create policy avatars_owner_delete on storage.objects
for delete to authenticated
using (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);
