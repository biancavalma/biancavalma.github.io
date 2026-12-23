-- 0066: hide one trip from chosen friends (24 Dec 2026). Safe to run more than once.
-- The list lives in its own table that only the trip's owner can read, so friends never see who was left out.
create table if not exists public.trip_hidden (
  trip_id uuid not null references public.trips(id) on delete cascade,
  friend uuid not null references public.profiles(id) on delete cascade,
  primary key (trip_id, friend)
);
alter table public.trip_hidden enable row level security;
drop policy if exists "my trips hidden lists" on public.trip_hidden;
create policy "my trips hidden lists" on public.trip_hidden for all
  using (exists (select 1 from trips t where t.id = trip_id and t.user_id = auth.uid()))
  with check (exists (select 1 from trips t where t.id = trip_id and t.user_id = auth.uid()));

create or replace function public.trip_hidden_from_me(tid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from trip_hidden h where h.trip_id = tid and h.friend = auth.uid());
$$;
revoke execute on function public.trip_hidden_from_me(uuid) from public, anon;
grant execute on function public.trip_hidden_from_me(uuid) to authenticated;

drop policy if exists "see my and friends trips" on public.trips;
create policy "see my and friends trips" on public.trips for select
  using (user_id = auth.uid() or (is_friend(user_id) and not private and (not close or is_close_to(user_id))
         and (not nowork or not is_work_to(user_id)) and not hides_from_me(user_id) and not trip_hidden_from_me(id)));

-- overlap alerts (paused for now) also skip the friends a trip is hidden from
create or replace function public.place_on(u uuid, d date, v uuid)
returns table (city text, lat float8, lon float8, cc text, whole boolean, trav boolean)
language sql stable security definer set search_path = public as $$
  select x.city, x.lat, x.lon, x.cc, x.whole, x.trav from (
    (select t.city, t.lat, t.lon, t.cc, t.whole, true as trav, 0 as k from trips t
      where t.user_id = u and not t.private and d between t.start_date and t.end_date
        and (not t.close or exists (select 1 from close_friends c where c.owner = u and c.friend = v))
        and (not t.nowork or not exists (select 1 from work_friends w where w.owner = u and w.friend = v))
        and not exists (select 1 from hidden_from h where h.owner = u and h.friend = v)
        and not exists (select 1 from trip_hidden th where th.trip_id = t.id and th.friend = v)
      order by (t.end_date - t.start_date) asc, t.created_at desc limit 1)
    union all
    (select p.home, p.home_lat, p.home_lon, p.home_cc, false, false, 1 from profiles p
      where p.id = u and coalesce(p.home, '') <> '')
  ) x order by x.k limit 1;
$$;
revoke execute on function public.place_on(uuid, date, uuid) from public, anon, authenticated;
