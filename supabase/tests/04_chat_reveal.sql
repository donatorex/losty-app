begin;

create extension if not exists pgtap with schema extensions;
grant usage on schema extensions to anon, authenticated;
grant execute on all functions in schema extensions to anon, authenticated;

select extensions.plan(13);

insert into auth.users (id, email) values
  ('cccccccc-0000-4000-8000-000000000001', 'founder@test.local'),
  ('cccccccc-0000-4000-8000-000000000002', 'owner@test.local'),
  ('cccccccc-0000-4000-8000-000000000003', 'stranger@test.local')
on conflict (id) do nothing;

insert into public.profile_contacts (profile_id, phone, telegram)
values ('cccccccc-0000-4000-8000-000000000001', '+77000000003', 'founder_tg')
on conflict (profile_id) do nothing;

set local request.jwt.claims = '{"sub":"cccccccc-0000-4000-8000-000000000001","role":"authenticated"}';
set local role authenticated;
select public.create_post('{"kind":"found","species":"dog","event_at":"2026-11-21T12:30:00+05:00","lng":76.95,"lat":43.23,"media":[{"path":"posts/chat.jpg","mime":"image/jpeg","width":1200,"height":900}]}'::jsonb);
reset role;

create temporary table ctx on commit drop as
select
  (select id from public.posts where kind = 'found' and author_id = 'cccccccc-0000-4000-8000-000000000001') as post_id,
  'cccccccc-0000-4000-8000-000000000001'::uuid as author_id,
  'cccccccc-0000-4000-8000-000000000002'::uuid as owner_id,
  'cccccccc-0000-4000-8000-000000000003'::uuid as stranger_id,
  null::uuid as conversation_id;

grant select, update on ctx to authenticated;

set local request.jwt.claims = '{"sub":"cccccccc-0000-4000-8000-000000000002","role":"authenticated"}';
set local role authenticated;

update ctx set conversation_id = public.start_conversation(post_id);

select extensions.ok(
  (select conversation_id from ctx) is not null,
  'initiator can start a conversation'
);
select extensions.is(
  public.start_conversation((select post_id from ctx))::text,
  (select conversation_id::text from ctx),
  'second call returns the same conversation'
);
select extensions.lives_ok(
  format('insert into public.messages (conversation_id, sender_id, body) values (%L, %L, %L)',
    (select conversation_id from ctx), (select owner_id from ctx), 'Здравствуйте, это ваш пёс?'),
  'participant can send a message'
);
select extensions.throws_ok(
  format('insert into public.messages (conversation_id, sender_id, body) values (%L, %L, %L)',
    (select conversation_id from ctx), (select stranger_id from ctx), 'спам'),
  '42501', null, 'stranger cannot send a message'
);
select extensions.throws_ok(
  format('select public.reveal_location(%L, %L)',
    (select post_id from ctx), (select conversation_id from ctx)),
  '42501', null, 'initiator cannot reveal the exact location'
);
select extensions.is(
  (select count(*) from public.post_location_reveals), 0::bigint,
  'no reveals before author action'
);
select extensions.is(
  (select count(*) from public.get_post_contacts((select post_id from ctx))),
  1::bigint,
  'contacts are available via RPC for active post'
);

reset role;
set local request.jwt.claims = '{"sub":"cccccccc-0000-4000-8000-000000000001","role":"authenticated"}';
set local role authenticated;

select extensions.throws_ok(
  format('select public.start_conversation(%L)', (select post_id from ctx)),
  '22023', null, 'author cannot start a conversation on own post'
);
select extensions.lives_ok(
  format('select public.reveal_location(%L, %L)',
    (select post_id from ctx), (select conversation_id from ctx)),
  'author reveals the exact location'
);

reset role;
set local request.jwt.claims = '{"sub":"cccccccc-0000-4000-8000-000000000002","role":"authenticated"}';
set local role authenticated;

select extensions.is(
  (select count(*) from public.get_post_exact_location((select post_id from ctx))),
  1::bigint,
  'recipient sees the exact location'
);
select extensions.is(
  (select count(*) from public.post_location_reveals),
  1::bigint,
  'recipient sees the reveal record'
);

reset role;
set local request.jwt.claims = '{"sub":"cccccccc-0000-4000-8000-000000000003","role":"authenticated"}';
set local role authenticated;

select extensions.throws_ok(
  format('select count(*) from public.get_post_exact_location(%L)', (select post_id from ctx)),
  '42501', null, 'stranger cannot read the exact location'
);

reset role;
set local request.jwt.claims = '{"sub":"cccccccc-0000-4000-8000-000000000001","role":"authenticated"}';
set local role authenticated;
select public.remove_post((select post_id from ctx));
reset role;

set local request.jwt.claims = '{"sub":"cccccccc-0000-4000-8000-000000000003","role":"authenticated"}';
set local role authenticated;
select extensions.throws_ok(
  format('select count(*) from public.get_post_contacts(%L)', (select post_id from ctx)),
  '42501', null, 'contacts of a removed post are hidden'
);

select * from extensions.finish();

rollback;
