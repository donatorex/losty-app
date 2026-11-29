-- 0003: posts, exact locations, media, contacts

set search_path = public, extensions;

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  kind public.post_kind not null,
  author_id uuid not null references public.profiles (id) on delete cascade,
  status public.post_status not null default 'active',
  species public.animal_species not null,
  breed_id smallint references public.breeds (id),
  sex public.animal_sex,
  color_ids smallint[] not null default '{}',
  event_at timestamptz not null,
  event_timezone text not null default 'Asia/Almaty',
  marks text,
  microchip text,
  description text,
  reward_kzt integer,
  location_public geography(Point, 4326) not null,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint posts_reward_only_lost check (reward_kzt is null or kind = 'lost'),
  constraint posts_reward_nonnegative check (reward_kzt is null or reward_kzt >= 0),
  constraint posts_color_ids_length check (cardinality(color_ids) between 0 and 3),
  constraint posts_lost_required check (
    kind <> 'lost'
    or (breed_id is not null and sex is not null and cardinality(color_ids) >= 1)
  ),
  constraint posts_description_length check (description is null or char_length(description) <= 2000),
  constraint posts_marks_length check (marks is null or char_length(marks) <= 500),
  constraint posts_microchip_length check (microchip is null or char_length(microchip) <= 40),
  constraint posts_event_timezone_format check (
    event_timezone ~ '^[A-Za-z0-9_+/-]{3,64}$'
  )
);

alter table public.posts enable row level security;

create index posts_location_public_gix on public.posts using gist (location_public);
create index posts_color_ids_gin on public.posts using gin (color_ids);
create index posts_feed_idx on public.posts (kind, species, status, created_at desc);
create index posts_active_idx on public.posts (created_at desc) where status = 'active';
create index posts_author_idx on public.posts (author_id, created_at desc);
create index posts_breed_idx on public.posts (breed_id);

create trigger posts_set_updated_at
  before update on public.posts
  for each row execute function public.set_updated_at();

create or replace function public.validate_post_references()
returns trigger
language plpgsql
set search_path = public, extensions
as $$
begin
  if new.breed_id is not null then
    if not exists (
      select 1 from public.breeds b
      where b.id = new.breed_id and b.species = new.species and b.is_active
    ) then
      raise exception 'breed does not match species or is inactive' using errcode = '22023';
    end if;
  end if;

  if cardinality(new.color_ids) > 0 then
    if (
      select count(*)
      from public.animal_colors c
      where c.id = any (new.color_ids) and c.is_active
    ) <> cardinality(new.color_ids) then
      raise exception 'invalid, inactive or duplicate color' using errcode = '22023';
    end if;
  end if;

  if not exists (select 1 from pg_timezone_names t where t.name = new.event_timezone) then
    raise exception 'invalid event_timezone' using errcode = '22023';
  end if;

  if new.event_at > now() + interval '1 day' then
    raise exception 'event_at cannot be in the future' using errcode = '22023';
  end if;

  return new;
end;
$$;

create trigger posts_validate_references
  before insert or update on public.posts
  for each row execute function public.validate_post_references();

-- Exact point is isolated from public tables: RLS cannot hide columns, so the
-- real location lives here and is reachable only via security definer RPCs.
create table public.post_locations (
  post_id uuid primary key references public.posts (id) on delete cascade,
  location geography(Point, 4326) not null,
  created_at timestamptz not null default now()
);

create index post_locations_gix on public.post_locations using gist (location);

alter table public.post_locations enable row level security;

create table public.media (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  storage_path text not null check (char_length(storage_path) between 1 and 200),
  mime text not null check (mime in ('image/jpeg', 'image/png', 'image/webp')),
  width integer not null check (width between 1 and 10000),
  height integer not null check (height between 1 and 10000),
  position smallint not null default 0 check (position between 0 and 4),
  created_at timestamptz not null default now(),
  unique (post_id, position)
);

create index media_post_idx on public.media (post_id, position);

alter table public.media enable row level security;

alter table public.profiles
  add constraint profiles_avatar_media_fk
  foreign key (avatar_media_id) references public.media (id) on delete set null;

create index profiles_avatar_idx on public.profiles (avatar_media_id);

create table public.post_contacts (
  post_id uuid primary key references public.posts (id) on delete cascade,
  phone text check (phone is null or char_length(phone) between 5 and 40),
  whatsapp text check (whatsapp is null or char_length(whatsapp) between 5 and 40),
  telegram text check (telegram is null or char_length(telegram) between 2 and 40),
  created_at timestamptz not null default now(),
  constraint post_contacts_some_contact check (
    phone is not null or whatsapp is not null or telegram is not null
  )
);

alter table public.post_contacts enable row level security;
