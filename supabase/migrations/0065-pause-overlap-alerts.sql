-- 0065: pause overlap alerts to other people for now (24 Dec 2026). Bianca will say when to turn them back on
-- (to turn them back on, run 0047 again). Also: trips written "Atene" become Athens with the right position,
-- and the alerts not sent yet are dropped.
create or replace function public.queue_overlap(to_user uuid, friend uuid, city text, a date, b date) returns void
language plpgsql security definer set search_path = public as $$
begin
  return;
end;
$$;
revoke execute on function public.queue_overlap(uuid, uuid, text, date, date) from public, anon, authenticated;

delete from notifications where sent_at is null and title like 'You overlap with%';

update trips set city = 'Athens', lat = 37.9838, lon = 23.7275, cc = 'GR', whole = false
 where city_key(city) = 'athens'
   and (city <> 'Athens' or lat is null or abs(lat - 37.9838) > 0.5 or abs(lon - 23.7275) > 0.5);

select city, lat, lon, cc, whole, start_date, end_date from trips where city_key(city) = 'athens';
