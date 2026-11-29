-- 0001: extensions, enums, reference data (breeds, colors)

create extension if not exists postgis with schema extensions;
create extension if not exists pgcrypto with schema extensions;

set search_path = public, extensions;

create type public.post_kind as enum ('lost', 'found');
create type public.post_status as enum ('active', 'resolved', 'removed');
create type public.animal_species as enum ('cat', 'dog');
create type public.animal_sex as enum ('male', 'female');
create type public.report_target as enum ('post', 'user', 'message');
create type public.report_reason as enum ('spam', 'abuse', 'wrong_info', 'other');
create type public.report_status as enum ('open', 'reviewed', 'dismissed');

create table public.breeds (
  id smallint generated always as identity primary key,
  species public.animal_species not null,
  name text not null check (char_length(name) between 1 and 80),
  is_mixed boolean not null default false,
  is_active boolean not null default true,
  sort smallint not null default 100,
  unique (species, name)
);

create table public.animal_colors (
  id smallint generated always as identity primary key,
  code text not null unique check (code ~ '^[a-z_]{2,32}$'),
  name text not null check (char_length(name) between 1 and 40),
  is_active boolean not null default true,
  sort smallint not null default 100
);

alter table public.breeds enable row level security;
alter table public.animal_colors enable row level security;

create policy "breeds readable by everyone"
  on public.breeds for select
  using (true);

create policy "colors readable by everyone"
  on public.animal_colors for select
  using (true);

grant select on public.breeds to anon, authenticated;
grant select on public.animal_colors to anon, authenticated;

insert into public.breeds (species, name, is_mixed, sort) values
  ('cat', 'Беспородная', true, 1),
  ('cat', 'Британская короткошёрстная', false, 10),
  ('cat', 'Шотландская вислоухая', false, 20),
  ('cat', 'Мейн-кун', false, 30),
  ('cat', 'Бенгальская', false, 40),
  ('cat', 'Сфинкс', false, 50),
  ('cat', 'Персидская', false, 60),
  ('cat', 'Сибирская', false, 70),
  ('cat', 'Абиссинская', false, 80),
  ('cat', 'Русская голубая', false, 90),
  ('cat', 'Другая', false, 200),
  ('dog', 'Дворняга', true, 1),
  ('dog', 'Лабрадор-ретривер', false, 10),
  ('dog', 'Немецкая овчарка', false, 20),
  ('dog', 'Хаски', false, 30),
  ('dog', 'Вельш-корги', false, 40),
  ('dog', 'Чихуахуа', false, 50),
  ('dog', 'Кокер-спаниель', false, 60),
  ('dog', 'Той-терьер', false, 70),
  ('dog', 'Мопс', false, 80),
  ('dog', 'Бигль', false, 90),
  ('dog', 'Шпиц', false, 100),
  ('dog', 'Другая', false, 200);

insert into public.animal_colors (code, name, sort) values
  ('black', 'Чёрный', 10),
  ('white', 'Белый', 20),
  ('gray', 'Серый', 30),
  ('red', 'Рыжий', 40),
  ('brown', 'Коричневый', 50),
  ('chocolate', 'Шоколадный', 60),
  ('beige', 'Бежевый', 70),
  ('fawn', 'Палевый', 80);
