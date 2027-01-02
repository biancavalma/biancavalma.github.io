-- 0069: trips from booking emails (2 Jan 2027).
-- People forward a flight, train or hotel email to Overlap's trips address. A small script in that mailbox reads it there
-- and sends only the city and the days here. The trip waits in Activity: nobody sees it until its owner taps Add.
-- The script proves who it is with a long random key; only the key's fingerprint is written here. Safe to run more than once.

create table if not exists public.trip_drafts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  city text not null check (char_length(city) between 1 and 40),
  start_date date not null,
  end_date date,
  created_at timestamptz not null default now(),
  check (end_date is null or (end_date >= start_date and end_date - start_date <= 400))
);
create index if not exists trip_drafts_user_idx on public.trip_drafts(user_id);
alter table public.trip_drafts enable row level security;
drop policy if exists "see my trip drafts" on public.trip_drafts;
create policy "see my trip drafts" on public.trip_drafts for select using (auth.uid() = user_id);
drop policy if exists "drop my trip drafts" on public.trip_drafts;
create policy "drop my trip drafts" on public.trip_drafts for delete using (auth.uid() = user_id);
revoke all on public.trip_drafts from anon, authenticated;
grant select, delete on public.trip_drafts to authenticated;

create or replace function public.mail_key_ok(k text) returns boolean
language sql immutable set search_path = public as $$
  select encode(sha256(convert_to(coalesce(k, ''), 'UTF8')), 'hex') = 'aa0bbaac6cdad71cb00eec3ca6147148dd424ef7990ce2078de71ef50ca713db'
$$;
revoke execute on function public.mail_key_ok(text) from public, anon, authenticated;

-- is the sender on Overlap? says only where they live (needed to tell a trip from the way home), or nothing
create or replace function public.mail_home(k text, sender text) returns text
language plpgsql stable security definer set search_path = public, auth as $$
declare h text;
begin
  if not mail_key_ok(k) then raise exception 'no'; end if;
  select coalesce(p.home, '') into h from auth.users u join profiles p on p.id = u.id where lower(u.email) = lower(trim(sender)) limit 1;
  return h;
end $$;
revoke execute on function public.mail_home(text, text) from public;
grant execute on function public.mail_home(text, text) to anon;

-- trips: [{"city":"Florence","a":"2027-03-20","b":"2027-03-24"}], b can be missing; an empty list means it could not be read
create or replace function public.mail_trips(k text, sender text, trips jsonb) returns int
language plpgsql security definer set search_path = public, auth as $$
declare me uuid; t jsonb; c text; a date; b date; n int := 0; ttl text; bod text;
begin
  if not mail_key_ok(k) then raise exception 'no'; end if;
  select u.id into me from auth.users u join profiles p on p.id = u.id where lower(u.email) = lower(trim(sender)) limit 1;
  if me is null then return 0; end if;
  if (select count(*) from notifications x where x.user_id = me and x.kind = 'mail' and x.created_at > now() - interval '1 day') >= 20 then return 0; end if;
  for t in select * from jsonb_array_elements(coalesce(trips, '[]'::jsonb)) limit 6 loop
    c := left(trim(t ->> 'city'), 40); a := (t ->> 'a')::date; b := (t ->> 'b')::date;
    if coalesce(c, '') = '' or a is null or coalesce(b, a) < current_date or a > current_date + 720 then continue; end if;
    if b is not null and (b < a or b - a > 400) then continue; end if;
    if exists (select 1 from trip_drafts d where d.user_id = me and city_key(d.city) = city_key(c) and d.start_date = a) then continue; end if;
    /* already in the calendar */
    if exists (select 1 from trips x where x.user_id = me and city_key(x.city) = city_key(c) and x.start_date <= coalesce(b, a) and x.end_date >= a) then continue; end if;
    insert into trip_drafts(user_id, city, start_date, end_date) values (me, c, a, b);
    n := n + 1; ttl := 'Trip found: ' || c;
  end loop;
  if n > 0 then
    if n > 1 then ttl := n || ' trips found in your email'; end if;
    bod := 'Open Overlap and tap Add to put it in your calendar.';
  elsif jsonb_array_length(coalesce(trips, '[]'::jsonb)) = 0 then
    ttl := 'No trip found in that email'; bod := 'Add it by hand with Add trip.';
  else return 0; end if;
  insert into notifications(user_id, title, body, url, kind) values (me, ttl, bod, '/', 'mail');
  return n;
end $$;
revoke execute on function public.mail_trips(text, text, jsonb) from public;
grant execute on function public.mail_trips(text, text, jsonb) to anon;
select 'Update 69 done' as result;
