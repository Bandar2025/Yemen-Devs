-- ==============================================================================
-- Yemen Developers Community — pgTAP RLS Tests (Section 3.5)
-- Run via: supabase test db
-- ==============================================================================

begin;
select plan(7);

-- Setup test users in auth.users and public.profiles (as postgres / service role)
insert into auth.users (id, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data, aud, role)
values
  ('11111111-1111-1111-1111-111111111111', 'public_user@yemendevs.test', 'hash', now(), now(), now(), '{}', '{}', 'authenticated', 'authenticated'),
  ('22222222-2222-2222-2222-222222222222', 'private_user@yemendevs.test', 'hash', now(), now(), now(), '{}', '{}', 'authenticated', 'authenticated'),
  ('33333333-3333-3333-3333-333333333333', 'admin_user@yemendevs.test', 'hash', now(), now(), now(), '{}', '{}', 'authenticated', 'authenticated');

insert into public.profiles (id, username, display_name, email, is_public, is_admin)
values
  ('11111111-1111-1111-1111-111111111111', 'public_dev', 'Public Dev', 'public_user@yemendevs.test', true, false),
  ('22222222-2222-2222-2222-222222222222', 'private_dev', 'Private Dev', 'private_user@yemendevs.test', false, false),
  ('33333333-3333-3333-3333-333333333333', 'admin_dev', 'Admin Dev', 'admin_user@yemendevs.test', true, true);

-- 1. anon cannot read private profile
set local role anon;
select is(
  (select count(*)::int from public.profiles where id = '22222222-2222-2222-2222-222222222222'),
  0,
  '1. anon cannot read profile where is_public = false'
);

-- 2. anon can read public profile
select is(
  (select count(*)::int from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  1,
  '2. anon can read profile where is_public = true'
);

-- Switch to authenticated non-owner (user 1)
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

-- 3. authenticated (non-owner) cannot update other profile
update public.profiles set display_name = 'Hacked' where id = '22222222-2222-2222-2222-222222222222';
reset role;
select is(
  (select display_name from public.profiles where id = '22222222-2222-2222-2222-222222222222'),
  'Private Dev',
  '3. authenticated non-owner cannot update another user profile'
);

-- 4. owner can update self profile
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
update public.profiles set bio = 'Updated bio' where id = '11111111-1111-1111-1111-111111111111';
select is(
  (select bio from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  'Updated bio',
  '4. owner can update their own profile'
);

-- 5. admin can read all profiles (including private)
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
select is(
  (select count(*)::int from public.profiles where id in ('11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', '33333333-3333-3333-3333-333333333333')),
  3,
  '5. admin can read all profiles including private ones'
);

-- 6. insert with different id than auth.uid() fails
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select throws_ok(
  $$insert into public.profiles (id, username, display_name, email) values ('44444444-4444-4444-4444-444444444444', 'spoof_dev', 'Spoof', 'spoof@yemendevs.test')$$,
  '42501',
  null,
  '6. insert with id != auth.uid() fails RLS check'
);

-- 7. delete fails always (soft delete policy)
delete from public.profiles where id = '11111111-1111-1111-1111-111111111111';
reset role;
select is(
  (select count(*)::int from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  1,
  '7. physical delete is always blocked by RLS'
);

select * from finish();
rollback;
