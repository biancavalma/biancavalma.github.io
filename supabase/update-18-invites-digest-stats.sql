-- Update 18: invite links that carry your plans, a Sunday summary alert, and simple counts of what people do.

-- 1. Someone opening your invite link (no account yet) sees your next plans: city and dates only,
--    never private or Best friends trips, at most the next 6 months.
create or replace function public.invite_plans(code text)
returns table (city text, a date, b date)
language sql stable security definer set search_path = public as $$
  select t.city, t.start_date, t.end_date from trips t join profiles p on p.id = t.user_id
  where p.invite_code = code and not t.private and not t.close
    and t.end_date >= current_date and t.start_date <= current_date + 183
  order by t.start_date limit 8;
$$;
grant execute on function public.invite_plans(text) to anon, authenticated;

-- 2. Sunday summary: who is going where this week, and who you overlap with. Off in Settings.
alter table public.profiles add column if not exists digest boolean not null default true;
grant update (name, home, phone, username, avatar_url, digest) on public.profiles to authenticated;

create or replace function public.queue_digest() returns void
language plpgsql security definer set search_path = public as $$
declare u record; lines text; n int; ov int;
begin
  for u in select p.id from profiles p
           where p.digest and exists (select 1 from push_subscriptions s where s.user_id = p.id) loop
    -- friends' trips that start in the next 7 days, as they would see them in the app
    select count(*), string_agg(x.who || ' in ' || x.city, ', ' order by x.start_date)
      into n, lines
      from (select distinct on (t.user_id) first_name(t.user_id) as who, t.city, t.start_date
              from trips t join friendships f
                on (f.user_a = u.id and f.user_b = t.user_id) or (f.user_b = u.id and f.user_a = t.user_id)
             where t.start_date between current_date + 1 and current_date + 7
               and not t.private
               and (not t.close or exists (select 1 from close_friends c where c.owner = t.user_id and c.friend = u.id))
               and not exists (select 1 from hidden_from h where h.owner = t.user_id and h.friend = u.id)
             order by t.user_id, t.start_date) x;
    select count(*) into ov from overlap_seen o where o.user_id = u.id and o.first_day between current_date + 1 and current_date + 7;
    if coalesce(n, 0) = 0 and ov = 0 then continue; end if;
    insert into notifications(user_id, title, body, url)
    values (u.id, 'Your friends this week',
            case when ov > 0 then 'You overlap with ' || ov || case when ov = 1 then ' friend' else ' friends' end || ' this week. ' else '' end
            || coalesce(left(lines, 150) || '.', ''),
            '/');
  end loop;
end;
$$;
revoke execute on function public.queue_digest() from public, anon, authenticated;
select cron.unschedule(jobid) from cron.job where jobname = 'overlap-digest';
-- Sundays at 17:07 UTC (evening in Europe)
select cron.schedule('overlap-digest', '7 17 * * 0', $$select public.queue_digest()$$);

-- 3. Counts: how many overlaps people see, and how many of them lead to a message.
--    Only the kind of action and a number are kept, never what was written.
create table if not exists public.app_events (
  id bigint generated always as identity primary key,
  user_id uuid references public.profiles(id) on delete cascade default auth.uid(),
  kind text not null check (char_length(kind) <= 30),
  n int not null default 1,
  created_at timestamptz not null default now()
);
alter table public.app_events enable row level security;
drop policy if exists "log my events" on public.app_events;
create policy "log my events" on public.app_events for insert with check (user_id = auth.uid());

-- read it here in the SQL editor: select * from overlap_stats;
create or replace view public.overlap_stats as
  select date_trunc('week', created_at)::date as week,
         sum(n) filter (where kind = 'ov_count') as overlaps_seen,
         count(*) filter (where kind = 'ov_open') as overlaps_opened,
         count(*) filter (where kind = 'ov_msg') as messages_sent,
         count(*) filter (where kind = 'meet') as meetups_proposed,
         sum(n) filter (where kind = 'cal_import') as trips_from_calendar,
         count(*) filter (where kind = 'join_trip') as joined_from_invite,
         count(distinct user_id) as people
    from app_events group by 1 order by 1 desc;
revoke all on public.overlap_stats from public, anon, authenticated;

select 'Update 18 done' as result;
