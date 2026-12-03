-- Update 17: alerts find overlaps the way the app does. Each trip and home city keeps its position
-- and country (the app fills them in). Two friends overlap when they are in the same city however
-- it is written, close by, or one of them put a whole country the other is in. The further from
-- home, the wider "close by" gets: 30 km near home, 80 km within 2000 km, 200 km further away.
alter table public.trips add column if not exists lat double precision;
alter table public.trips add column if not exists lon double precision;
alter table public.trips add column if not exists cc text check (cc is null or char_length(cc) <= 2);
alter table public.trips add column if not exists whole boolean not null default false;
alter table public.profiles add column if not exists home_lat double precision;
alter table public.profiles add column if not exists home_lon double precision;
alter table public.profiles add column if not exists home_cc text check (home_cc is null or char_length(home_cc) <= 2);

create or replace function public.km_between(a1 float8, o1 float8, a2 float8, o2 float8) returns float8
language sql immutable as $$
  select 12742 * asin(least(1, sqrt(power(sin(radians(a2 - a1) / 2), 2)
    + cos(radians(a1)) * cos(radians(a2)) * power(sin(radians(o2 - o1) / 2), 2))));
$$;

-- how far still counts as "close by", depending on how far the place is from home
create or replace function public.near_km(hl float8, ho float8, pl float8, po float8) returns float8
language sql immutable as $$
  select case when hl is null or pl is null then 30
    when km_between(hl, ho, pl, po) < 300 then 30
    when km_between(hl, ho, pl, po) < 2000 then 80
    else 200 end;
$$;

-- where someone is on a day, with its position: the shortest trip that day, otherwise home
create or replace function public.place_on(u uuid, d date)
returns table (city text, lat float8, lon float8, cc text, whole boolean, trav boolean)
language sql stable security definer set search_path = public as $$
  select x.city, x.lat, x.lon, x.cc, x.whole, x.trav from (
    (select t.city, t.lat, t.lon, t.cc, t.whole, true as trav, 0 as k from trips t
      where t.user_id = u and not t.private and not t.close and d between t.start_date and t.end_date
      order by (t.end_date - t.start_date) asc, t.created_at desc limit 1)
    union all
    (select p.home, p.home_lat, p.home_lon, p.home_cc, false, false, 1 from profiles p
      where p.id = u and coalesce(p.home, '') <> '')
  ) x order by x.k limit 1;
$$;
revoke execute on function public.place_on(uuid, date) from public, anon, authenticated;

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
      left join lateral place_on(u, days.d) a on true
      left join lateral place_on(f, days.d) b on true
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
revoke execute on function public.scan_pair(uuid, uuid, date, date) from public, anon, authenticated;

select 'Update 17 done' as result;
