-- Catch-up: database updates that were never applied (38, 40, 42, 43, 48, 49, 50, 51, 53) plus the latest contacts search.
-- All or nothing: if one line fails, nothing changes.
begin;

-- ===== 0038-invite-count-and-lookup-limit.sql
-- 0038: two privacy fixes (9 Dec 2026). Safe to run more than once.
-- 1. An invite link no longer shows the inviter's trips (city and dates) to whoever opens it,
--    only how many trips are coming up. Cities and dates are seen once you are friends.
-- 2. Looking up names and photos from your phone contacts: at most 3 times a day (before: 10 an hour),
--    so nobody can use it to find out who owns a list of numbers.

-- ---------- 1. invite links: a count, never the trips ----------
create or replace function public.invite_plans(code text)
returns table (city text, a date, b date)
language sql stable security definer set search_path = public as $$
  select null::text, null::date, null::date where false;
$$;
grant execute on function public.invite_plans(text) to anon, authenticated;

create or replace function public.invite_plan_count(code text) returns int
language sql stable security definer set search_path = public as $$
  select least(count(*), 20)::int from trips t join profiles p on p.id = t.user_id
  where p.invite_code = code and not t.private and not t.close and not t.nowork
    and t.end_date >= current_date and t.start_date <= current_date + 183
    and not exists (select 1 from hidden_from h where h.owner = p.id and h.friend = auth.uid())
    and not exists (select 1 from blocks k where (k.blocker = p.id and k.blocked = auth.uid()) or (k.blocker = auth.uid() and k.blocked = p.id));
$$;
revoke execute on function public.invite_plan_count(text) from public;
grant execute on function public.invite_plan_count(text) to anon, authenticated;

-- ---------- 2. contacts lookup with names: 3 a day ----------
alter table public.lookup_log add column if not exists kind text not null default 'numbers';

create or replace function public.find_by_phones(nums text[])
returns table(id uuid, name text, username text, avatar_url text, status text)
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return; end if;
  if (select count(*) from lookup_log l where l.user_id = auth.uid() and l.kind = 'names' and l.at > now() - interval '1 day') >= 3 then return; end if;
  insert into lookup_log(user_id, kind) values (auth.uid(), 'names');
  delete from contact_keys where owner = auth.uid();
  insert into contact_keys(owner, k)
    select distinct auth.uid(), phone_key(n) from unnest(nums[1:1500]) n where phone_key(n) is not null
    on conflict do nothing;
  return query
  with mine as (
    select distinct right(regexp_replace(n, '\D', '', 'g'), 9) as k
    from unnest(nums[1:1500]) n
    where char_length(regexp_replace(n, '\D', '', 'g')) >= 8
  )
  select p.id, p.name, p.username::text, p.avatar_url,
    case
      when is_friend(p.id) then 'friend'
      when exists (select 1 from friend_requests r where r.from_user = auth.uid()
                   and r.to_email = (select lower(email) from auth.users where auth.users.id = p.id)) then 'sent'
      when exists (select 1 from friend_requests r where r.from_user = p.id
                   and r.to_email = lower(auth.jwt() ->> 'email')) then 'asked you'
      else 'none' end
  from profiles p join mine on mine.k = right(regexp_replace(p.phone, '\D', '', 'g'), 9)
  where p.id <> auth.uid()
    and char_length(regexp_replace(p.phone, '\D', '', 'g')) >= 8
    and not exists (select 1 from blocks b where (b.blocker = auth.uid() and b.blocked = p.id) or (b.blocker = p.id and b.blocked = auth.uid()))
  order by p.name
  limit 60;
end;
$$;
revoke execute on function public.find_by_phones(text[]) from public, anon;
grant execute on function public.find_by_phones(text[]) to authenticated;

-- ===== 0040-hide-from-my-calendar.sql
-- 0040: hide a friend from your own calendar only (9 Dec 2026). Safe to run more than once.
-- One way: they still see your plans and are not told. Kept in its own table so only you can read it.
create table if not exists public.calendar_hidden (
  owner uuid not null references public.profiles(id) on delete cascade,
  friend uuid not null references public.profiles(id) on delete cascade,
  primary key (owner, friend)
);
alter table public.calendar_hidden enable row level security;
drop policy if exists "my hidden" on public.calendar_hidden;
create policy "my hidden" on public.calendar_hidden for all using (owner = auth.uid()) with check (owner = auth.uid());
revoke all on public.calendar_hidden from anon;
grant select, insert, delete on public.calendar_hidden to authenticated;

