-- ==============================================================================
-- Yemen Developers Community — Phase F: Real Notifications, SQL Triggers & Search
-- 1. Enhances public.notifications with 'like' type, reference_id, and is_read
--    synchronized automatically with read_at, plus hardened RLS policies.
-- 2. Creates SECURITY DEFINER SQL triggers on public.comments & public.reactions
--    so notifications are emitted directly by PostgreSQL without extra API boilerplate.
-- 3. Adds PostgreSQL Full-Text Search (GIN) index on public.posts & profile search index.
-- ==============================================================================

-- 1. Ensure public.notifications supports all Phase F columns & constraints
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references auth.users(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  actor_name text not null default 'مطور في المجتمع' check (char_length(actor_name) between 1 and 80),
  actor_username text,
  type text not null check (type in ('comment', 'like', 'mention', 'reply', 'project_star', 'system')),
  title_ar text not null check (char_length(title_ar) between 1 and 200),
  title_en text not null check (char_length(title_en) between 1 and 200),
  body_ar text not null check (char_length(body_ar) between 1 and 500),
  body_en text not null check (char_length(body_en) between 1 and 500),
  target_type text not null default 'post' check (target_type in ('post', 'discussion', 'question', 'project', 'profile')),
  target_id text not null check (char_length(target_id) between 1 and 120),
  reference_id text,
  is_read boolean not null default false,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.notifications
  add column if not exists reference_id text,
  add column if not exists is_read boolean not null default false;

-- Update type check constraint idempotently to include 'like'
alter table public.notifications
  drop constraint if exists notifications_type_check;

alter table public.notifications
  add constraint notifications_type_check
  check (type in ('comment', 'like', 'mention', 'reply', 'project_star', 'system'));

-- Backfill reference_id and is_read for any pre-existing rows
update public.notifications
set
  reference_id = coalesce(reference_id, target_id),
  is_read = (read_at is not null)
where reference_id is null
   or is_read is distinct from (read_at is not null);

create index if not exists notifications_recipient_created_idx
  on public.notifications (recipient_id, created_at desc);

create index if not exists notifications_recipient_unread_bool_idx
  on public.notifications (recipient_id, is_read, created_at desc)
  where is_read = false;

-- Synchronize is_read <-> read_at and prevent tampering with notification content on UPDATE
create or replace function public.sync_and_guard_notification_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.reference_id is null then
    new.reference_id := new.target_id;
  end if;

  if tg_op = 'INSERT' then
    if new.is_read = true and new.read_at is null then
      new.read_at := now();
    elsif new.read_at is not null then
      new.is_read := true;
    end if;
    return new;
  end if;

  -- On UPDATE, synchronize read_at and is_read smoothly
  if new.is_read is distinct from old.is_read then
    if new.is_read = true then
      new.read_at := coalesce(new.read_at, now());
    else
      new.read_at := null;
    end if;
  elsif new.read_at is distinct from old.read_at then
    new.is_read := (new.read_at is not null);
  end if;

  -- Regular authenticated recipients may ONLY toggle read state (is_read / read_at)
  if auth.role() <> 'service_role'
     and current_user not in ('postgres', 'supabase_admin')
     and not public.is_admin_user() then
    if new.recipient_id is distinct from old.recipient_id
      or new.actor_id is distinct from old.actor_id
      or new.type is distinct from old.type
      or new.title_ar is distinct from old.title_ar
      or new.title_en is distinct from old.title_en
      or new.body_ar is distinct from old.body_ar
      or new.body_en is distinct from old.body_en
      or new.target_type is distinct from old.target_type
      or new.target_id is distinct from old.target_id
      or new.reference_id is distinct from old.reference_id then
      raise exception 'Only notification read status may be modified' using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists notifications_sync_and_guard on public.notifications;
create trigger notifications_sync_and_guard
  before insert or update on public.notifications
  for each row execute function public.sync_and_guard_notification_update();

-- Enforce strict RLS on public.notifications
alter table public.notifications enable row level security;

drop policy if exists notifications_select_self on public.notifications;
create policy notifications_select_self on public.notifications
for select to authenticated
using (recipient_id = auth.uid());

drop policy if exists notifications_update_self on public.notifications;
create policy notifications_update_self on public.notifications
for update to authenticated
using (recipient_id = auth.uid())
with check (recipient_id = auth.uid());

drop policy if exists notifications_insert_authenticated on public.notifications;
create policy notifications_insert_authenticated on public.notifications
for insert to authenticated
with check (actor_id = auth.uid());

drop policy if exists notifications_no_delete on public.notifications;
create policy notifications_no_delete on public.notifications
for delete to authenticated
using (false);

-- Ensure realtime publication covers public.notifications
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin
      alter publication supabase_realtime add table public.notifications;
    exception when duplicate_object then
      null;
    end;
  end if;
end $$;

-- ==============================================================================
-- 2. Automatic SQL Notification Triggers on Comments & Likes
-- ==============================================================================

create or replace function public.notify_on_forum_comment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_post_author_id uuid;
  v_post_title text;
  v_post_type text;
  v_post_deleted timestamptz;
  v_actor_name text;
  v_actor_username text;
  v_target_type text;
  v_snippet text;
  v_mention text;
  v_mentioned_id uuid;
begin
  if new.deleted_at is not null then
    return new;
  end if;

  select p.author_id, p.title, p.type, p.deleted_at
  into v_post_author_id, v_post_title, v_post_type, v_post_deleted
  from public.posts p
  where p.id = new.post_id;

  if v_post_author_id is null or v_post_deleted is not null then
    return new;
  end if;

  select pr.display_name, pr.username
  into v_actor_name, v_actor_username
  from public.profiles pr
  where pr.id = new.author_id;

  v_actor_name := coalesce(nullif(trim(v_actor_name), ''), nullif(trim(v_actor_username), ''), 'مطور في المجتمع');
  v_target_type := case
    when v_post_type = 'discussion' then 'discussion'
    when v_post_type in ('question', 'problem') then 'question'
    else 'post'
  end;
  v_snippet := left(regexp_replace(trim(new.body_md), '\s+', ' ', 'g'), 140);

  -- Notify post author when someone else comments on their post
  if v_post_author_id <> new.author_id then
    insert into public.notifications (
      recipient_id,
      actor_id,
      actor_name,
      actor_username,
      type,
      title_ar,
      title_en,
      body_ar,
      body_en,
      target_type,
      target_id,
      reference_id,
      is_read
    )
    values (
      v_post_author_id,
      new.author_id,
      v_actor_name,
      v_actor_username,
      'comment',
      left('تعليق جديد من ' || v_actor_name || ' على «' || v_post_title || '»', 200),
      left('New comment from ' || v_actor_name || ' on "' || v_post_title || '"', 200),
      coalesce(nullif(v_snippet, ''), 'أضاف تعليقًا جديدًا على منشورك.'),
      coalesce(nullif(v_snippet, ''), 'Added a new comment on your post.'),
      v_target_type,
      new.post_id::text,
      new.post_id::text,
      false
    );
  end if;

  -- Automatically notify any unique @username mentioned inside the comment body
  for v_mention in
    select distinct lower(m[1])
    from regexp_matches(new.body_md, '(?:^|\s)@([a-zA-Z0-9_]{3,30})', 'g') as m
  loop
    select pr.id into v_mentioned_id
    from public.profiles pr
    where lower(pr.username) = v_mention
      and pr.deleted_at is null
    limit 1;

    if v_mentioned_id is not null
       and v_mentioned_id <> new.author_id
       and v_mentioned_id <> v_post_author_id then
      insert into public.notifications (
        recipient_id,
        actor_id,
        actor_name,
        actor_username,
        type,
        title_ar,
        title_en,
        body_ar,
        body_en,
        target_type,
        target_id,
        reference_id,
        is_read
      )
      values (
        v_mentioned_id,
        new.author_id,
        v_actor_name,
        v_actor_username,
        'mention',
        left('إشارة إليك (@' || v_mention || ') في «' || v_post_title || '»', 200),
        left('Mentioned you (@' || v_mention || ') in "' || v_post_title || '"', 200),
        coalesce(nullif(v_snippet, ''), 'تمت الإشارة إليك في تعليق جديد.'),
        coalesce(nullif(v_snippet, ''), 'You were mentioned in a new comment.'),
        v_target_type,
        new.post_id::text,
        new.post_id::text,
        false
      );
    end if;
  end loop;

  return new;
end;
$$;

drop trigger if exists trg_notify_on_forum_comment on public.comments;
create trigger trg_notify_on_forum_comment
  after insert on public.comments
  for each row execute function public.notify_on_forum_comment();

create or replace function public.notify_on_forum_like()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_recipient_id uuid;
  v_post_id uuid;
  v_post_title text;
  v_post_type text;
  v_actor_name text;
  v_actor_username text;
  v_target_type text;
begin
  if new.kind <> 'like' then
    return new;
  end if;

  if new.target_type = 'post' then
    select p.author_id, p.id, p.title, p.type
    into v_recipient_id, v_post_id, v_post_title, v_post_type
    from public.posts p
    where p.id = new.target_id
      and p.deleted_at is null;
  elsif new.target_type = 'comment' then
    select c.author_id, c.post_id, p.title, p.type
    into v_recipient_id, v_post_id, v_post_title, v_post_type
    from public.comments c
    join public.posts p on p.id = c.post_id
    where c.id = new.target_id
      and c.deleted_at is null
      and p.deleted_at is null;
  end if;

  if v_recipient_id is null or v_recipient_id = new.profile_id then
    return new;
  end if;

  select pr.display_name, pr.username
  into v_actor_name, v_actor_username
  from public.profiles pr
  where pr.id = new.profile_id;

  v_actor_name := coalesce(nullif(trim(v_actor_name), ''), nullif(trim(v_actor_username), ''), 'مطور في المجتمع');
  v_target_type := case
    when v_post_type = 'discussion' then 'discussion'
    when v_post_type in ('question', 'problem') then 'question'
    else 'post'
  end;

  insert into public.notifications (
    recipient_id,
    actor_id,
    actor_name,
    actor_username,
    type,
    title_ar,
    title_en,
    body_ar,
    body_en,
    target_type,
    target_id,
    reference_id,
    is_read
  )
  values (
    v_recipient_id,
    new.profile_id,
    v_actor_name,
    v_actor_username,
    'like',
    case
      when new.target_type = 'comment' then left('أُعجب ' || v_actor_name || ' بتعليقك', 200)
      else left('أُعجب ' || v_actor_name || ' بمنشورك', 200)
    end,
    case
      when new.target_type = 'comment' then left(v_actor_name || ' liked your comment', 200)
      else left(v_actor_name || ' liked your post', 200)
    end,
    left('«' || coalesce(v_post_title, 'مشاركة في المنتدى') || '»', 500),
    left('"' || coalesce(v_post_title, 'Forum Post') || '"', 500),
    v_target_type,
    coalesce(v_post_id, new.target_id)::text,
    coalesce(v_post_id, new.target_id)::text,
    false
  );

  return new;
end;
$$;

drop trigger if exists trg_notify_on_forum_like on public.reactions;
create trigger trg_notify_on_forum_like
  after insert on public.reactions
  for each row execute function public.notify_on_forum_like();

-- ==============================================================================
-- 3. Search Performance Indexes (Full-Text Search on Posts & Profile Search)
-- ==============================================================================
create index if not exists posts_fts_search_idx
  on public.posts
  using gin (to_tsvector('simple', coalesce(title, '') || ' ' || coalesce(body_md, '')))
  where deleted_at is null and status = 'published';

create index if not exists profiles_public_search_idx
  on public.profiles (lower(display_name), lower(username))
  where deleted_at is null and is_public = true;
