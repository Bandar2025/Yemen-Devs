-- ==============================================================================
-- Yemen Developers Community — Phase E: Real Forum Database Schema & RLS
-- Tables: posts, comments, reactions, tags, post_tags
-- Enforces strict PostgreSQL Row Level Security using user JWT (auth.uid()).
-- ==============================================================================

-- 1. Forum Posts Table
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

alter table public.posts enable row level security;

-- Everyone reads published non-deleted posts; authors read their own drafts; staff read all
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

-- Only authenticated active users can create posts owned by auth.uid()
drop policy if exists posts_insert_authenticated on public.posts;
create policy posts_insert_authenticated on public.posts
for insert to authenticated
with check (
  author_id = auth.uid()
  and status in ('published', 'draft')
);

-- Author or Staff (Moderators/Admins) can update posts
drop policy if exists posts_update_author_or_staff on public.posts;
create policy posts_update_author_or_staff on public.posts
for update to authenticated
using (
  (author_id = auth.uid() and deleted_at is null)
  or public.is_staff_user()
)
with check (
  author_id = auth.uid()
  or public.is_staff_user()
);

-- Author (or Admin) can delete posts
drop policy if exists posts_delete_author_only on public.posts;
create policy posts_delete_author_only on public.posts
for delete to authenticated
using (
  author_id = auth.uid()
  or public.is_admin_user()
);

-- 2. Forum Comments Table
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

alter table public.comments enable row level security;

-- Everyone can read non-deleted comments belonging to visible posts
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

-- Authenticated users can add comments as themselves on non-deleted visible posts
drop policy if exists comments_insert_authenticated on public.comments;
create policy comments_insert_authenticated on public.comments
for insert to authenticated
with check (
  author_id = auth.uid()
  and is_accepted_answer = false
  and exists (
    select 1
    from public.posts p
    where p.id = post_id
      and p.deleted_at is null
      and (p.status = 'published' or p.author_id = auth.uid())
  )
);

-- Only the comment author can delete their comment
drop policy if exists comments_delete_author_only on public.comments;
create policy comments_delete_author_only on public.comments
for delete to authenticated
using (author_id = auth.uid());

-- Author can soft-delete/edit their own comment
drop policy if exists comments_update_author_only on public.comments;
create policy comments_update_author_only on public.comments
for update to authenticated
using (author_id = auth.uid() and deleted_at is null)
with check (author_id = auth.uid());

-- 3. Reactions Table (likes & bookmarks on posts or comments)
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

-- Public likes are readable by everyone; personal bookmarks remain private to the owner
drop policy if exists reactions_select_public on public.reactions;
create policy reactions_select_public on public.reactions
for select to anon, authenticated
using (
  kind = 'like'
  or profile_id = auth.uid()
);

-- Authenticated users can add their own reactions on active, accessible targets
drop policy if exists reactions_insert_self on public.reactions;
create policy reactions_insert_self on public.reactions
for insert to authenticated
with check (
  profile_id = auth.uid()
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
        where c.id = target_id
          and c.deleted_at is null
      )
    )
  )
);

-- Authenticated users can remove only their own reactions
drop policy if exists reactions_delete_self on public.reactions;
create policy reactions_delete_self on public.reactions
for delete to authenticated
using (profile_id = auth.uid());

-- 4. Tags & Post Tags Tables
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
  char_length(name) between 2 and 40
  and slug ~ '^[a-z0-9\u0600-\u06ff-]+$'
);

drop policy if exists post_tags_select_public on public.post_tags;
create policy post_tags_select_public on public.post_tags
for select to anon, authenticated
using (true);

drop policy if exists post_tags_insert_post_author on public.post_tags;
create policy post_tags_insert_post_author on public.post_tags
for insert to authenticated
with check (
  exists (
    select 1
    from public.posts p
    where p.id = post_id
      and (p.author_id = auth.uid() or public.is_staff_user())
  )
);

drop policy if exists post_tags_delete_post_author on public.post_tags;
create policy post_tags_delete_post_author on public.post_tags
for delete to authenticated
using (
  exists (
    select 1
    from public.posts p
    where p.id = post_id
      and (p.author_id = auth.uid() or public.is_admin_user())
  )
);
