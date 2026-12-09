-- ==============================================================================
-- Yemen Developers Community — Forum Schema & Hardened Complete RLS Migration
-- Tables: posts, comments, reactions, tags, post_tags
-- Guarantees full CRUD RLS policies, active-account checks, private bookmarks,
-- parent-visibility enforcement, and immutable column / moderation protection.
-- Safe to run sequentially after 20261208_forum_posts_comments_reactions.sql
-- or standalone after profiles + admin governance migrations.
-- ==============================================================================

-- 0. Security-Definer Helper: Ensure caller is authenticated and not suspended/deleted
create or replace function public.is_active_forum_user()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select
    auth.uid() is not null
    and not exists (
      select 1
      from public.profiles p
      where p.id = auth.uid()
        and (
          p.deleted_at is not null
          or (p.suspended_until is not null and p.suspended_until > now())
        )
    );
$$;

-- ==============================================================================
-- 1. Forum Posts Table & Complete RLS
-- ==============================================================================
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users(id) on delete cascade,
  type text not null default 'idea' check (type in ('idea', 'question', 'problem', 'discussion')),
  title text not null check (char_length(title) between 6 and 160),
  body_md text not null check (char_length(body_md) between 15 and 12000),
  status text not null default 'published' check (status in ('published', 'draft', 'hidden')),
  environment_stack text check (environment_stack is null or char_length(environment_stack) <= 180),
  question_status text check (question_status is null or question_status in ('open', 'solved', 'needs-info')),
  discussion_stance text check (discussion_stance is null or char_length(discussion_stance) <= 120),
  category_ar text not null default 'مشاركة مجتمعية' check (char_length(category_ar) <= 80),
  category_en text not null default 'Community Post' check (char_length(category_en) <= 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists posts_published_feed_idx
  on public.posts (created_at desc)
  where deleted_at is null and status = 'published';

create index if not exists posts_author_idx
  on public.posts (author_id, created_at desc)
  where deleted_at is null;

create index if not exists posts_type_idx
  on public.posts (type, created_at desc)
  where deleted_at is null and status = 'published';

drop trigger if exists posts_touch on public.posts;
create trigger posts_touch
  before update on public.posts
  for each row execute function public.touch_updated_at();

create or replace function public.guard_post_immutable_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.role() = 'service_role' or current_user in ('postgres', 'supabase_admin') then
    return new;
  end if;

  if new.author_id is distinct from old.author_id then
    raise exception 'Post author_id cannot be reassigned' using errcode = '42501';
  end if;

  if old.deleted_at is not null and new.deleted_at is null and not public.is_admin_user() then
    raise exception 'Soft-deleted posts can only be restored by administrators' using errcode = '42501';
  end if;

  if not public.is_staff_user() then
    if new.status = 'hidden' and old.status is distinct from 'hidden' then
      raise exception 'Only moderators or administrators can set hidden moderation status' using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists posts_guard_immutable on public.posts;
create trigger posts_guard_immutable
  before update on public.posts
  for each row execute function public.guard_post_immutable_fields();

alter table public.posts enable row level security;

drop policy if exists posts_select_public_or_owner on public.posts;
create policy posts_select_public_or_owner on public.posts
for select to anon, authenticated
using (
  deleted_at is null
  and (
    status = 'published'
    or author_id = auth.uid()
    or public.is_staff_user()
  )
);

drop policy if exists posts_insert_authenticated on public.posts;
create policy posts_insert_authenticated on public.posts
for insert to authenticated
with check (
  author_id = auth.uid()
  and public.is_active_forum_user()
  and status in ('published', 'draft')
  and deleted_at is null
);

drop policy if exists posts_update_author_or_staff on public.posts;
create policy posts_update_author_or_staff on public.posts
for update to authenticated
using (
  (author_id = auth.uid() and deleted_at is null and public.is_active_forum_user())
  or public.is_staff_user()
)
with check (
  (author_id = auth.uid() and public.is_active_forum_user() and status in ('published', 'draft'))
  or public.is_staff_user()
);

drop policy if exists posts_delete_author_only on public.posts;
create policy posts_delete_author_only on public.posts
for delete to authenticated
using (
  (author_id = auth.uid() and public.is_active_forum_user())
  or public.is_admin_user()
);

-- ==============================================================================
-- 2. Forum Comments Table & Complete RLS
-- ==============================================================================
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  body_md text not null check (char_length(body_md) between 3 and 4000),
  is_accepted_answer boolean not null default false,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index if not exists comments_post_created_idx
  on public.comments (post_id, created_at asc)
  where deleted_at is null;

create or replace function public.guard_comment_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  post_owner_id uuid;
begin
  if auth.role() = 'service_role' or current_user in ('postgres', 'supabase_admin') then
    return new;
  end if;

  if new.post_id is distinct from old.post_id or new.author_id is distinct from old.author_id then
    raise exception 'Comment post_id and author_id are immutable' using errcode = '42501';
  end if;

  if old.deleted_at is not null and new.deleted_at is null and not public.is_admin_user() then
    raise exception 'Soft-deleted comments cannot be restored by users' using errcode = '42501';
  end if;

  if public.is_staff_user() then
    return new;
  end if;

  select p.author_id into post_owner_id
  from public.posts p
  where p.id = old.post_id and p.deleted_at is null;

  -- Non-author post owners may only toggle is_accepted_answer on comments in their post
  if auth.uid() <> old.author_id then
    if post_owner_id = auth.uid() then
      if new.body_md is distinct from old.body_md or new.deleted_at is distinct from old.deleted_at then
        raise exception 'Post owners cannot alter another user''s comment text or deletion state' using errcode = '42501';
      end if;
      return new;
    end if;
    raise exception 'Insufficient privileges to update this comment' using errcode = '42501';
  end if;

  -- Comment author cannot self-accept their own answer unless they also own the question post
  if new.is_accepted_answer is distinct from old.is_accepted_answer and post_owner_id is distinct from auth.uid() then
    raise exception 'Only the question author or staff can mark an accepted answer' using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists comments_guard_fields on public.comments;
create trigger comments_guard_fields
  before update on public.comments
  for each row execute function public.guard_comment_fields();

alter table public.comments enable row level security;

drop policy if exists comments_select_public on public.comments;
create policy comments_select_public on public.comments
for select to anon, authenticated
using (
  deleted_at is null
  and exists (
    select 1
    from public.posts p
    where p.id = post_id
      and p.deleted_at is null
      and (
        p.status = 'published'
        or p.author_id = auth.uid()
        or public.is_staff_user()
      )
  )
);

drop policy if exists comments_insert_authenticated on public.comments;
create policy comments_insert_authenticated on public.comments
for insert to authenticated
with check (
  author_id = auth.uid()
  and public.is_active_forum_user()
  and is_accepted_answer = false
  and deleted_at is null
  and exists (
    select 1
    from public.posts p
    where p.id = post_id
      and p.deleted_at is null
      and (p.status = 'published' or p.author_id = auth.uid())
  )
);

drop policy if exists comments_update_author_only on public.comments;
create policy comments_update_author_only on public.comments
for update to authenticated
using (
  deleted_at is null
  and (
    (author_id = auth.uid() and public.is_active_forum_user())
    or public.is_staff_user()
    or (
      public.is_active_forum_user()
      and exists (
        select 1
        from public.posts p
        where p.id = post_id and p.author_id = auth.uid() and p.deleted_at is null
      )
    )
  )
)
with check (
  (author_id = auth.uid() and public.is_active_forum_user())
  or public.is_staff_user()
  or (
    public.is_active_forum_user()
    and exists (
      select 1
      from public.posts p
      where p.id = post_id and p.author_id = auth.uid() and p.deleted_at is null
    )
  )
);

drop policy if exists comments_delete_author_only on public.comments;
create policy comments_delete_author_only on public.comments
for delete to authenticated
using (
  (author_id = auth.uid() and public.is_active_forum_user())
  or public.is_staff_user()
);

-- ==============================================================================
-- 3. Forum Reactions Table (Likes & Private Bookmarks) & Complete RLS
-- ==============================================================================
create table if not exists public.reactions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references auth.users(id) on delete cascade,
  target_type text not null check (target_type in ('post', 'comment')),
  target_id uuid not null,
  kind text not null check (kind in ('like', 'bookmark')),
  created_at timestamptz not null default now()
);

