-- ==============================================================================
-- Yemen Developers Community — Fix Profile Insert Trigger Crash (55000)
-- Fixes `sync_profile_admin_flag()` referencing `OLD` during BEFORE INSERT,
-- which previously caused `record "old" is not assigned yet` and aborted every
-- new user registration / Google / GitHub signup with:
--   "Database error saving new user" (HTTP 500).
-- ==============================================================================

create or replace function public.sync_profile_admin_flag()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    if new.role = 'admin' then
      new.is_admin := true;
    elsif new.is_admin = true then
      new.role := 'admin';
    else
      new.role := coalesce(nullif(new.role, ''), 'user');
      new.is_admin := false;
    end if;
    return new;
  end if;

  if new.role is distinct from old.role then
    new.is_admin := (new.role = 'admin');
  elsif new.is_admin is distinct from old.is_admin then
    new.role := case when new.is_admin then 'admin' else 'user' end;
  end if;
  return new;
end;
$$;
