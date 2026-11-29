-- 0006: RLS policies, explicit grants, deny-by-default for future objects

-- Existing objects: start from zero for client roles.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from anon, authenticated, public;

grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

alter default privileges for role postgres in schema public
  grant all on tables to service_role;
alter default privileges for role postgres in schema public
  grant all on sequences to service_role;
alter default privileges for role postgres in schema public
  grant execute on functions to service_role;

-- Future objects: do not auto-expose to client roles.
alter default privileges for role postgres in schema public
  revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public
  revoke execute on functions from anon, authenticated, public;

grant select on public.breeds to anon, authenticated;
grant select on public.animal_colors to anon, authenticated;

grant select on public.profiles to anon, authenticated;
grant update (display_name, avatar_media_id) on public.profiles to authenticated;

grant select, insert, update on public.profile_contacts to authenticated;

grant select on public.posts to anon, authenticated;
grant select on public.media to anon, authenticated;

grant select on public.conversations to authenticated;
grant select, insert, update on public.conversation_reads to authenticated;
grant select, insert on public.messages to authenticated;
grant select on public.post_location_reveals to authenticated;
grant insert on public.reports to authenticated;

-- profiles --------------------------------------------------------------------
create policy "profiles select public"
  on public.profiles for select
  to anon, authenticated
  using (true);

create policy "profiles update own"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- profile_contacts ------------------------------------------------------------
create policy "profile_contacts select own"
  on public.profile_contacts for select
  to authenticated
  using (profile_id = (select auth.uid()));

create policy "profile_contacts insert own"
  on public.profile_contacts for insert
  to authenticated
  with check (profile_id = (select auth.uid()));

create policy "profile_contacts update own"
  on public.profile_contacts for update
  to authenticated
  using (profile_id = (select auth.uid()))
  with check (profile_id = (select auth.uid()));

-- posts -----------------------------------------------------------------------
create policy "posts select active for anon"
  on public.posts for select
  to anon
  using (status = 'active');

create policy "posts select active or own"
  on public.posts for select
  to authenticated
  using (status = 'active' or author_id = (select auth.uid()));

-- media -----------------------------------------------------------------------
create policy "media select for active posts"
  on public.media for select
  to anon
  using (exists (
    select 1 from public.posts p
    where p.id = media.post_id and p.status = 'active'
  ));

create policy "media select for active or own posts"
  on public.media for select
  to authenticated
  using (exists (
    select 1 from public.posts p
    where p.id = media.post_id and (p.status = 'active' or p.author_id = (select auth.uid()))
  ));

-- contacts are exposed only through get_post_contacts() -----------------------
create policy "post contacts deny read"
  on public.post_contacts for select
  to anon, authenticated
  using (false);

-- exact locations are never readable through the API -------------------------
create policy "post locations deny read"
  on public.post_locations for select
  to anon, authenticated
  using (false);

-- conversations ---------------------------------------------------------------
create policy "conversations select participants"
  on public.conversations for select
  to authenticated
  using (
    post_author_id = (select auth.uid())
    or initiator_id = (select auth.uid())
  );

create policy "reads select own"
  on public.conversation_reads for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "reads insert own"
  on public.conversation_reads for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and (c.post_author_id = (select auth.uid()) or c.initiator_id = (select auth.uid()))
    )
  );

create policy "reads update own"
  on public.conversation_reads for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- messages --------------------------------------------------------------------
create policy "messages select participants"
  on public.messages for select
  to authenticated
  using (exists (
    select 1 from public.conversations c
    where c.id = messages.conversation_id
      and (c.post_author_id = (select auth.uid()) or c.initiator_id = (select auth.uid()))
  ));

create policy "messages insert participants"
  on public.messages for insert
  to authenticated
  with check (
    sender_id = (select auth.uid())
    and exists (
      select 1 from public.conversations c
      where c.id = conversation_id
        and (c.post_author_id = (select auth.uid()) or c.initiator_id = (select auth.uid()))
    )
  );

-- reveals ---------------------------------------------------------------------
create policy "reveals select recipient or post author"
  on public.post_location_reveals for select
  to authenticated
  using (
    recipient_id = (select auth.uid())
    or exists (
      select 1 from public.conversations c
      where c.id = post_location_reveals.conversation_id
        and c.post_author_id = (select auth.uid())
    )
  );

-- reports ---------------------------------------------------------------------
create policy "reports insert own"
  on public.reports for insert
  to authenticated
  with check (reporter_id = (select auth.uid()));
