-- 0007: RPC functions (all writes go through security definer functions)

create or replace function public.create_post(payload jsonb)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_kind public.post_kind;
  v_species public.animal_species;
  v_sex public.animal_sex;
  v_breed smallint;
  v_color_ids smallint[];
  v_reward integer;
  v_event_at timestamptz;
  v_timezone text;
  v_lng double precision;
  v_lat double precision;
  v_location geography;
  v_public geography;
  v_min double precision;
  v_max double precision;
  v_post_id uuid;
  v_media jsonb := coalesce(payload -> 'media', '[]'::jsonb);
  v_media_count integer;
  v_item jsonb;
  v_path text;
  v_mime text;
  v_contacts jsonb;
  v_phone text;
  v_whatsapp text;
  v_telegram text;
begin
  if v_uid is null then
    raise exception 'authentication required' using errcode = '28000';
  end if;

  v_kind := (payload ->> 'kind')::public.post_kind;
  if v_kind is null then
    raise exception 'kind is required' using errcode = '22023';
  end if;

  v_species := (payload ->> 'species')::public.animal_species;
  if v_species is null then
    raise exception 'species is required' using errcode = '22023';
  end if;

  v_event_at := nullif(payload ->> 'event_at', '')::timestamptz;
  if v_event_at is null then
    raise exception 'event_at is required' using errcode = '22023';
  end if;
  if v_event_at > now() + interval '1 day' then
    raise exception 'event_at cannot be in the future' using errcode = '22023';
  end if;

  v_timezone := coalesce(nullif(payload ->> 'event_timezone', ''), 'Asia/Almaty');
  if not exists (select 1 from pg_timezone_names t where t.name = v_timezone) then
    raise exception 'invalid event_timezone' using errcode = '22023';
  end if;

  v_sex := nullif(payload ->> 'sex', '')::public.animal_sex;
  v_breed := nullif(payload ->> 'breed_id', '')::smallint;

  if payload ? 'color_ids' then
    select array_agg((value)::smallint order by ordinality)
      into v_color_ids
    from jsonb_array_elements_text(payload -> 'color_ids') with ordinality as t(value, ordinality)
    where nullif(btrim(value), '') is not null;
  end if;
  v_color_ids := coalesce(v_color_ids, '{}');

  if cardinality(v_color_ids) > 3 then
    raise exception 'at most 3 colors allowed' using errcode = '22023';
  end if;

  if cardinality(v_color_ids) > 0 and (
    select count(*) from public.animal_colors c
    where c.id = any (v_color_ids) and c.is_active
  ) <> cardinality(v_color_ids) then
    raise exception 'invalid, inactive or duplicate color' using errcode = '22023';
  end if;

  if v_breed is not null and not exists (
    select 1 from public.breeds b
    where b.id = v_breed and b.species = v_species and b.is_active
  ) then
    raise exception 'breed does not match species or is inactive' using errcode = '22023';
  end if;

  if v_kind = 'lost' then
    if v_breed is null then
      raise exception 'breed is required for lost posts' using errcode = '22023';
    end if;
    if v_sex is null then
      raise exception 'sex is required for lost posts' using errcode = '22023';
    end if;
    if cardinality(v_color_ids) = 0 then
      raise exception 'color is required for lost posts' using errcode = '22023';
    end if;
    v_reward := nullif(payload ->> 'reward_kzt', '')::integer;
  else
    if nullif(payload ->> 'reward_kzt', '') is not null then
      raise exception 'reward is not allowed for found posts' using errcode = '22023';
    end if;
    v_reward := null;
  end if;

  v_media_count := jsonb_array_length(v_media);
  if v_media_count < 1 or v_media_count > 5 then
    raise exception '1 to 5 photos are required' using errcode = '22023';
  end if;

  for v_index in 0 .. v_media_count - 1 loop
    v_item := v_media -> v_index;
    v_path := nullif(v_item ->> 'path', '');
    if v_path is null or char_length(v_path) > 200 or v_path !~ '^[A-Za-z0-9._/-]+$' then
      raise exception 'invalid media path' using errcode = '22023';
    end if;

    v_mime := coalesce(nullif(v_item ->> 'mime', ''), 'image/jpeg');
    if v_mime not in ('image/jpeg', 'image/png', 'image/webp') then
      raise exception 'unsupported media type' using errcode = '22023';
    end if;

    if (v_item ->> 'width') is null or (v_item ->> 'height') is null
       or (v_item ->> 'width')::integer not between 1 and 10000
       or (v_item ->> 'height')::integer not between 1 and 10000 then
      raise exception 'invalid media dimensions' using errcode = '22023';
    end if;
  end loop;

  if (select count(*) from public.posts
      where author_id = v_uid and created_at > now() - interval '24 hours') >= 10 then
    raise exception 'post rate limit exceeded' using errcode = '54000';
  end if;

  v_lng := (payload ->> 'lng')::double precision;
  v_lat := (payload ->> 'lat')::double precision;
  if v_lng is null or v_lat is null
     or v_lng not between -180 and 180
     or v_lat not between -90 and 90 then
    raise exception 'invalid coordinates' using errcode = '22023';
  end if;

  v_location := ST_SetSRID(ST_MakePoint(v_lng, v_lat), 4326)::geography;

  if v_kind = 'lost' then
    v_public := v_location;
  else
    if v_species = 'cat' then
      v_min := 50;
      v_max := 120;
    else
      v_min := 120;
      v_max := 250;
    end if;
    v_public := ST_Project(v_location, v_min + random() * (v_max - v_min), random() * 2 * pi());
  end if;

  insert into public.posts (
    kind, author_id, species, breed_id, sex, color_ids, event_at, event_timezone,
    marks, microchip, description, reward_kzt, location_public
  ) values (
    v_kind, v_uid, v_species, v_breed, v_sex, v_color_ids, v_event_at, v_timezone,
    nullif(payload ->> 'marks', ''), nullif(payload ->> 'microchip', ''),
    nullif(payload ->> 'description', ''), v_reward, v_public
  ) returning id into v_post_id;

  insert into public.post_locations (post_id, location) values (v_post_id, v_location);

  for v_index in 0 .. v_media_count - 1 loop
    v_item := v_media -> v_index;
    insert into public.media (post_id, storage_path, mime, width, height, position)
    values (
      v_post_id,
      v_item ->> 'path',
      coalesce(nullif(v_item ->> 'mime', ''), 'image/jpeg'),
      (v_item ->> 'width')::integer,
      (v_item ->> 'height')::integer,
      v_index
    );
  end loop;

  v_contacts := payload -> 'contacts';
  if v_contacts is null then
    select phone, whatsapp, telegram
      into v_phone, v_whatsapp, v_telegram
    from public.profile_contacts where profile_id = v_uid;
  else
    v_phone := nullif(btrim(v_contacts ->> 'phone'), '');
    v_whatsapp := nullif(btrim(v_contacts ->> 'whatsapp'), '');
    v_telegram := nullif(btrim(v_contacts ->> 'telegram'), '');
  end if;

  if v_phone is not null or v_whatsapp is not null or v_telegram is not null then
    insert into public.post_contacts (post_id, phone, whatsapp, telegram)
    values (v_post_id, v_phone, v_whatsapp, v_telegram);
  end if;

  return v_post_id;