create unique index if not exists reactions_unique_actor_target_kind_idx
  on public.reactions (profile_id, target_type, target_id, kind);

create index if not exists reactions_target_lookup_idx
  on public.reactions (target_type, target_id, kind);

alter table public.reactions enable row level security;

drop policy if exists reactions_select_public on public.reactions;
create policy reactions_select_public on public.reactions
for select to anon, authenticated
using (
  profile_id = auth.uid()
  or (
    kind = 'like'
    and (
      (
        target_type = 'post'
        and exists (
          select 1
          from public.posts p
          where p.id = target_id
            and p.deleted_at is null
            and (p.status = 'published' or p.author_id = auth.uid() or public.is_staff_user())
        )
      )
      or (
        target_type = 'comment'
        and exists (
          select 1
          from public.comments c
          join public.posts p on p.id = c.post_id
          where c.id = target_id
            and c.deleted_at is null
            and p.deleted_at is null
            and (p.status = 'published' or p.author_id = auth.uid() or public.is_staff_user())
        )
      )
    )
  )
);

drop policy if exists reactions_insert_self on public.reactions;
create policy reactions_insert_self on public.reactions
for insert to authenticated
with check (
  profile_id = auth.uid()
  and public.is_active_forum_user()
  and (
    (
      target_type = 'post'
      and exists (
        select 1
        from public.posts p
        where p.id = target_id
          and p.deleted_at is null
          and (p.status = 'published' or p.author_id = auth.uid())
      )
    )
    or (
      target_type = 'comment'
      and exists (
        select 1
        from public.comments c
        join public.posts p on p.id = c.post_id
        where c.id = target_id
          and c.deleted_at is null
          and p.deleted_at is null
          and (p.status = 'published' or p.author_id = auth.uid())
      )
    )
  )
);

