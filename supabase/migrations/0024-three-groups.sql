-- 0024: three friend groups, Besties, Friends and Work.
-- Everyone you add is in Friends unless you move them. Each trip goes to Everyone, Friends (not Work),
-- Besties or Only me. Besties are the old close_friends list; Work is a new list; Friends is everyone else.
-- Safe to run more than once.

create table if not exists public.work_friends (
  owner uuid not null references public.profiles(id) on delete cascade,
  friend uuid not null references public.profiles(id) on delete cascade,
  primary key (owner, friend)
);
alter table public.work_friends enable row level security;
drop policy if exists "my work friends" on public.work_friends;
create policy "my work friends" on public.work_friends for all using (owner = auth.uid()) with check (owner = auth.uid() and is_friend(friend));

alter table public.trips add column if not exists nowork boolean not null default false;

create or replace function public.is_work_to(owner uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from work_friends w where w.owner = is_work_to.owner and w.friend = auth.uid());
$$;

-- put a friend in one group: 'best', 'friends' or 'work'
create or replace function public.set_group(f uuid, g text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not is_friend(f) then raise exception 'not a friend'; end if;
  delete from close_friends where owner = auth.uid() and friend = f;
  delete from work_friends where owner = auth.uid() and friend = f;
  if g = 'best' then insert into close_friends(owner, friend) values (auth.uid(), f);
  elsif g = 'work' then insert into work_friends(owner, friend) values (auth.uid(), f);
  end if;
end;
$$;
revoke execute on function public.set_group(uuid, text) from public, anon;
grant execute on function public.set_group(uuid, text) to authenticated;

-- accept a request straight into a group (Friends when nothing was chosen)
create or replace function public.accept_into(req uuid, g text) returns void
language plpgsql security definer set search_path = public as $$
declare who uuid;
begin
  select from_user into who from friend_requests
  where id = req and to_email = lower(auth.jwt() ->> 'email') and not via_link;
  if who is null then raise exception 'not found'; end if;
  perform make_friends(who);
  if g in ('best', 'work') then perform set_group(who, g); end if;
end;
$$;
revoke execute on function public.accept_into(uuid, text) from public, anon;
grant execute on function public.accept_into(uuid, text) to authenticated;

-- who sees a trip in the app
drop policy if exists "see my and friends trips" on public.trips;
create policy "see my and friends trips" on public.trips for select
  using (user_id = auth.uid() or (is_friend(user_id) and not private and (not close or is_close_to(user_id))
         and (not nowork or not is_work_to(user_id)) and not hides_from_me(user_id)));

-- the preview on an invite link only shows trips for Everyone
create or replace function public.invite_plans(code text)
returns table (city text, a date, b date)
language sql stable security definer set search_path = public as $$
  select t.city, t.start_date, t.end_date from trips t join profiles p on p.id = t.user_id
  where p.invite_code = code and not t.private and not t.close and not t.nowork
    and t.end_date >= current_date and t.start_date <= current_date + 183
    and not exists (select 1 from hidden_from h where h.owner = p.id and h.friend = auth.uid())
    and not exists (select 1 from blocks k where (k.blocker = p.id and k.blocked = auth.uid()) or (k.blocker = auth.uid() and k.blocked = p.id))
  order by t.start_date limit 8;
$$;
grant execute on function public.invite_plans(text) to anon, authenticated;

create or replace function public.city_on(u uuid, d date) returns text
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select city from trips where user_id = u and not private and not close and not nowork and d between start_date and end_date
      order by (end_date - start_date) asc, created_at desc limit 1),
    nullif((select home from profiles where id = u), '')
  );
$$;
revoke execute on function public.city_on(uuid, date) from public, anon, authenticated;

-- where u is on day d, as friend v is allowed to see it (for overlap alerts)
create or replace function public.place_on(u uuid, d date, v uuid)
returns table (city text, lat float8, lon float8, cc text, whole boolean, trav boolean)
language sql stable security definer set search_path = public as $$
  select x.city, x.lat, x.lon, x.cc, x.whole, x.trav from (
    (select t.city, t.lat, t.lon, t.cc, t.whole, true as trav, 0 as k from trips t
      where t.user_id = u and not t.private and d between t.start_date and t.end_date
        and (not t.close or exists (select 1 from close_friends c where c.owner = u and c.friend = v))
        and (not t.nowork or not exists (select 1 from work_friends w where w.owner = u and w.friend = v))
        and not exists (select 1 from hidden_from h where h.owner = u and h.friend = v)
      order by (t.end_date - t.start_date) asc, t.created_at desc limit 1)
    union all
    (select p.home, p.home_lat, p.home_lon, p.home_cc, false, false, 1 from profiles p
      where p.id = u and coalesce(p.home, '') <> '')
  ) x order by x.k limit 1;
$$;
revoke execute on function public.place_on(uuid, date, uuid) from public, anon, authenticated;

create or replace function public.scan_pair(u uuid, f uuid, d0 date, d1 date) returns void
language plpgsql security definer set search_path = public as $$
declare r record; hl float8; ho float8;
begin
  if u = f then return; end if;
  select home_lat, home_lon into hl, ho from profiles where id = u;
  for r in
    with days as (
      select g::date as d
      from generate_series(greatest(d0, current_date), least(d1, current_date + 400), interval '1 day') g
    ), w as (
      select days.d, a.city as cu, a.lat as ula, a.lon as ulo, a.cc as ucc, a.whole as uw, a.trav as tu,
             b.city as cf, b.lat as fla, b.lon as flo, b.cc as fcc, b.whole as fw, b.trav as tf
      from days
      left join lateral place_on(u, days.d, f) a on true
      left join lateral place_on(f, days.d, u) b on true
    ), hits as (
      select d, cu, cf from w
      where cu is not null and cf is not null and (tu or tf) and (
        lower(trim(cu)) = lower(trim(cf))
        or (uw and ucc is not null and ucc = fcc)
        or (fw and fcc is not null and fcc = ucc)
        or (not uw and not fw and ula is not null and fla is not null
            and km_between(ula, ulo, fla, flo) <= near_km(hl, ho, ula, ulo))
      )
    ), grp as (
      select d, cu, cf, d - (row_number() over (partition by lower(trim(cu)) order by d))::int as g from hits
    )
    select min(d) as a, max(d) as b, min(cu) as city_u, min(cf) as city_f from grp group by lower(trim(cu)), g
  loop
    perform queue_overlap(u, f, r.city_u, r.a, r.b);
    perform queue_overlap(f, u, r.city_f, r.a, r.b);
  end loop;
end;
$$;

-- the Sunday summary: trips as each person would see them in the app
create or replace function public.queue_digest() returns void
language plpgsql security definer set search_path = public as $$
declare u record; lines text; n int; ov int;
begin
  for u in select p.id from profiles p
           where p.digest and exists (select 1 from push_subscriptions s where s.user_id = p.id) loop
    select count(*), string_agg(x.who || ' in ' || x.city, ', ' order by x.start_date)
      into n, lines
      from (select distinct on (t.user_id) first_name(t.user_id) as who, t.city, t.start_date
              from trips t join friendships f
                on (f.user_a = u.id and f.user_b = t.user_id) or (f.user_b = u.id and f.user_a = t.user_id)
             where t.start_date between current_date + 1 and current_date + 7
               and not t.private
               and (not t.close or exists (select 1 from close_friends c where c.owner = t.user_id and c.friend = u.id))
               and (not t.nowork or not exists (select 1 from work_friends w where w.owner = t.user_id and w.friend = u.id))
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

select 'Update 24 done' as result;
