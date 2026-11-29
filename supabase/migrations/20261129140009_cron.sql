-- 0009: scheduled cleanup of stale posts

create extension if not exists pg_cron;

do $$
begin
  perform cron.unschedule('expire-stale-posts');
exception
  when others then null;
end;
$$;

select cron.schedule(
  'expire-stale-posts',
  '0 3 * * *',
  $$select public.expire_stale_posts();$$
);