end;
$$;

create or replace function public.resolve_post(p_post_id uuid)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'authentication required' using errcode = '28000';
  end if;

  update public.posts
  set status = 'resolved', resolved_at = now()
  where id = p_post_id and author_id = v_uid and status = 'active';

  if not found then
    raise exception 'post not found or not allowed' using errcode = '42501';
  end if;
end;
$$;

create or replace function public.remove_post(p_post_id uuid)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'authentication required' using errcode = '28000';
  end if;

  update public.posts
  set status = 'removed', deleted_at = now()
  where id = p_post_id and author_id = v_uid and status in ('active', 'resolved');

  if not found then
    raise exception 'post not found or not allowed' using errcode = '42501';
  end if;
end;
$$;

create or replace function public.start_conversation(p_post_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_author uuid;
  v_status public.post_status;
  v_conversation_id uuid;
begin
  if v_uid is null then
    raise exception 'authentication required' using errcode = '28000';
  end if;

  select author_id, status into v_author, v_status
  from public.posts where id = p_post_id;

  if not found then
    raise exception 'post not found' using errcode = '42501';
  end if;

  if v_status = 'removed' then
    raise exception 'post is removed' using errcode = '42501';
  end if;

  if v_author = v_uid then
    raise exception 'cannot start conversation with yourself' using errcode = '22023';
  end if;

  insert into public.conversations (post_id, post_author_id, initiator_id)
  values (p_post_id, v_author, v_uid)
  on conflict (post_id, initiator_id) do update set post_id = excluded.post_id
  returning id into v_conversation_id;

  return v_conversation_id;
end;
$$;

create or replace function public.reveal_location(p_post_id uuid, p_conversation_id uuid)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_author uuid;
  v_initiator uuid;
begin
  if v_uid is null then
    raise exception 'authentication required' using errcode = '28000';
  end if;

  select post_author_id, initiator_id into v_author, v_initiator
  from public.conversations
  where id = p_conversation_id and post_id = p_post_id;

  if not found then
    raise exception 'conversation not found' using errcode = '42501';
  end if;

  if v_author <> v_uid then
    raise exception 'only the post author can reveal the location' using errcode = '42501';
  end if;

  insert into public.post_location_reveals (post_id, recipient_id, conversation_id)
  values (p_post_id, v_initiator, p_conversation_id)
  on conflict (post_id, recipient_id) do nothing;
end;
$$;

create or replace function public.get_post_exact_location(p_post_id uuid)
returns table (lng double precision, lat double precision)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'authentication required' using errcode = '28000';
  end if;

  if not exists (select 1 from public.posts p where p.id = p_post_id and p.author_id = v_uid)
     and not exists (
       select 1 from public.post_location_reveals r
       where r.post_id = p_post_id and r.recipient_id = v_uid
     ) then
    raise exception 'location is not revealed' using errcode = '42501';
  end if;

  return query
    select ST_X(l.location::geometry), ST_Y(l.location::geometry)
    from public.post_locations l
    where l.post_id = p_post_id;
end;
$$;

create or replace function public.get_post_contacts(p_post_id uuid)
returns table (phone text, whatsapp text, telegram text)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_uid uuid := auth.uid();
  v_author uuid;
  v_status public.post_status;
begin
  if v_uid is null then
    raise exception 'authentication required' using errcode = '28000';
  end if;

  select author_id, status into v_author, v_status
  from public.posts where id = p_post_id;

  if not found then
    raise exception 'post not found' using errcode = '42501';
  end if;

  if v_status <> 'active' and v_author <> v_uid then
    raise exception 'post is not available' using errcode = '42501';
  end if;

  return query
    select c.phone, c.whatsapp, c.telegram
    from public.post_contacts c
    where c.post_id = p_post_id;
end;
$$;

create or replace function public.posts_in_viewport(
  p_min_lng double precision,
  p_min_lat double precision,
  p_max_lng double precision,
  p_max_lat double precision,
  p_kind public.post_kind default null,
  p_species public.animal_species default null,
  p_color_ids smallint[] default null,
  p_limit integer default 300
)
returns table (
  id uuid,
  kind public.post_kind,
  species public.animal_species,
  sex public.animal_sex,
  breed_id smallint,
  color_ids smallint[],
  status public.post_status,
  lng double precision,
  lat double precision,
  event_at timestamptz,
  created_at timestamptz,
  thumbnail_path text,
  photo_count integer
)
language plpgsql
stable
set search_path = public, extensions
as $$
begin
  if p_min_lng is null or p_min_lat is null or p_max_lng is null or p_max_lat is null
     or p_min_lng >= p_max_lng or p_min_lat >= p_max_lat
     or p_min_lng < -180 or p_max_lng > 180
     or p_min_lat < -90 or p_max_lat > 90 then
    raise exception 'invalid viewport' using errcode = '22023';
  end if;

  return query
  select
    p.id,
    p.kind,
    p.species,
    p.sex,
    p.breed_id,
    p.color_ids,
    p.status,
    ST_X(p.location_public::geometry) as lng,
    ST_Y(p.location_public::geometry) as lat,
    p.event_at,
    p.created_at,
    (select m.storage_path from public.media m where m.post_id = p.id order by m.position limit 1) as thumbnail_path,
    (select count(*)::integer from public.media m where m.post_id = p.id) as photo_count
  from public.posts p
  where p.status = 'active'
    and p.location_public && ST_MakeEnvelope(p_min_lng, p_min_lat, p_max_lng, p_max_lat, 4326)::geography
    and (p_kind is null or p.kind = p_kind)
    and (p_species is null or p.species = p_species)
    and (p_color_ids is null or cardinality(p_color_ids) = 0 or p.color_ids && p_color_ids)
  order by p.created_at desc
  limit least(greatest(coalesce(p_limit, 300), 1), 500);
end;
$$;

create or replace function public.posts_near(
  p_lng double precision,
  p_lat double precision,
  p_radius_m double precision,
  p_kind public.post_kind default null,
  p_species public.animal_species default null,
  p_color_ids smallint[] default null,
  p_limit integer default 300
)
returns table (
  id uuid,
  kind public.post_kind,
  species public.animal_species,
  sex public.animal_sex,
  breed_id smallint,
  color_ids smallint[],
  status public.post_status,
  lng double precision,
  lat double precision,
  distance_m double precision,
  event_at timestamptz,
  created_at timestamptz,
  thumbnail_path text,
  photo_count integer
)
language plpgsql
stable
set search_path = public, extensions
as $$
declare
  v_radius double precision;
begin
  if p_lng is null or p_lat is null
     or p_lng not between -180 and 180
     or p_lat not between -90 and 90 then
    raise exception 'invalid coordinates' using errcode = '22023';
  end if;

  v_radius := least(greatest(coalesce(p_radius_m, 1000), 1), 50000);

  return query
  with origin as (
    select ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography as point
  )
  select
    p.id,
    p.kind,
    p.species,
    p.sex,
    p.breed_id,
    p.color_ids,
    p.status,
    ST_X(p.location_public::geometry) as lng,
    ST_Y(p.location_public::geometry) as lat,
    ST_Distance(p.location_public, origin.point) as distance_m,
    p.event_at,
    p.created_at,
    (select m.storage_path from public.media m where m.post_id = p.id order by m.position limit 1) as thumbnail_path,
    (select count(*)::integer from public.media m where m.post_id = p.id) as photo_count
  from public.posts p, origin
  where p.status = 'active'
    and ST_DWithin(p.location_public, origin.point, v_radius)
    and (p_kind is null or p.kind = p_kind)
    and (p_species is null or p.species = p_species)
    and (p_color_ids is null or cardinality(p_color_ids) = 0 or p.color_ids && p_color_ids)
  order by distance_m asc
  limit least(greatest(coalesce(p_limit, 300), 1), 500);
end;
$$;

create or replace function public.expire_stale_posts()
returns integer
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_count integer;
begin
  update public.posts
  set status = 'removed', deleted_at = now()
  where status = 'active' and created_at < now() - interval '12 months';

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function public.create_post(jsonb) from public;
revoke all on function public.resolve_post(uuid) from public;
revoke all on function public.remove_post(uuid) from public;
revoke all on function public.start_conversation(uuid) from public;
revoke all on function public.reveal_location(uuid, uuid) from public;
revoke all on function public.get_post_exact_location(uuid) from public;
revoke all on function public.get_post_contacts(uuid) from public;
revoke all on function public.posts_in_viewport(double precision, double precision, double precision, double precision, public.post_kind, public.animal_species, smallint[], integer) from public;
revoke all on function public.posts_near(double precision, double precision, double precision, public.post_kind, public.animal_species, smallint[], integer) from public;
revoke all on function public.expire_stale_posts() from public;
revoke all on function public.validate_post_references() from public;

grant execute on function public.create_post(jsonb) to authenticated;
grant execute on function public.resolve_post(uuid) to authenticated;
grant execute on function public.remove_post(uuid) to authenticated;
grant execute on function public.start_conversation(uuid) to authenticated;
grant execute on function public.reveal_location(uuid, uuid) to authenticated;
grant execute on function public.get_post_exact_location(uuid) to authenticated;
grant execute on function public.get_post_contacts(uuid) to authenticated;
grant execute on function public.posts_in_viewport(double precision, double precision, double precision, double precision, public.post_kind, public.animal_species, smallint[], integer) to anon, authenticated;
grant execute on function public.posts_near(double precision, double precision, double precision, public.post_kind, public.animal_species, smallint[], integer) to anon, authenticated;
