-- Update 14: when two trips cover the same day (a weekend in Florence inside a month in New York),
-- the shorter trip counts for that day, the same rule the app uses on the calendar.
create or replace function public.city_on(u uuid, d date) returns text
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select city from trips where user_id = u and not private and not close and d between start_date and end_date
      order by (end_date - start_date) asc, created_at desc limit 1),
    nullif((select home from profiles where id = u), '')
  );
$$;
revoke execute on function public.city_on(uuid, date) from public, anon, authenticated;

select 'Update 14 done' as result;
