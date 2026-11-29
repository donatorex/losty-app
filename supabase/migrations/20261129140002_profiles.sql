-- 0002: profiles and private contact defaults

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (display_name is null or char_length(display_name) between 1 and 60),
  avatar_media_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create table public.profile_contacts (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  phone text check (phone is null or char_length(phone) between 5 and 40),
  whatsapp text check (whatsapp is null or char_length(whatsapp) between 5 and 40),
  telegram text check (telegram is null or char_length(telegram) between 2 and 40),
  created_at timestamptz not null default now(),
  constraint profile_contacts_some_contact check (
    phone is not null or whatsapp is not null or telegram is not null
  )
);

alter table public.profile_contacts enable row level security;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id) values (new.id)
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
