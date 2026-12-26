-- 0068: "I'm here". On a trip, one tap tells the friends who are in the same place today (26 Dec 2026).
-- It only shows in the bell inside Overlap: it is saved as already sent, so no phone ever buzzes for it.
-- No GPS: it uses the trip already in Overlap. Same rules as overlaps: private trips, Besties only, trips hidden
-- from someone and friends switched off are respected, and nobody is told twice for the same place in a week.
-- say_here(false, day) only says who is there, say_here(true, day) also tells them. Safe to run more than once.
create or replace function public.say_here(go boolean, today date) returns setof uuid
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); hl float8; ho float8; r record; t text;
begin
  if me is null or today is null or abs(today - current_date) > 1 then return; end if;
  select home_lat, home_lon into hl, ho from profiles where id = me;
  for r in
    select f.id as fid, a.city
    from (select distinct x as id from friend_ids(me) x) f
    cross join lateral place_on(me, today, f.id) a
    cross join lateral place_on(f.id, today, me) b
    where a.trav and coalesce(a.city, '') <> '' and coalesce(b.city, '') <> ''
      and not exists (select 1 from hidden_from h where (h.owner = me and h.friend = f.id) or (h.owner = f.id and h.friend = me))
      and not exists (select 1 from calendar_hidden c where c.owner = f.id and c.friend = me)
      and not exists (select 1 from blocks k where (k.blocker = me and k.blocked = f.id) or (k.blocker = f.id and k.blocked = me))
      and (city_key(a.city) = city_key(b.city)
        or (a.whole and a.cc is not null and a.cc = b.cc)
        or (b.whole and b.cc is not null and b.cc = a.cc)
        or (not a.whole and not b.whole and a.lat is not null and b.lat is not null
            and km_between(a.lat, a.lon, b.lat, b.lon) <= near_km(hl, ho, a.lat, a.lon)))
  loop
    if go then
      t := first_name(me) || ' is in ' || r.city;
      if not exists (select 1 from notifications n where n.user_id = r.fid and n.from_user = me and n.title = t
                     and n.created_at > now() - interval '7 days') then
        insert into notifications(user_id, title, body, url, from_user, kind, sent_at)
        values (r.fid, t, 'You are there too. Say hi!', '/', me, 'overlaps', now());
      end if;
    end if;
    return next r.fid;
  end loop;
end;
$$;
revoke execute on function public.say_here(boolean, date) from public, anon;
grant execute on function public.say_here(boolean, date) to authenticated;
select 'Update 68 done' as result;
