-- 0063: Bianca keeps an eye on people she doesn't know (20 Dec 2026: Teomy and Arely).
-- When someone on the watch list adds a trip, asks someone to be friends or becomes friends,
-- Bianca gets a notice under the bell. Remove a person with: delete from admin_watch where uid = '...';

create table if not exists public.admin_watch (uid uuid primary key references public.profiles(id) on delete cascade);
alter table public.admin_watch enable row level security;
-- no policies: only the functions below read it

insert into admin_watch(uid) select id from profiles where username in ('teomy', 'arelybriceno') on conflict do nothing;

create or replace function public.watch_note(u uuid, what text) returns void
language plpgsql security definer set search_path = public as $$
declare admin uuid; nm text;
begin
  if not exists (select 1 from admin_watch where uid = u) then return; end if;
  select id into admin from profiles where username = 'bianca';
  if admin is null or admin = u then return; end if;
  select coalesce(nullif(split_part(name, ' ', 1), ''), 'Someone') into nm from profiles where id = u;
  insert into notifications(user_id, title, body, url) values (admin, nm || ' ' || what, 'Someone you are watching.', '/');
end;
$$;
revoke execute on function public.watch_note(uuid, text) from public, anon, authenticated;

create or replace function public.watch_trips() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform watch_note(new.user_id, 'added a trip: ' || new.city || ', ' || to_char(new.start_date, 'FMDD Mon') || ' to ' || to_char(new.end_date, 'FMDD Mon'));
  return new;
end;
$$;
drop trigger if exists watch_trips on public.trips;
create trigger watch_trips after insert on public.trips for each row execute function public.watch_trips();

create or replace function public.watch_requests() returns trigger
language plpgsql security definer set search_path = public as $$
declare t text;
begin
  select coalesce(nullif(p.name, ''), 'someone') into t from auth.users u join profiles p on p.id = u.id where lower(u.email) = new.to_email;
  perform watch_note(new.from_user, 'asked to be friends with ' || coalesce(t, 'someone not on Overlap'));
  return new;
end;
$$;
drop trigger if exists watch_requests on public.friend_requests;
create trigger watch_requests after insert on public.friend_requests for each row execute function public.watch_requests();

create or replace function public.watch_friends() returns trigger
language plpgsql security definer set search_path = public as $$
declare a text; b text;
begin
  select name into a from profiles where id = new.user_a;
  select name into b from profiles where id = new.user_b;
  perform watch_note(new.user_a, 'is now friends with ' || coalesce(nullif(b, ''), 'someone'));
  perform watch_note(new.user_b, 'is now friends with ' || coalesce(nullif(a, ''), 'someone'));
  return new;
end;
$$;
drop trigger if exists watch_friends on public.friendships;
create trigger watch_friends after insert on public.friendships for each row execute function public.watch_friends();

-- what they have done so far
select p.name,
  (select count(*) from trips t where t.user_id = p.id) as trips,
  (select count(*) from friendships f where p.id in (f.user_a, f.user_b)) as friends,
  (select count(*) from friend_requests r where r.from_user = p.id) as requests_sent
from admin_watch w join profiles p on p.id = w.uid;
