-- Migration: Create challenge_progress table with RLS for Daily Challenge tracking
create table if not exists public.challenge_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  challenge_id text not null,
  selected_index integer not null,
  is_correct boolean not null default false,
  completed_date text not null,
  updated_at timestamptz not null default now(),
  unique (user_id, challenge_id)
);

alter table public.challenge_progress enable row level security;

create policy "Allow owners to read own challenge progress"
  on public.challenge_progress for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Allow owners to insert own challenge progress"
  on public.challenge_progress for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Allow owners to update own challenge progress"
  on public.challenge_progress for update
  to authenticated
  using (auth.uid() = user_id);

create policy "Allow owners to delete own challenge progress"
  on public.challenge_progress for delete
  to authenticated
  using (auth.uid() = user_id);