-- ===== 0042-cancel-trip-invite.sql
-- 0042: take back a trip invite that is still waiting (9 Dec 2026). Safe to run more than once.
create or replace function public.cancel_trip_invite(t uuid, p uuid) returns void
language plpgsql security definer set search_path = public as $$
declare tr trips;
begin
  select * into tr from trips where id = t and user_id = auth.uid();
  if not found then raise exception 'not your trip'; end if;
  delete from trip_invites where trip_id = t and to_user = p and from_user = auth.uid() and status = 'pending';
  -- the alert about it goes too
  delete from notifications where user_id = p and created_at > now() - interval '60 days'
    and title = coalesce((select nullif(split_part(name, ' ', 1), '') from profiles where id = auth.uid()), 'A friend') || ' invites you to ' || tr.city;
end;
$$;
revoke execute on function public.cancel_trip_invite(uuid, uuid) from public, anon;
grant execute on function public.cancel_trip_invite(uuid, uuid) to authenticated;

-- ===== 0043-requested-ids-friends.sql
-- "X joined Overlap" in Activity: Add must turn into Sent both for people you already asked and for people who are already your friends
create or replace function public.requested_ids(ids uuid[]) returns setof uuid
language sql stable security definer set search_path = public as $$
  select u.id from auth.users u
  join friend_requests r on r.to_email = lower(u.email)
  where r.from_user = auth.uid() and u.id = any(ids[1:200])
  union
  select i from unnest(ids[1:200]) i
  where exists (select 1 from friendships f where f.user_a = least(auth.uid(), i) and f.user_b = greatest(auth.uid(), i));
$$;
revoke execute on function public.requested_ids(uuid[]) from public, anon;
grant execute on function public.requested_ids(uuid[]) to authenticated;

-- ===== 0048-bianca-auto-accept.sql
-- 0048: adding Bianca (the account that runs Overlap) makes you friends at once, so a new person
-- sees her friends in People you may know straight away. Only her account works like this.
-- Requests already waiting for her are accepted now.

create or replace function public.request_user(other uuid) returns text
language plpgsql security definer set search_path = public as $$
declare em text;
begin
  if auth.uid() is null or other is null or other = auth.uid() then raise exception 'invalid'; end if;
  if is_friend(other) then return 'friend'; end if;
  if other = (select value::uuid from app_private where key = 'admin')
     and not exists (select 1 from blocks b where (b.blocker = other and b.blocked = auth.uid()) or (b.blocker = auth.uid() and b.blocked = other)) then
    perform make_friends(other); return 'friend';
  end if;
  if exists (select 1 from friend_requests where from_user = other and to_email = lower(auth.jwt() ->> 'email')
             and not via_link and not from_link) then
    perform make_friends(other); return 'friend';
  end if;
  if (select count(*) from friend_requests where from_user = auth.uid() and not via_link and not from_link) >= 100 then raise exception 'too many'; end if;
  select lower(email) into em from auth.users where id = other;
  insert into friend_requests(from_user, to_email) values (auth.uid(), em)
  on conflict (from_user, to_email) do update set via_link = false, from_link = false, created_at = now();
  return 'sent';
end;
$$;
revoke execute on function public.request_user(uuid) from public, anon;
grant execute on function public.request_user(uuid) to authenticated;

-- requests already waiting for Bianca become friendships
with admin as (select value::uuid as id from app_private where key = 'admin'),
     em as (select lower(u.email) as e from auth.users u, admin where u.id = admin.id),
     w as (select r.id, r.from_user from friend_requests r, em where r.to_email = em.e and not r.via_link and not r.from_link)
insert into friendships(user_a, user_b)
select least(w.from_user, admin.id), greatest(w.from_user, admin.id) from w, admin
where w.from_user <> admin.id
on conflict do nothing;

with admin as (select value::uuid as id from app_private where key = 'admin'),
     em as (select lower(u.email) as e from auth.users u, admin where u.id = admin.id)
delete from friend_requests r using em where r.to_email = em.e and not r.via_link and not r.from_link;

-- ===== 0049-undo-takes-back-overlap-alerts.sql
-- 0049: a trip added and then undone (or deleted) takes back its overlap alerts.
-- 1. Overlap alerts wait 3 minutes before reaching the phone, so Undo is in time.
-- 2. Deleting a trip removes the overlap alerts it caused, for you and for your friends,
--    and forgets them as "already told", so a real trip there later is announced again.
-- Safe to run more than once.

