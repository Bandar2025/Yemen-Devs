-- ==============================================================================
-- Yemen Developers Community — Supabase PostgreSQL Migration (Notifications)
-- Table: notifications
-- RLS Policies & Realtime Publication
-- ==============================================================================

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references auth.users(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  actor_name text not null check (char_length(actor_name) between 1 and 80),
  actor_username text,
  type text not null check (type in ('comment', 'mention', 'reply', 'project_star', 'system')),
  title_ar text not null check (char_length(title_ar) between 1 and 200),
  title_en text not null check (char_length(title_en) between 1 and 200),
  body_ar text not null check (char_length(body_ar) between 1 and 500),
  body_en text not null check (char_length(body_en) between 1 and 500),
  target_type text not null check (target_type in ('post', 'discussion', 'question', 'project', 'profile')),
  target_id text not null check (char_length(target_id) between 1 and 120),
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists notifications_recipient_created_idx
  on public.notifications (recipient_id, created_at desc);

create index if not exists notifications_recipient_unread_idx
  on public.notifications (recipient_id, read_at)
  where read_at is null;

alter table public.notifications enable row level security;

drop policy if exists notifications_select_self on public.notifications;
create policy notifications_select_self on public.notifications
for select to authenticated
using (recipient_id = auth.uid() or public.is_admin_user());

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
for delete using (false);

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
