begin;

create extension if not exists pgtap with schema extensions;
grant usage on schema extensions to anon, authenticated;
grant execute on all functions in schema extensions to anon, authenticated;

select extensions.plan(9);

insert into auth.users (id, email) values
  ('dddddddd-0000-4000-8000-000000000001', 'lifecycle@test.local'),
  ('dddddddd-0000-4000-8000-000000000002', 'other@test.local')
on conflict (id) do nothing;

create temporary table ctx (
  author_id uuid,
  post_id uuid
) on commit drop;

insert into ctx (author_id) values ('dddddddd-0000-4000-8000-000000000001');

grant select, update on ctx to authenticated;

set local request.jwt.claims = '{"sub":"dddddddd-0000-4000-8000-000000000001","role":"authenticated"}';
set local role authenticated;

update ctx set post_id = public.create_post('{"kind":"lost","species":"dog","breed_id":12,"sex":"male","color_ids":[1],"event_at":"2026-11-20T09:00:00+05:00","lng":76.90,"lat":43.25,"media":[{"path":"posts/life.jpg","mime":"image/jpeg","width":1000,"height":800}]}'::jsonb);

reset role;
set local request.jwt.claims = '{"sub":"dddddddd-0000-4000-8000-000000000002","role":"authenticated"}';
set local role authenticated;

select extensions.throws_ok(
  format('select public.resolve_post(%L)', (select post_id from ctx)),
  '42501', null, 'stranger cannot resolve the post'
);

reset role;
set local request.jwt.claims = '{"sub":"dddddddd-0000-4000-8000-000000000001","role":"authenticated"}';
set local role authenticated;

select extensions.lives_ok(
  format('select public.resolve_post(%L)', (select post_id from ctx)),
  'author resolves the post'
);
select extensions.ok(
  (select status = 'resolved' and resolved_at is not null from public.posts where id = (select post_id from ctx)),
  'post is resolved with timestamp'
);
select extensions.lives_ok(
  format('select public.remove_post(%L)', (select post_id from ctx)),
  'author removes the post'
);
select extensions.ok(
  (select status = 'removed' and deleted_at is not null from public.posts where id = (select post_id from ctx)),
  'post is removed with timestamp'
);
select extensions.lives_ok(
  format('select public.create_post(%L)',
    jsonb_build_object(
      'kind', 'found', 'species', 'cat', 'event_at', '2026-11-22T11:00:00+05:00',
      'lng', 76.92, 'lat', 43.24,
      'media', jsonb_build_array(jsonb_build_object('path', 'posts/old.jpg', 'mime', 'image/jpeg', 'width', 800, 'height', 600))
    )),
  'second post is created for expiry test'
);

reset role;

update public.posts
set created_at = now() - interval '13 months'
where id = (select id from public.posts where kind = 'found' and status = 'active' limit 1);

select extensions.ok(
  public.expire_stale_posts() >= 1,
  'stale posts are expired'
);
select extensions.ok(
  not exists (select 1 from public.posts where kind = 'found' and status = 'active'),
  'expired post is no longer active'
);

reset role;
set local request.jwt.claims = '{"role":"anon"}';
set local role anon;
select extensions.is(
  (select count(*) from public.posts where kind = 'found'),
  0::bigint,
  'anon does not see expired post'
);

select * from extensions.finish();

rollback;