create or replace function public.forget_overlaps(u uuid, d0 date, d1 date) returns void
language plpgsql security definer set search_path = public as $$
declare nm text := first_name(u); n record; ns text[]; c text;
begin
  -- your own alerts about this trip
  delete from notifications
   where user_id = u and kind = 'overlaps' and grp is not null
     and created_at > now() - interval '2 days'
     and right(grp, 10) between d0::text and d1::text;
  -- your friends' alerts about you: take your name out, or the whole alert if you were the only one
  for n in select id, names, title, body, grp from notifications
            where user_id <> u and kind = 'overlaps' and grp is not null
              and created_at > now() - interval '2 days'
              and right(grp, 10) between d0::text and d1::text
              and (from_user = u or nm = any(coalesce(names, '{}'))) loop
    ns := array_remove(coalesce(n.names, '{}'), nm);
    if coalesce(array_length(ns, 1), 0) = 0 then
      delete from notifications where id = n.id;
    else
      c := split_part(n.body, ' in ', 2);
      update notifications
         set names = ns,
             title = 'You overlap with ' || join_names(ns),
             body = case when array_length(ns, 1) = 1
                         then 'You and ' || ns[1] || ' will both be in ' || c
                         else n.body end
       where id = n.id;
    end if;
  end loop;
  delete from overlap_seen
   where (user_id = u or friend_id = u) and first_day between d0 and d1;
end;
$$;
revoke execute on function public.forget_overlaps(uuid, date, date) from public, anon, authenticated;

create or replace function public.on_trip_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    perform forget_overlaps(old.user_id, old.start_date, old.end_date);
  end if;
  if tg_op in ('UPDATE', 'DELETE') then
    perform scan_user(old.user_id, old.start_date, old.end_date);
  end if;
  if tg_op in ('INSERT', 'UPDATE') then
    perform scan_user(new.user_id, new.start_date, new.end_date);
  end if;
  return null;
end;
$$;

-- sending: overlap alerts wait 3 minutes, so an Undo can still take them back
create or replace function public.send_pushes() returns void
language plpgsql security definer set search_path = public as $$
declare ids bigint[]; msgs jsonb;
begin
  update notifications set sent_at = now() where sent_at is null and created_at < now() - interval '1 day';
  select array_agg(id) into ids from (
    select id from notifications
     where sent_at is null
       and (coalesce(kind, 'other') <> 'overlaps' or created_at < now() - interval '3 minutes')
     order by id limit 30) x;
  if ids is null then return; end if;
  select jsonb_agg(jsonb_build_object('to', s.endpoint, 'title', n.title, 'body', n.body, 'sound', 'default',
           'data', jsonb_build_object('url', n.url)))
    into msgs
    from notifications n
    join push_subscriptions s on s.user_id = n.user_id and s.endpoint like 'ExponentPushToken%'
    join profiles p on p.id = n.user_id
   where n.id = any(ids) and not (coalesce(n.kind, 'other') = any(p.alerts_off));
  update notifications set sent_at = now() where id = any(ids);
  if msgs is not null then
    perform net.http_post(url := 'https://exp.host/--/api/v2/push/send', body := msgs,
      headers := '{"Content-Type":"application/json","Accept":"application/json"}'::jsonb);
  end if;
end $$;
revoke execute on function public.send_pushes() from public, anon, authenticated;

-- ===== 0050-admin-weekly.sql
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

-- ===== 0051-read-all-contacts.sql
-- 0051: contacts are read in full: up to 10000 numbers, not 1500, so nobody is missed in a big address book.
-- Safe to run more than once.

create or replace function public.find_by_phones(nums text[])
returns table(id uuid, name text, username text, avatar_url text, status text)
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return; end if;
  if not coalesce((select contacts_sync from profiles where id = auth.uid()), true) then return; end if;
  if (select count(*) from lookup_log l where l.user_id = auth.uid() and l.kind = 'names' and l.at > now() - interval '1 day') >= 3 then return; end if;
  insert into lookup_log(user_id, kind) values (auth.uid(), 'names');
  delete from contact_keys where owner = auth.uid();
  insert into contact_keys(owner, k)
    select distinct auth.uid(), phone_key(n) from unnest(nums[1:10000]) n where phone_key(n) is not null
    on conflict do nothing;
  return query
  with mine as (
    select distinct right(regexp_replace(n, '\D', '', 'g'), 9) as k
    from unnest(nums[1:10000]) n
    where char_length(regexp_replace(n, '\D', '', 'g')) >= 8
  )
  select p.id, p.name, p.username::text, case when p.photo_public or is_friend(p.id) then p.avatar_url end,
    case
      when is_friend(p.id) then 'friend'
      when exists (select 1 from friend_requests r where r.from_user = auth.uid()
                   and r.to_email = (select lower(email) from auth.users where auth.users.id = p.id)) then 'sent'
      when exists (select 1 from friend_requests r where r.from_user = p.id
                   and r.to_email = lower(auth.jwt() ->> 'email')) then 'asked you'
      else 'none' end
  from profiles p join mine on mine.k = right(regexp_replace(p.phone, '\D', '', 'g'), 9)
  where p.id <> auth.uid() and p.contact_findable
    and char_length(regexp_replace(p.phone, '\D', '', 'g')) >= 8
    and not exists (select 1 from blocks b where (b.blocker = auth.uid() and b.blocked = p.id) or (b.blocker = p.id and b.blocked = auth.uid()))
  order by p.name
  limit 60;
