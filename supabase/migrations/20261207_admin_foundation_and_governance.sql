-- ==============================================================================
-- Yemen Developers Community — Phase D1: Admin Foundation & Governance Migration
-- 1. Adds `role` ('user' | 'moderator' | 'admin') to `public.profiles`
-- 2. Updates `public.is_admin_user()` and adds `public.is_staff_user()`
-- 3. Protects `profiles` columns against privilege escalation & updates RLS
-- 4. Adds `public.content_reports` and `public.curated_content` with strict RLS
-- 5. Seeds curated Yemeni developer ecosystem content
-- ==============================================================================

-- 1. Extend public.profiles with explicit RBAC role column
alter table public.profiles
  add column if not exists role text not null default 'user'
  check (role in ('user', 'moderator', 'admin'));

-- Backfill existing admins so is_admin and role remain synchronized
update public.profiles
set role = 'admin'
where is_admin = true and role <> 'admin';

create index if not exists profiles_role_idx
  on public.profiles (role)
  where deleted_at is null;

-- Keep is_admin synchronized with role = 'admin'
create or replace function public.sync_profile_admin_flag()
returns trigger
language plpgsql
as $$
begin
  if new.role is distinct from old.role then
    new.is_admin := (new.role = 'admin');
  elsif new.is_admin is distinct from old.is_admin then
    new.role := case when new.is_admin then 'admin' else 'user' end;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_sync_admin_flag on public.profiles;
create trigger profiles_sync_admin_flag
  before insert or update on public.profiles
  for each row execute function public.sync_profile_admin_flag();

-- Prevent non-admin authenticated users from self-escalating role / is_admin / suspension
create or replace function public.prevent_profile_privilege_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Allow service_role / postgres internal migrations to modify administrative fields
  if auth.role() = 'service_role' or current_user in ('postgres', 'supabase_admin') then
    return new;
  end if;

  if not public.is_admin_user() then
    if new.role is distinct from old.role
      or new.is_admin is distinct from old.is_admin
      or new.suspended_until is distinct from old.suspended_until
      or new.deleted_at is distinct from old.deleted_at then
      raise exception 'Insufficient privileges to modify administrative profile fields'
        using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_guard_privilege_escalation on public.profiles;
create trigger profiles_guard_privilege_escalation
  before update on public.profiles
  for each row execute function public.prevent_profile_privilege_escalation();

-- 2. Security Definer RBAC Helpers (avoid recursive RLS evaluation)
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
      and (role = 'admin' or is_admin = true)
      and deleted_at is null
      and (suspended_until is null or suspended_until <= now())
  );
$$;

create or replace function public.is_staff_user()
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
      and (role in ('admin', 'moderator') or is_admin = true)
      and deleted_at is null
      and (suspended_until is null or suspended_until <= now())
  );
$$;

-- 3. Refresh RLS policies for public.profiles
drop policy if exists profiles_select_public on public.profiles;
create policy profiles_select_public on public.profiles
for select using (
  (
    deleted_at is null and (
      is_public = true
      or id = auth.uid()
    )
  )
  or public.is_admin_user()
);

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles
for update using (
  (id = auth.uid() and deleted_at is null)
  or public.is_admin_user()
)
with check (
  (id = auth.uid() and deleted_at is null)
  or public.is_admin_user()
);

-- 4. Content Moderation Reports Table
create table if not exists public.content_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references auth.users(id) on delete set null,
  target_type text not null check (target_type in ('post', 'project', 'comment', 'profile')),
  target_id text not null check (char_length(target_id) between 1 and 140),
  target_title text not null default '' check (char_length(target_title) <= 200),
  reason text not null check (char_length(reason) between 3 and 160),
  details text not null default '' check (char_length(details) <= 1500),
  status text not null default 'pending' check (status in ('pending', 'in_review', 'resolved', 'dismissed')),
  resolved_by uuid references auth.users(id) on delete set null,
  resolution_note text check (resolution_note is null or char_length(resolution_note) <= 800),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists content_reports_status_idx
  on public.content_reports (status, created_at desc);

create index if not exists content_reports_reporter_idx
  on public.content_reports (reporter_id, created_at desc);

drop trigger if exists content_reports_touch on public.content_reports;
create trigger content_reports_touch
  before update on public.content_reports
  for each row execute function public.touch_updated_at();

alter table public.content_reports enable row level security;

drop policy if exists reports_select_staff_or_reporter on public.content_reports;
create policy reports_select_staff_or_reporter on public.content_reports
for select to authenticated
using (
  reporter_id = auth.uid()
  or public.is_staff_user()
);

drop policy if exists reports_insert_authenticated on public.content_reports;
create policy reports_insert_authenticated on public.content_reports
for insert to authenticated
with check (reporter_id = auth.uid());

