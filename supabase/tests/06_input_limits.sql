begin;

create extension if not exists pgtap with schema extensions;
grant usage on schema extensions to anon, authenticated;

select extensions.plan(19);

insert into auth.users (id, email)
values ('eeeeeeee-0000-4000-8000-000000000001', 'limits@test.local')
on conflict (id) do nothing;

insert into public.profile_contacts (profile_id, phone, telegram)
values (
  'eeeeeeee-0000-4000-8000-000000000001',
  '+77000000004',
  repeat('t', 32)
);

insert into public.posts (
  id, kind, author_id, species, event_at, marks, location_public
)
values (
  'eeeeeeee-0000-4000-8000-000000000002',
  'found',
  'eeeeeeee-0000-4000-8000-000000000001',
  'dog',
  now(),
  repeat('a', 100),
  st_setsrid(st_makepoint(76.9, 43.2), 4326)::geography
);

insert into public.post_contacts (post_id, phone, telegram)
values (
  'eeeeeeee-0000-4000-8000-000000000002',
  '+77000000005',
  repeat('t', 32)
);

-- Valid boundaries pass.

select extensions.lives_ok(
  $sql$update public.posts
    set marks = repeat('a', 100)
    where id = 'eeeeeeee-0000-4000-8000-000000000002'$sql$,
  'posts.marks accepts 100 chars'
);

select extensions.lives_ok(
  $sql$update public.posts
    set description = repeat('b', 500)
    where id = 'eeeeeeee-0000-4000-8000-000000000002'$sql$,
  'posts.description accepts 500 chars'
);

select extensions.lives_ok(
  $sql$update public.profile_contacts
    set telegram = repeat('t', 32)
    where profile_id = 'eeeeeeee-0000-4000-8000-000000000001'$sql$,
  'profile_contacts.telegram accepts 32 chars'
);

select extensions.lives_ok(
  $sql$update public.post_contacts
    set telegram = repeat('t', 32)
    where post_id = 'eeeeeeee-0000-4000-8000-000000000002'$sql$,
  'post_contacts.telegram accepts 32 chars'
);

select extensions.lives_ok(
  $sql$update public.profile_contacts
    set telegram = repeat('t', 2)
    where profile_id = 'eeeeeeee-0000-4000-8000-000000000001'$sql$,
  'profile_contacts.telegram accepts 2 chars'
);

select extensions.lives_ok(
  $sql$update public.post_contacts
    set telegram = repeat('t', 2)
    where post_id = 'eeeeeeee-0000-4000-8000-000000000002'$sql$,
  'post_contacts.telegram accepts 2 chars'
);

-- Over-limit values are rejected by CHECK (23514).

select extensions.throws_ok(
  $sql$update public.posts
    set marks = repeat('a', 101)
    where id = 'eeeeeeee-0000-4000-8000-000000000002'$sql$,
  '23514', null, 'posts.marks rejects 101 chars'
);

select extensions.throws_ok(
  $sql$update public.posts
    set description = repeat('b', 501)
    where id = 'eeeeeeee-0000-4000-8000-000000000002'$sql$,
  '23514', null, 'posts.description rejects 501 chars'
);

select extensions.throws_ok(
  $sql$update public.profile_contacts
    set telegram = repeat('t', 33)
    where profile_id = 'eeeeeeee-0000-4000-8000-000000000001'$sql$,
  '23514', null, 'profile_contacts.telegram rejects 33 chars'
);

select extensions.throws_ok(
  $sql$update public.post_contacts
    set telegram = repeat('t', 33)
    where post_id = 'eeeeeeee-0000-4000-8000-000000000002'$sql$,
  '23514', null, 'post_contacts.telegram rejects 33 chars'
);

select extensions.throws_ok(
  $sql$update public.profile_contacts
    set telegram = 'x'
    where profile_id = 'eeeeeeee-0000-4000-8000-000000000001'$sql$,
  '23514', null, 'profile_contacts.telegram rejects 1 char'
);

select extensions.throws_ok(
  $sql$update public.post_contacts
    set telegram = 'x'
    where post_id = 'eeeeeeee-0000-4000-8000-000000000002'$sql$,
  '23514', null, 'post_contacts.telegram rejects 1 char'
);

-- create_post rejects over-limit values instead of truncating them.

set local request.jwt.claims = '{"sub":"eeeeeeee-0000-4000-8000-000000000001","role":"authenticated"}';
set local role authenticated;

select extensions.throws_ok(
  $sql$select public.create_post(
    jsonb_build_object(
      'kind', 'found',
      'species', 'dog',
      'event_at', now() - interval '1 hour',
      'lng', 76.93,
      'lat', 43.22,
      'marks', repeat('m', 101),
      'media', jsonb_build_array(
        jsonb_build_object('path', 'limit.jpg', 'mime', 'image/jpeg', 'width', 10, 'height', 10)
      )
    )
  )$sql$,
  '23514', null, 'create_post rejects marks over 100 chars'
);

select extensions.throws_ok(
  $sql$select public.create_post(
    jsonb_build_object(
      'kind', 'found',
      'species', 'dog',
      'event_at', now() - interval '1 hour',
      'lng', 76.93,
      'lat', 43.22,
      'description', repeat('d', 501),
      'media', jsonb_build_array(
        jsonb_build_object('path', 'limit.jpg', 'mime', 'image/jpeg', 'width', 10, 'height', 10)
      )
    )
  )$sql$,
  '23514', null, 'create_post rejects description over 500 chars'
);

select extensions.throws_ok(
  $sql$select public.create_post(
    jsonb_build_object(
      'kind', 'found',
      'species', 'dog',
      'event_at', now() - interval '1 hour',
      'lng', 76.93,
      'lat', 43.22,
      'contacts', jsonb_build_object('telegram', repeat('t', 33)),
      'media', jsonb_build_array(
        jsonb_build_object('path', 'limit.jpg', 'mime', 'image/jpeg', 'width', 10, 'height', 10)
      )
    )
  )$sql$,
  '23514', null, 'create_post rejects Telegram over 32 chars'
);

reset role;

-- NULL is still allowed.

select extensions.lives_ok(
  $sql$update public.posts
    set marks = null
    where id = 'eeeeeeee-0000-4000-8000-000000000002'$sql$,
  'posts.marks accepts NULL'
);

select extensions.lives_ok(
  $sql$update public.posts
    set description = null
    where id = 'eeeeeeee-0000-4000-8000-000000000002'$sql$,
  'posts.description accepts NULL'
);

select extensions.lives_ok(
  $sql$update public.profile_contacts
    set telegram = null
    where profile_id = 'eeeeeeee-0000-4000-8000-000000000001'$sql$,
  'profile_contacts.telegram accepts NULL'
);

select extensions.lives_ok(
  $sql$update public.post_contacts
    set telegram = null
    where post_id = 'eeeeeeee-0000-4000-8000-000000000002'$sql$,
  'post_contacts.telegram accepts NULL'
);

select * from extensions.finish();

rollback;
