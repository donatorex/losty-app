-- 0010: tighten input length limits and trim legacy values

set search_path = public, extensions;

-- Trim existing values first, across all rows (including resolved/removed).
-- NULL values are left untouched.

update public.posts
set marks = left(marks, 100)
where marks is not null and char_length(marks) > 100;

update public.posts
set description = left(description, 500)
where description is not null and char_length(description) > 500;

update public.profile_contacts
set telegram = left(telegram, 32)
where telegram is not null and char_length(telegram) > 32;

update public.post_contacts
set telegram = left(telegram, 32)
where telegram is not null and char_length(telegram) > 32;

-- Then tighten CHECK constraints.

alter table public.posts
  drop constraint posts_description_length,
  add constraint posts_description_length
    check (description is null or char_length(description) <= 500);

alter table public.posts
  drop constraint posts_marks_length,
  add constraint posts_marks_length
    check (marks is null or char_length(marks) <= 100);

alter table public.profile_contacts
  drop constraint profile_contacts_telegram_check,
  add constraint profile_contacts_telegram_check
    check (telegram is null or char_length(telegram) between 2 and 32);

alter table public.post_contacts
  drop constraint post_contacts_telegram_check,
  add constraint post_contacts_telegram_check
    check (telegram is null or char_length(telegram) between 2 and 32);
