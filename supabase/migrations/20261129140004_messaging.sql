-- 0004: direct messages and exact location reveals

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  post_author_id uuid not null references public.profiles (id) on delete cascade,
  initiator_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (post_id, initiator_id),
  constraint conversations_distinct_participants check (post_author_id <> initiator_id)
);

create index conversations_post_author_idx on public.conversations (post_author_id, created_at desc);
create index conversations_initiator_idx on public.conversations (initiator_id, created_at desc);

alter table public.conversations enable row level security;

create table public.conversation_reads (
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  last_read_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);

create index conversation_reads_user_idx on public.conversation_reads (user_id);

alter table public.conversation_reads enable row level security;

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index messages_conversation_idx on public.messages (conversation_id, created_at desc);
create index messages_sender_idx on public.messages (sender_id);

alter table public.messages enable row level security;

create table public.post_location_reveals (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (post_id, recipient_id)
);

create index reveals_recipient_idx on public.post_location_reveals (recipient_id, post_id);
create index reveals_conversation_idx on public.post_location_reveals (conversation_id);

alter table public.post_location_reveals enable row level security;
