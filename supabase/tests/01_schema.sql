begin;

create extension if not exists pgtap with schema extensions;
grant usage on schema extensions to anon, authenticated;
grant execute on all functions in schema extensions to anon, authenticated;

select extensions.plan(16);

select extensions.has_table('public', 'profiles', 'profiles exists');
select extensions.has_table('public', 'profile_contacts', 'profile_contacts exists');
select extensions.has_table('public', 'breeds', 'breeds exists');
select extensions.has_table('public', 'animal_colors', 'animal_colors exists');
select extensions.has_table('public', 'posts', 'posts exists');
select extensions.has_table('public', 'post_locations', 'post_locations exists');
select extensions.has_table('public', 'media', 'media exists');
select extensions.has_table('public', 'post_contacts', 'post_contacts exists');
select extensions.has_table('public', 'conversations', 'conversations exists');
select extensions.has_table('public', 'conversation_reads', 'reads exist');
select extensions.has_table('public', 'messages', 'messages exist');
select extensions.has_table('public', 'post_location_reveals', 'reveals exist');
select extensions.has_table('public', 'reports', 'reports exist');

select extensions.has_type('public', 'post_kind', 'post_kind enum exists');
select extensions.cmp_ok(
  (select count(*) from public.breeds), '>=', 20::bigint,
  'breed catalog seeded'
);
select extensions.cmp_ok(
  (select count(*) from public.animal_colors), '>=', 8::bigint,
  'color catalog seeded'
);

select * from extensions.finish();

rollback;
