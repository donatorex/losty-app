begin;

create extension if not exists pgtap with schema extensions;
grant usage on schema extensions to anon, authenticated;
grant execute on all functions in schema extensions to anon, authenticated;

select extensions.plan(19);

insert into auth.users (id, email)
values ('aaaaaaaa-0000-4000-8000-000000000001', 'owner@test.local')
on conflict (id) do nothing;

insert into public.profile_contacts (profile_id, phone, telegram)
values ('aaaaaaaa-0000-4000-8000-000000000001', '+77000000001', 'owner_tg');

set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-4000-8000-000000000001","role":"authenticated"}';
set local role authenticated;

select extensions.throws_ok(
  $sql$select public.create_post('{"kind":"lost","species":"cat","sex":"female","color_ids":[1],"event_at":"2026-11-20T10:00:00+05:00","lng":76.93,"lat":43.22,"media":[{"path":"a.jpg","mime":"image/jpeg","width":10,"height":10}]}'::jsonb)$sql$,
  '22023', null, 'lost without breed is rejected');

select extensions.throws_ok(
  $sql$select public.create_post('{"kind":"lost","species":"cat","breed_id":2,"color_ids":[1],"event_at":"2026-11-20T10:00:00+05:00","lng":76.93,"lat":43.22,"media":[{"path":"a.jpg","mime":"image/jpeg","width":10,"height":10}]}'::jsonb)$sql$,
  '22023', null, 'lost without sex is rejected');

select extensions.throws_ok(
  $sql$select public.create_post('{"kind":"lost","species":"cat","breed_id":2,"sex":"female","event_at":"2026-11-20T10:00:00+05:00","lng":76.93,"lat":43.22,"media":[{"path":"a.jpg","mime":"image/jpeg","width":10,"height":10}]}'::jsonb)$sql$,
  '22023', null, 'lost without color is rejected');

select extensions.throws_ok(
  $sql$select public.create_post('{"kind":"found","species":"dog","event_at":"2026-11-20T10:00:00+05:00","reward_kzt":5000,"lng":76.93,"lat":43.22,"media":[{"path":"a.jpg","mime":"image/jpeg","width":10,"height":10}]}'::jsonb)$sql$,
  '22023', null, 'reward is rejected for found');

select extensions.throws_ok(
  $sql$select public.create_post('{"kind":"found","species":"dog","event_at":"2026-11-20T10:00:00+05:00","lng":76.93,"lat":43.22,"media":[]}'::jsonb)$sql$,
  '22023', null, 'found without photos is rejected');

select extensions.throws_ok(
  $sql$select public.create_post('{"kind":"found","species":"dog","event_at":"2026-11-20T10:00:00+05:00","lng":76.93,"lat":43.22,"media":[{"path":"1.jpg","mime":"image/jpeg","width":10,"height":10},{"path":"2.jpg","mime":"image/jpeg","width":10,"height":10},{"path":"3.jpg","mime":"image/jpeg","width":10,"height":10},{"path":"4.jpg","mime":"image/jpeg","width":10,"height":10},{"path":"5.jpg","mime":"image/jpeg","width":10,"height":10},{"path":"6.jpg","mime":"image/jpeg","width":10,"height":10}]}'::jsonb)$sql$,
  '22023', null, 'more than 5 photos is rejected');

select extensions.throws_ok(
  $sql$select public.create_post('{"kind":"lost","species":"cat","breed_id":12,"sex":"female","color_ids":[1],"event_at":"2026-11-20T10:00:00+05:00","lng":76.93,"lat":43.22,"media":[{"path":"a.jpg","mime":"image/jpeg","width":10,"height":10}]}'::jsonb)$sql$,
  '22023', null, 'breed of another species is rejected');

select extensions.throws_ok(
  $sql$select public.create_post('{"kind":"found","species":"dog","event_at":"2026-11-20T10:00:00+05:00","lng":200,"lat":43.22,"media":[{"path":"a.jpg","mime":"image/jpeg","width":10,"height":10}]}'::jsonb)$sql$,
  '22023', null, 'coordinates out of range are rejected');

select extensions.throws_ok(
  $sql$select public.create_post('{"kind":"found","species":"dog","event_at":"2026-11-20T10:00:00+05:00","event_timezone":"Mars/Olympus","lng":76.93,"lat":43.22,"media":[{"path":"a.jpg","mime":"image/jpeg","width":10,"height":10}]}'::jsonb)$sql$,
  '22023', null, 'unknown timezone is rejected');

select extensions.throws_ok(
  $sql$select public.create_post('{"kind":"found","species":"dog","event_at":"2026-11-20T10:00:00+05:00","lng":76.93,"lat":43.22,"media":[{"path":"a.gif","mime":"image/gif","width":10,"height":10}]}'::jsonb)$sql$,
  '22023', null, 'unsupported media type is rejected');

select extensions.ok(
  public.create_post('{"kind":"lost","species":"cat","breed_id":2,"sex":"female","color_ids":[1,2],"event_at":"2026-11-20T10:00:00+05:00","lng":76.93,"lat":43.22,"media":[{"path":"posts/lost.jpg","mime":"image/jpeg","width":1000,"height":800}]}'::jsonb) is not null,
  'lost post is created'
);

select extensions.ok(
  public.create_post('{"kind":"found","species":"dog","event_at":"2026-11-21T12:30:00+05:00","lng":76.95,"lat":43.23,"media":[{"path":"posts/found.jpg","mime":"image/jpeg","width":1200,"height":900}]}'::jsonb) is not null,
  'found post is created'
);

reset role;

select extensions.is(
  (select round(st_distance(p.location_public, l.location))::int
   from public.posts p join public.post_locations l on l.post_id = p.id
   where p.kind = 'lost'),
  0,
  'lost public point equals exact point'
);

select extensions.is(
  (select count(*) from public.media m join public.posts p on p.id = m.post_id where p.kind = 'lost'),
  1::bigint,
  'media rows are stored for lost post'
);

select extensions.is(
  (select phone from public.post_contacts c join public.posts p on p.id = c.post_id where p.kind = 'lost'),
  '+77000000001',
  'contacts are snapshotted from profile'
);

select extensions.is(
  (select color_ids from public.posts where kind = 'lost'),
  array[1,2]::smallint[],
  'color ids are stored'
);

select extensions.ok(
  (select st_distance(p.location_public, l.location) between 100 and 300
   from public.posts p join public.post_locations l on l.post_id = p.id
   where p.kind = 'found'),
  'found public point is offset from exact point'
);

select extensions.ok(
  (select event_timezone = 'Asia/Almaty' and event_at is not null
   from public.posts where kind = 'found'),
  'event timestamp and timezone are stored'
);

select extensions.is(
  (select count(*) from public.posts), 2::bigint,
  'exactly two posts were created'
);

select * from extensions.finish();

rollback;
