-- Migration: Create stacks table with RLS
create table if not exists public.stacks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  title text not null,
  category text not null,
  description text default '',
  tools jsonb default '[]'::jsonb,
  config jsonb default '{}'::jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.stacks enable row level security;

create policy "Allow public read access to stacks"
  on public.stacks for select
  using (true);

create policy "Allow authenticated users to insert stacks"
  on public.stacks for insert
  to authenticated
  with check (auth.uid() = user_id or user_id is null);

create policy "Allow owners to update stacks"
  on public.stacks for update
  to authenticated
  using (auth.uid() = user_id);

create policy "Allow owners to delete stacks"
  on public.stacks for delete
  to authenticated
  using (auth.uid() = user_id);