end;
$$;
revoke execute on function public.find_by_phones(text[]) from public, anon;
grant execute on function public.find_by_phones(text[]) to authenticated;

create or replace function public.numbers_on_overlap(nums text[]) returns setof text
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return; end if;
  if (select count(*) from lookup_log l where l.user_id = auth.uid() and l.at > now() - interval '1 hour') >= 10 then return; end if;
  insert into lookup_log(user_id) values (auth.uid());
  insert into contact_keys(owner, k)
    select distinct auth.uid(), phone_key(n) from unnest(nums[1:10000]) n where phone_key(n) is not null
    on conflict do nothing;
  return query
  select distinct n from unnest(nums[1:10000]) n
  where char_length(regexp_replace(n, '\D', '', 'g')) >= 8
    and exists (select 1 from profiles p
                where char_length(regexp_replace(p.phone, '\D', '', 'g')) >= 8
                  and right(regexp_replace(p.phone, '\D', '', 'g'), 9) = right(regexp_replace(n, '\D', '', 'g'), 9));
end;
$$;

revoke execute on function public.numbers_on_overlap(text[]) from public, anon;
grant execute on function public.numbers_on_overlap(text[]) to authenticated;

-- ===== 0053-delete-my-notifications.sql
-- Update 53: you can delete lines from your bell (swipe left in Activity). Safe to run more than once.
drop policy if exists "delete my notifications" on public.notifications;
create policy "delete my notifications" on public.notifications for delete using (user_id = auth.uid());
grant delete on public.notifications to authenticated;

-- ===== 0056-contacts-always-search.sql
-- 0056: friends from contacts: the search always runs, even if saving contact codes fails.
create or replace function public.find_by_phones(nums text[])
returns table(id uuid, name text, username text, avatar_url text, status text)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
begin
  if auth.uid() is null then return; end if;
  if not coalesce((select pr.contacts_sync from profiles pr where pr.id = auth.uid()), true) then return; end if;
  -- the daily limit and the saved contact codes never stop the search itself
  begin
    if (select count(*) from lookup_log l where l.user_id = auth.uid() and l.kind = 'names' and l.at > now() - interval '1 day') >= 3 then return; end if;
    insert into lookup_log(user_id, kind) values (auth.uid(), 'names');
  exception when others then null; end;
  begin
    delete from contact_keys where owner = auth.uid();
    insert into contact_keys(owner, k)
      select distinct auth.uid(), phone_key(n) from unnest(nums[1:10000]) n where phone_key(n) is not null
      on conflict do nothing;
  exception when others then null; end;
  return query
  with mine as (
    select distinct right(regexp_replace(n, '\D', '', 'g'), 9) as k
    from unnest(nums[1:10000]) n
    where char_length(regexp_replace(n, '\D', '', 'g')) >= 8
  )
  select p.id, p.name, p.username::text, case when p.photo_public or is_friend(p.id) then p.avatar_url end,
    case
      when is_friend(p.id) then 'friend'
      when exists (select 1 from friend_requests r where r.from_user = auth.uid()
                   and r.to_email = (select lower(email) from auth.users where auth.users.id = p.id)) then 'sent'
      when exists (select 1 from friend_requests r where r.from_user = p.id
                   and r.to_email = lower(auth.jwt() ->> 'email')) then 'asked you'
      else 'none' end
  from profiles p join mine on mine.k = right(regexp_replace(p.phone, '\D', '', 'g'), 9)
  where p.id <> auth.uid() and p.contact_findable
    and char_length(regexp_replace(p.phone, '\D', '', 'g')) >= 8
    and not exists (select 1 from blocks b where (b.blocker = auth.uid() and b.blocked = p.id) or (b.blocker = p.id and b.blocked = auth.uid()))
  order by p.name
  limit 60;
end;
$$;
revoke execute on function public.find_by_phones(text[]) from public, anon;
grant execute on function public.find_by_phones(text[]) to authenticated;

create table if not exists public.applied_updates (name text primary key, applied_at timestamptz not null default now());
alter table public.applied_updates enable row level security;
insert into public.applied_updates(name) select unnest(array['0038-invite-count-and-lookup-limit.sql','0040-hide-from-my-calendar.sql','0042-cancel-trip-invite.sql','0043-requested-ids-friends.sql','0048-bianca-auto-accept.sql','0049-undo-takes-back-overlap-alerts.sql','0050-admin-weekly.sql','0051-read-all-contacts.sql','0053-delete-my-notifications.sql','0056-contacts-always-search.sql','0052-make-sure-lookup-log.sql','0054-contacts-ambiguous-id.sql','0055-contacts-use-columns.sql']) on conflict do nothing;
commit;
select 'Catch-up done' as result;