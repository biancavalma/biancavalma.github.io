-- 0067: a trip can be a maybe, shown with stripes until it is confirmed (26 Dec 2026). Safe to run more than once.
-- Who can see a trip does not change.
alter table public.trips add column if not exists maybe boolean not null default false;
notify pgrst, 'reload schema';
select count(*) as trips, count(*) filter (where maybe) as maybe_trips from public.trips;
