-- ==============================================================================
-- Yemen Developers Community — Unified Auth Robustness & Read-Only Diagnostics
-- Migration: 20261210_fix_auth_robustness.sql
--
-- Fixes & Guarantees:
--   1. Fixes sync_profile_admin_flag() BEFORE INSERT guard (no OLD reference on INSERT)
--   2. Consolidates auth.users triggers into a single fault-tolerant on_auth_user_created
--   3. Provides public.ensure_user_profile(user_id uuid, user_email text) RPC
--   4. Provides public.check_db_writable() RPC (internal rollback write test for 25006)
--   5. Keeps public.is_username_available(p_username text) RPC available
--   6. Best-effort repair of missing auth.identities / profiles for manual users
-- ==============================================================================

-- 1. Ensure profiles BEFORE INSERT OR UPDATE trigger safely handles TG_OP = 'INSERT'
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

-- 2. Drop all legacy or duplicate triggers/functions on auth.users
drop trigger if exists on_auth_user_created on auth.users;
drop trigger if exists on_auth_user_created_profile on auth.users;
drop function if exists public.handle_new_auth_user();

-- 3. Unified, fault-tolerant handle_new_user() trigger function (INSERT only)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_raw_username text;
  v_base_username text;
  v_suffix text;
  v_candidate text;
  v_display_name text;
  v_email text;
  v_attempt int := 0;
begin
  if tg_op <> 'INSERT' then
    return new;
  end if;

  v_email := coalesce(nullif(trim(new.email), ''), new.id::text || '@users.local');
  v_suffix := substr(replace(new.id::text, '-', ''), 1, 6);

  v_raw_username := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'username'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'user_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'preferred_username'), ''),
    nullif(split_part(v_email, '@', 1), ''),
    'yemeni_dev'
  );

  v_base_username := regexp_replace(lower(v_raw_username), '[^a-z0-9_]', '_', 'g');
  v_base_username := regexp_replace(v_base_username, '_+', '_', 'g');
  v_base_username := trim(both '_' from v_base_username);

  if char_length(v_base_username) < 3 then
    v_base_username := 'dev_' || v_suffix;
  end if;
  v_base_username := left(v_base_username, 22);

  v_display_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    nullif(split_part(v_email, '@', 1), ''),
    'مطور يمني'
  );

  if char_length(v_display_name) < 2 then
    v_display_name := 'مطور يمني';
  end if;
  v_display_name := left(v_display_name, 60);

  v_candidate := left(v_base_username, 30);
  if char_length(v_candidate) < 3 then
    v_candidate := 'dev_' || v_suffix;
  end if;

  loop
    begin
      insert into public.profiles (
        id,
        username,
        display_name,
        email,
        is_public,
        is_admin,
        role
      )
      values (
        new.id,
        v_candidate,
        v_display_name,
        v_email,
        true,
        false,
        'user'
      )
      on conflict (id) do nothing;

      exit;
    exception
      when unique_violation then
        v_attempt := v_attempt + 1;
        if v_attempt = 1 then
          v_candidate := left(v_base_username, 23) || '_' || v_suffix;
        elsif v_attempt <= 5 then
          v_candidate := left(v_base_username, 20) || '_' || substr(md5(new.id::text || v_attempt::text), 1, 8);
        else
          exit;
        end if;
    end;
  end loop;

  return new;
exception
  when others then
    -- Never fail auth.users signup/creation if profile sync hits 25006 or constraint issues
    begin
      insert into public.audit_log (actor_id, action, target_type, target_id, metadata)
      values (
        new.id,
        'auth.handle_new_user_warning',
        'user',
        new.id,
        jsonb_build_object('sqlstate', sqlstate, 'message', sqlerrm)
      );
    exception
      when others then
        null;
    end;
    return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 4. Server-callable helper RPC to guarantee a profile row exists for any user
