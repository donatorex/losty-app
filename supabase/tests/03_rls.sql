begin;

create extension if not exists pgtap with schema extensions;
grant usage on schema extensions to anon, authenticated;
grant execute on all functions in schema extensions to anon, authenticated;

select extensions.plan(12);

insert into auth.users (id, email) values
  ('bbbbbbbb-0000-4000-8000-000000000001', 'author@test.local'),
  ('bbbbbbbb-0000-4000-8000-000000000002', 'other@test.local')
on conflict (id) do nothing;

insert into public.profile_contacts (profile_id, phone)
values ('bbbbbbbb-0000-4000-8000-000000000001', '+77000000002')
on conflict (profile_id) do nothing;

set local request.jwt.claims = '{"sub":"bbbbbbbb-0000-4000-8000-000000000001","role":"authenticated"}';
set local role authenticated;

select public.create_post('{"kind":"lost","species":"cat","breed_id":2,"sex":"female","color_ids":[3],"event_at":"2026-11-20T10:00:00+05:00","lng":76.93,"lat":43.22,"media":[{"path":"posts/rls.jpg","mime":"image/jpeg","width":1000,"height":800}]}'::jsonb);

reset role;
set local request.jwt.claims = '{"role":"anon"}';
set local role anon;

select extensions.is(
  (select count(*) from public.posts where status = 'active'),
  1::bigint,
  'anon sees active posts'
);
select extensions.throws_ok(
  'select count(*) from public.post_contacts', '42501', null, 'anon cannot read contacts'
);
select extensions.throws_ok(
  'select count(*) from public.post_locations', '42501', null, 'anon cannot read exact locations'
);
select extensions.throws_ok(
  $sql$insert into public.posts (kind, author_id, species, event_at, location_public) values ('lost', 'bbbbbbbb-0000-4000-8000-000000000002', 'cat', now(), st_setsrid(st_makepoint(76.9,43.2),4326)::geography)$sql$,
  '42501', null, 'anon cannot insert posts directly'
);
select extensions.lives_ok(
  'select count(*) from public.posts_in_viewport(76.8,43.1,77.1,43.4)',
  'anon can query viewport'
);
select extensions.throws_ok(
  'select public.create_post(''{}''::jsonb)', '42501', null, 'anon cannot execute create_post'
);
select extensions.throws_ok(
  'select public.expire_stale_posts()', '42501', null, 'anon cannot execute expire_stale_posts'
);

reset role;
set local request.jwt.claims = '{"sub":"bbbbbbbb-0000-4000-8000-000000000002","role":"authenticated"}';
set local role authenticated;

select extensions.is(
  (select count(*) from public.posts where status = 'active'),
  1::bigint,
  'authenticated user sees active posts'
);
select extensions.is(
  (select count(*) from public.profiles where id = 'bbbbbbbb-0000-4000-8000-000000000001'),
  1::bigint,
  'public profile fields are readable'
);
select extensions.is(
  (select count(*) from public.profile_contacts where profile_id = 'bbbbbbbb-0000-4000-8000-000000000001'),
  0::bigint,
  'other profile contacts are hidden'
);

reset role;
set local request.jwt.claims = '{"sub":"bbbbbbbb-0000-4000-8000-000000000001","role":"authenticated"}';
set local role authenticated;
select public.remove_post((select id from public.posts where kind = 'lost'));
reset role;

set local request.jwt.claims = '{"sub":"bbbbbbbb-0000-4000-8000-000000000002","role":"authenticated"}';
set local role authenticated;
select extensions.is(
  (select count(*) from public.posts where kind = 'lost'),
  0::bigint,
  'removed post is hidden from others'
);

reset role;
set local request.jwt.claims = '{"sub":"bbbbbbbb-0000-4000-8000-000000000001","role":"authenticated"}';
set local role authenticated;
select extensions.is(
  (select count(*) from public.posts where kind = 'lost'),
  1::bigint,
  'author still sees removed post'
);

select * from extensions.finish();

rollback;
