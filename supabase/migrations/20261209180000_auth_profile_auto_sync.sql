-- ==============================================================================
-- Yemen Developers Community — Auth & Profile Auto-Sync Migration
-- Ensures every new user (Email signup, Google OAuth, GitHub OAuth) receives a
-- valid public.profiles record automatically on auth.users insert, even when
-- email confirmation is pending or service_role is deferred.
-- ==============================================================================

create or replace function public.handle_new_auth_user()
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
  v_email := coalesce(new.email, '');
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
          -- Never block auth.users signup due to profile naming collision
          exit;
        end if;
    end;
  end loop;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- Safe boolean username availability lookup (respects privacy of private profiles)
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
grant execute on function public.is_username_available(text) to anon, authenticated;