drop policy if exists reactions_update_deny on public.reactions;
create policy reactions_update_deny on public.reactions
for update to authenticated
using (false)
with check (false);

drop policy if exists reactions_delete_self on public.reactions;
create policy reactions_delete_self on public.reactions
for delete to authenticated
using (
  profile_id = auth.uid()
  and public.is_active_forum_user()
);

-- ==============================================================================
-- 4. Tags & Post Tags Tables & Complete RLS
-- ==============================================================================
create table if not exists public.tags (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 40),
  slug text not null unique check (slug ~ '^[a-z0-9\u0600-\u06ff-]+$')
);

create table if not exists public.post_tags (
  post_id uuid not null references public.posts(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  primary key (post_id, tag_id)
);

create index if not exists post_tags_tag_idx on public.post_tags (tag_id);

alter table public.tags enable row level security;
alter table public.post_tags enable row level security;

drop policy if exists tags_select_public on public.tags;
create policy tags_select_public on public.tags
for select to anon, authenticated
using (true);

drop policy if exists tags_insert_authenticated on public.tags;
create policy tags_insert_authenticated on public.tags
for insert to authenticated
with check (
  public.is_active_forum_user()
  and char_length(name) between 2 and 40
  and slug ~ '^[a-z0-9\u0600-\u06ff-]+$'
);

drop policy if exists tags_update_staff_only on public.tags;
create policy tags_update_staff_only on public.tags
for update to authenticated
using (public.is_staff_user())
with check (
  public.is_staff_user()
  and char_length(name) between 2 and 40
  and slug ~ '^[a-z0-9\u0600-\u06ff-]+$'
);

drop policy if exists tags_delete_admin_only on public.tags;
create policy tags_delete_admin_only on public.tags
for delete to authenticated
using (public.is_admin_user());

drop policy if exists post_tags_select_public on public.post_tags;
create policy post_tags_select_public on public.post_tags
for select to anon, authenticated
using (
  exists (
    select 1
    from public.posts p
    where p.id = post_id
      and p.deleted_at is null
      and (
        p.status = 'published'
        or p.author_id = auth.uid()
        or public.is_staff_user()
      )
  )
);

drop policy if exists post_tags_insert_post_author on public.post_tags;
create policy post_tags_insert_post_author on public.post_tags
for insert to authenticated
with check (
  public.is_active_forum_user()
  and exists (
    select 1
    from public.posts p
    where p.id = post_id
      and p.deleted_at is null
      and (p.author_id = auth.uid() or public.is_staff_user())
  )
);

drop policy if exists post_tags_update_deny on public.post_tags;
create policy post_tags_update_deny on public.post_tags
for update to authenticated
using (false)
with check (false);

drop policy if exists post_tags_delete_post_author on public.post_tags;
create policy post_tags_delete_post_author on public.post_tags
for delete to authenticated
using (
  public.is_active_forum_user()
  and exists (
    select 1
    from public.posts p
    where p.id = post_id
      and (p.author_id = auth.uid() or public.is_staff_user())
  )
);
