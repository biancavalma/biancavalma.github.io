-- 0050: for the person who runs Overlap only.
-- 1. The usage list also says how many trips each person added in the last 7 days.
-- 2. Every Monday morning one alert to the admin: who added trips this week, and how many have a trip coming up.
-- Names and counts only, never cities or dates. Safe to run more than once.

drop function if exists public.admin_usage();
create or replace function public.admin_usage()
returns table(name text, days_ago int, trips int, upcoming int, friends int, added_7d int)
language plpgsql stable security definer set search_path = public, auth as $$
declare admin uuid;
begin
  select value::uuid into admin from app_private where key = 'admin';
  if admin is null or auth.uid() is distinct from admin then return; end if;
  return query
  select p.name::text,
    (current_date - greatest(u.last_sign_in_at,(select max(coalesce(s.refreshed_at,s.updated_at)) from auth.sessions s where s.user_id=u.id))::date)::int,
    (select count(*) from trips t where t.user_id=p.id)::int,
    (select count(*) from trips t where t.user_id=p.id and t.end_date>=current_date)::int,
    (select count(*) from friendships f where p.id in (f.user_a,f.user_b))::int,
    (select count(*) from trips t where t.user_id=p.id and t.created_at > now() - interval '7 days')::int
  from profiles p join auth.users u on u.id=p.id
  order by 2 nulls last, 1;
end $$;
revoke execute on function public.admin_usage() from public, anon;
grant execute on function public.admin_usage() to authenticated;

create or replace function public.queue_admin_weekly() returns void
language plpgsql security definer set search_path = public as $$
declare admin uuid; who text[]; nt int; np int; up int; tot int;
begin
  select value::uuid into admin from app_private where key = 'admin';
  if admin is null then return; end if;
  select array_agg(first_name(x.user_id) order by x.n desc), coalesce(sum(x.n), 0), count(*)
    into who, nt, np
    from (select user_id, count(*) n from trips
           where created_at > now() - interval '7 days' and user_id <> admin group by user_id) x;
  select count(*) filter (where exists (select 1 from trips t where t.user_id = p.id and t.end_date >= current_date)), count(*)
    into up, tot from profiles p where p.id <> admin;
  insert into notifications(user_id, title, body, url, kind)
  values (admin, 'Overlap this week',
    case when np = 0 then 'Nobody added a trip this week.'
         else np || (case when np = 1 then ' person' else ' people' end) || ' added ' || nt || (case when nt = 1 then ' trip' else ' trips' end) || ': ' || join_names(who) || '.' end
    || ' ' || up || ' of ' || tot || ' have a trip coming up.',
    '/', 'other');
end $$;
revoke execute on function public.queue_admin_weekly() from public, anon, authenticated;

select cron.unschedule('overlap-admin-weekly') where exists (select 1 from cron.job where jobname = 'overlap-admin-weekly');
-- Mondays 08:41 Zurich time (07:41 UTC in winter)
select cron.schedule('overlap-admin-weekly', '41 7 * * 1', $$select public.queue_admin_weekly()$$);

select 'Update 50 done' as result;