drop policy if exists reports_update_staff_only on public.content_reports;
create policy reports_update_staff_only on public.content_reports
for update to authenticated
using (public.is_staff_user())
with check (public.is_staff_user());

drop policy if exists reports_no_delete on public.content_reports;
create policy reports_no_delete on public.content_reports
for delete using (public.is_admin_user());

-- 5. Curated Yemen Devs Content & Governance Table
create table if not exists public.curated_content (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('project', 'discussion', 'learning', 'ai_update', 'governorate_hub')),
  title_ar text not null check (char_length(title_ar) between 3 and 160),
  title_en text not null check (char_length(title_en) between 3 and 160),
  summary_ar text not null check (char_length(summary_ar) between 10 and 800),
  summary_en text not null check (char_length(summary_en) between 10 and 800),
  category text not null default 'engineering' check (char_length(category) between 2 and 60),
  status text not null default 'published' check (status in ('published', 'draft', 'archived')),
  featured boolean not null default false,
  external_url text check (external_url is null or external_url ~ '^https?://'),
  author_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists curated_content_kind_status_idx
  on public.curated_content (kind, status, featured desc, created_at desc);

drop trigger if exists curated_content_touch on public.curated_content;
create trigger curated_content_touch
  before update on public.curated_content
  for each row execute function public.touch_updated_at();

alter table public.curated_content enable row level security;

drop policy if exists curated_select_published_or_staff on public.curated_content;
create policy curated_select_published_or_staff on public.curated_content
for select to anon, authenticated
using (
  status = 'published'
  or public.is_staff_user()
);

drop policy if exists curated_insert_staff on public.curated_content;
create policy curated_insert_staff on public.curated_content
for insert to authenticated
with check (public.is_staff_user());

drop policy if exists curated_update_staff on public.curated_content;
create policy curated_update_staff on public.curated_content
for update to authenticated
using (public.is_staff_user())
with check (public.is_staff_user());

drop policy if exists curated_delete_admin on public.curated_content;
create policy curated_delete_admin on public.curated_content
for delete to authenticated
using (public.is_admin_user());

-- 6. Seed Initial Yemen Devs Ecosystem Governance Content (Idempotent)
insert into public.curated_content (id, kind, title_ar, title_en, summary_ar, summary_en, category, status, featured)
values
  (
    '10000000-0000-4000-8000-000000000001',
    'governorate_hub',
    'تجمع مطوري صنعاء للأنظمة الموزعة',
    'Sanaa Distributed Systems Chapter',
    'جلسات أسبوعية لمناقشة هندسة الخوادم عالية الاعتمادية، قواعد بيانات PostgreSQL، وتطبيقات العمل دون اتصال للشبكات المتقطعة في اليمن.',
    'Weekly architecture sessions covering resilient backend systems, PostgreSQL RLS, and offline-first apps built for intermittent connectivity in Yemen.',
    'community',
    'published',
    true
  ),
  (
    '10000000-0000-4000-8000-000000000002',
    'governorate_hub',
    'ملتقى عدن للتقنيات السحابية والواجهات',
    'Aden Cloud & Frontend Guild',
    'مبادرة تقنية تركز على تحسين أداء تطبيقات الويب، تقليل أحجام الحزم، وتطوير أدوات دفع إلكتروني محلية بمعايير أمان حديثة.',
    'Coastal engineering guild focused on web performance, bundle optimization, and modern payment gateway architecture for Yemeni startups.',
    'frontend',
    'published',
    true
  ),
  (
    '10000000-0000-4000-8000-000000000003',
    'learning',
    'المسار التطبيقي لأمان Supabase و PostgreSQL RLS',
    'Practical Supabase & PostgreSQL RLS Track',
    'دليل عربي متكامل لبناء سياسات عزل البيانات على مستوى الصفوف ومنع تصعيد الصلاحيات في تطبيقات SaaS متعددة الأدوار.',
    'Hands-on Arabic engineering track for designing row-level security policies and preventing privilege escalation in multi-role SaaS platforms.',
    'security',
    'published',
    true
  ),
  (
    '10000000-0000-4000-8000-000000000004',
    'ai_update',
    'معيار تقييم النماذج اللغوية في البرمجة باللغة العربية',
    'Arabic Code & Documentation LLM Benchmark',
    'دراسة تطبيقية لقياس دقة نماذج الذكاء الاصطناعي في توليد وثائق API عربية ومراجعة أمان استعلامات SQL للمطورين اليمنيين.',
    'Applied benchmark evaluating LLM accuracy on Arabic API documentation generation and SQL RLS policy reviews for Yemeni engineering teams.',
    'ai',
    'published',
    false
  )
on conflict (id) do nothing;
