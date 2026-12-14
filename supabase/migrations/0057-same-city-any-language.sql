-- 0057: the same city however it is written (14 Dec 2026). Safe to run more than once.
-- Bianca's trip to "Milan" did not overlap with friends whose home is "Milano":
-- names were compared letter by letter, and those homes had no position to compare by distance.
-- 1. city_key: one key per city, in any language ("Milano", "milano ", "Mailand" -> "milan")
-- 2. alerts compare cities with city_key
-- 3. homes and trips written in another language get the English name and a position;
--    changing them makes the database look again for overlaps of those people.

create or replace function public.city_key(c text) returns text
language sql immutable as $$
  select case k
    when 'milano' then 'milan' when 'mailand' then 'milan'
    when 'firenze' then 'florence' when 'florenz' then 'florence'
    when 'venezia' then 'venice' when 'venedig' then 'venice'
    when 'roma' then 'rome' when 'rom' then 'rome'
    when 'napoli' then 'naples' when 'neapel' then 'naples'
    when 'torino' then 'turin' when 'genova' then 'genoa'
    when 'zurigo' then 'zurich' when 'zuerich' then 'zurich'
    when 'ginevra' then 'geneva' when 'genf' then 'geneva' when 'geneve' then 'geneva'
    when 'basilea' then 'basel' when 'wien' then 'vienna' when 'londra' then 'london'
    when 'parigi' then 'paris' when 'berlino' then 'berlin'
    when 'lisbona' then 'lisbon' when 'lissabon' then 'lisbon'
    when 'barcellona' then 'barcelona' when 'atene' then 'athens'
    when 'praga' then 'prague' when 'prag' then 'prague'
    when 'munchen' then 'munich' when 'monaco di baviera' then 'munich'
    when 'mosca' then 'moscow' when 'bruxelles' then 'brussels'
    when 'nyc' then 'new york' when 'new york city' then 'new york' when 'nuova york' then 'new york'
    when 'koln' then 'cologne' when 'colonia' then 'cologne'
    when 'copenaghen' then 'copenhagen' when 'stoccolma' then 'stockholm'
    when 'varsavia' then 'warsaw' when 'edimburgo' then 'edinburgh' when 'siviglia' then 'seville'
    else k end
  from (select trim(regexp_replace(lower(translate(coalesce(c, ''),
    'ÀÁÂÃÄÅàáâãäåÈÉÊËèéêëÌÍÎÏìíîïÒÓÔÕÖòóôõöÙÚÛÜùúûüÇçÑñ',
    'AAAAAAaaaaaaEEEEeeeeIIIIiiiiOOOOOoooooUUUUuuuuCcNn')), '[^a-z0-9]+', ' ', 'g')) as k) x;
$$;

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
        city_key(cu) = city_key(cf)
        or (uw and ucc is not null and ucc = fcc)
        or (fw and fcc is not null and fcc = ucc)
        or (not uw and not fw and ula is not null and fla is not null
            and km_between(ula, ulo, fla, flo) <= near_km(hl, ho, ula, ulo))
      )
    ), grp as (
      select d, cu, cf, d - (row_number() over (partition by city_key(cu) order by d))::int as g from hits
    )
    select min(d) as a, max(d) as b, min(cu) as city_u, min(cf) as city_f from grp group by city_key(cu), g
  loop
    perform queue_overlap(u, f, r.city_u, r.a, r.b);
    perform queue_overlap(f, u, r.city_f, r.a, r.b);
  end loop;
end;
$$;
revoke execute on function public.scan_pair(uuid, uuid, date, date) from public, anon, authenticated;

-- the English name of each city key, taken from how people already wrote it
drop table if exists pg_temp.city_names;
create temporary table city_names as
  select distinct on (city_key(n)) city_key(n) as k, n as name
  from (
    select trim(home) as n from profiles where coalesce(home, '') <> ''
    union all select trim(city) from trips where coalesce(city, '') <> ''
  ) s
  where lower(n) = city_key(n) or initcap(city_key(n)) = n
  order by city_key(n), (n = initcap(city_key(n))) desc;
insert into city_names(k, name)
  select v.k, v.name from (values ('milan','Milan'),('florence','Florence'),('venice','Venice'),('rome','Rome'),
    ('naples','Naples'),('turin','Turin'),('genoa','Genoa'),('zurich','Zurich'),('geneva','Geneva'),('basel','Basel'),
    ('vienna','Vienna'),('london','London'),('paris','Paris'),('berlin','Berlin'),('lisbon','Lisbon'),
    ('barcelona','Barcelona'),('athens','Athens'),('prague','Prague'),('munich','Munich'),('moscow','Moscow'),
    ('brussels','Brussels'),('new york','New York'),('cologne','Cologne'),('copenhagen','Copenhagen'),
    ('stockholm','Stockholm'),('warsaw','Warsaw'),('edinburgh','Edinburgh'),('seville','Seville')) v(k, name)
  where not exists (select 1 from city_names c where c.k = v.k);

-- a position for each city key, from anyone who already has one
drop table if exists pg_temp.city_pos;
create temporary table city_pos as
  select distinct on (k) k, lat, lon, cc from (
    select city_key(home) as k, home_lat as lat, home_lon as lon, home_cc as cc from profiles where home_lat is not null
    union all select city_key(city), lat, lon, cc from trips where lat is not null and not whole
  ) s order by k;
insert into city_pos(k, lat, lon, cc) select 'milan', 45.4642, 9.19, 'IT' where not exists (select 1 from city_pos where k = 'milan');


-- homes: English name and position (changing the name makes the database look again for overlaps)
update profiles p set
  home = coalesce(n.name, p.home),
  home_lat = coalesce(p.home_lat, c.lat), home_lon = coalesce(p.home_lon, c.lon), home_cc = coalesce(p.home_cc, c.cc)
from (select id, city_key(home) as k from profiles where coalesce(home, '') <> '') x
left join city_names n on n.k = x.k
left join city_pos c on c.k = x.k
where p.id = x.id
  and ((n.name is not null and p.home <> n.name) or (p.home_lat is null and c.lat is not null));

-- trips in the coming year: the same (the change starts a new search for that person's overlaps)
update trips t set
  city = coalesce(n.name, t.city),
  lat = coalesce(t.lat, c.lat), lon = coalesce(t.lon, c.lon), cc = coalesce(t.cc, c.cc)
from (select id, city_key(city) as k from trips where end_date >= current_date and not whole) x
left join city_names n on n.k = x.k
left join city_pos c on c.k = x.k
where t.id = x.id
  and ((n.name is not null and t.city <> n.name) or (t.lat is null and c.lat is not null));

-- people whose home only got a position still get a fresh search
select scan_user(id, current_date, current_date + 365) from profiles where city_key(home) = 'milan';

drop table if exists pg_temp.city_names;
drop table if exists pg_temp.city_pos;

select 'Update 57 done' as result;