create or replace function public.ensure_user_profile(
  user_id uuid,
  user_email text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing record;
  v_auth_email text;
  v_auth_meta jsonb := '{}'::jsonb;
  v_raw_username text;
  v_base_username text;
  v_suffix text;
  v_candidate text;
  v_display_name text;
  v_email text;
  v_attempt int := 0;
begin
  if auth.role() <> 'service_role'
     and current_user not in ('postgres', 'supabase_admin')
     and auth.uid() is distinct from user_id then
    raise exception 'Insufficient privileges' using errcode = '42501';
  end if;

  select id, username, display_name, is_public, is_admin, role
    into v_existing
  from public.profiles
  where id = user_id
  limit 1;

  if found then
    return jsonb_build_object(
      'ensured', true,
      'created', false,
      'id', v_existing.id,
      'username', v_existing.username,
      'display_name', v_existing.display_name,
      'role', coalesce(v_existing.role, 'user')
    );
  end if;

  select u.email, coalesce(u.raw_user_meta_data, '{}'::jsonb)
    into v_auth_email, v_auth_meta
  from auth.users u
  where u.id = user_id
  limit 1;

  v_email := coalesce(
    nullif(trim(user_email), ''),
    nullif(trim(v_auth_email), ''),
    user_id::text || '@users.local'
  );
  v_suffix := substr(replace(user_id::text, '-', ''), 1, 6);

  v_raw_username := coalesce(
    nullif(trim(v_auth_meta ->> 'username'), ''),
    nullif(trim(v_auth_meta ->> 'user_name'), ''),
    nullif(trim(v_auth_meta ->> 'preferred_username'), ''),
    nullif(split_part(v_email, '@', 1), ''),
    'yemeni_dev'
  );

  v_base_username := regexp_replace(lower(v_raw_username), '[^a-z0-9_]', '_', 'g');
  v_base_username := regexp_replace(v_base_username, '_+', '_', 'g');
  v_base_username := trim(both '_' from v_base_username);
  if char_length(v_base_username) < 3 then
    v_base_username := 'dev_' || v_suffix;
  end if;
  v_base_username := left(v_base_username, 22);

  v_display_name := coalesce(
    nullif(trim(v_auth_meta ->> 'display_name'), ''),
    nullif(trim(v_auth_meta ->> 'full_name'), ''),
    nullif(trim(v_auth_meta ->> 'name'), ''),
    nullif(split_part(v_email, '@', 1), ''),
    'مطور يمني'
  );
  if char_length(v_display_name) < 2 then
    v_display_name := 'مطور يمني';
  end if;
  v_display_name := left(v_display_name, 60);

  v_candidate := left(v_base_username, 30);
  if char_length(v_candidate) < 3 then
    v_candidate := 'dev_' || v_suffix;
  end if;

  loop
    begin
      insert into public.profiles (
        id,
        username,
        display_name,
        email,
        is_public,
        is_admin,
        role
      )
      values (
        user_id,
        v_candidate,
        v_display_name,
        v_email,
        true,
        false,
        'user'
      )
      on conflict (id) do nothing;

      return jsonb_build_object(
        'ensured', true,
        'created', true,
        'id', user_id,
        'username', v_candidate,
        'display_name', v_display_name,
        'role', 'user'
      );
    exception
      when unique_violation then
        v_attempt := v_attempt + 1;
        if v_attempt = 1 then
          v_candidate := left(v_base_username, 23) || '_' || v_suffix;
        elsif v_attempt <= 5 then
          v_candidate := left(v_base_username, 20) || '_' || substr(md5(user_id::text || v_attempt::text), 1, 8);
        else
          return jsonb_build_object(
            'ensured', false,
            'code', '23505',
            'reason', 'username_collision'
          );
        end if;
      when sqlstate '25006' then
        return jsonb_build_object(
          'ensured', false,
          'read_only', true,
          'code', '25006',
          'reason', 'read_only_sql_transaction'
        );
      when others then
        if lower(sqlerrm) like '%read-only%' or lower(sqlerrm) like '%read_only%' then
          return jsonb_build_object(
            'ensured', false,
            'read_only', true,
            'code', sqlstate,
            'reason', sqlerrm
          );
        end if;
        return jsonb_build_object(
          'ensured', false,
          'code', sqlstate,
          'reason', sqlerrm
        );
    end;
  end loop;
end;
$$;

revoke all on function public.ensure_user_profile(uuid, text) from public;
grant execute on function public.ensure_user_profile(uuid, text) to authenticated, service_role;

-- 5. Safe boolean username availability lookup
create or replace function public.is_username_available(p_username text)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select
    p_username is not null
    and lower(trim(p_username)) ~ '^[a-z0-9_]{3,30}$'
    and not exists (
      select 1
      from public.profiles
      where lower(username) = lower(trim(p_username))
    );
$$;

revoke all on function public.is_username_available(text) from public;
grant execute on function public.is_username_available(text) to anon, authenticated, service_role;

-- 6. Lightweight non-destructive writability probe for /api/health (subtransaction rollback)
create or replace function public.check_db_writable()
returns jsonb
language plpgsql
security definer
volatile
set search_path = public
as $$
begin
  begin
    insert into public.audit_log (action, metadata)
    values ('health.write_probe', jsonb_build_object('probe', true));

    -- Immediately roll back the test insert inside the subtransaction (0 retained rows)
    raise exception 'ydc_probe_rollback' using errcode = 'P0001';
  exception
    when sqlstate 'P0001' then
      return jsonb_build_object('writable', true);
    when sqlstate '25006' then
      return jsonb_build_object(
        'writable', false,
        'read_only', true,
        'code', '25006',
        'reason', 'read_only_sql_transaction'
      );
    when others then
      if lower(sqlerrm) like '%read-only%' or lower(sqlerrm) like '%read_only%' then
        return jsonb_build_object(
          'writable', false,
          'read_only', true,
          'code', sqlstate,
          'reason', sqlerrm
        );
      end if;
      return jsonb_build_object(
        'writable', false,
        'read_only', false,
        'code', sqlstate,
        'reason', sqlerrm
      );
  end;
end;
$$;

revoke all on function public.check_db_writable() from public;
grant execute on function public.check_db_writable() to anon, authenticated, service_role;

-- 7. Best-effort repair for manually created Supabase users missing identities or profiles
do $$
declare
  v_user record;
begin
  -- Backfill missing email identity rows in auth.identities so signInWithPassword succeeds
  begin
    insert into auth.identities (
      id,
      user_id,
      identity_data,
      provider,
      provider_id,
      last_sign_in_at,
      created_at,
      updated_at
    )
    select
      gen_random_uuid(),
      u.id,
      jsonb_build_object(
        'sub', u.id::text,
        'email', u.email,
        'email_verified', (u.email_confirmed_at is not null),
        'phone_verified', false
      ),
      'email',
      u.id::text,
      now(),
      coalesce(u.created_at, now()),
      now()
    from auth.users u
    where u.email is not null
      and u.encrypted_password is not null
      and not exists (
        select 1
        from auth.identities i
        where i.user_id = u.id
          and i.provider = 'email'
      );
  exception
    when others then
      null;
  end;

  -- Backfill missing public.profiles rows for any existing auth.users
  for v_user in
    select u.id, u.email
    from auth.users u
    where not exists (
      select 1 from public.profiles p where p.id = u.id
    )
  loop
    begin
      perform public.ensure_user_profile(v_user.id, v_user.email);
    exception
      when others then
        null;
    end;
  end loop;
end;
$$;
