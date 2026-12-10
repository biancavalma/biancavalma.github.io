-- One alert per trip, not one per friend: when several friends overlap with the same trip
-- (same person, same city, same first day), the alerts not yet sent are merged into one:
-- "You overlap with Ghigo, Mati and Chiticats" / "You'll all be in Florence, 10 to 13 Dec."
alter table public.notifications add column if not exists grp text;
alter table public.notifications add column if not exists names text[];

create or replace function public.join_names(n text[]) returns text
language sql immutable as $$
  select case
    when coalesce(array_length(n, 1), 0) = 0 then ''
    when array_length(n, 1) = 1 then n[1]
    when array_length(n, 1) <= 3 then array_to_string(n[1:array_length(n, 1) - 1], ', ') || ' and ' || n[array_length(n, 1)]
    else n[1] || ', ' || n[2] || ' and ' || (array_length(n, 1) - 2) || ' others' end;
$$;

create or replace function public.queue_overlap(to_user uuid, friend uuid, city text, a date, b date) returns void
language plpgsql security definer set search_path = public as $$
declare g text := lower(trim(city)) || '|' || a::text; nm text := first_name(friend); nid bigint; ns text[];
begin
  if exists (select 1 from hidden_from h where h.owner = queue_overlap.friend and h.friend = queue_overlap.to_user) then return; end if;
  insert into overlap_seen(user_id, friend_id, city_key, first_day)
  values (to_user, friend, lower(trim(city)), a)
  on conflict do nothing;
  if not found then return; end if;
  -- an alert for the same trip that has not gone out yet: add this friend to it
  select id, names into nid, ns from notifications
   where user_id = to_user and grp = g and sent_at is null and created_at > now() - interval '30 minutes'
   order by id desc limit 1 for update;
  if nid is not null then
    if not (nm = any(coalesce(ns, '{}'))) then ns := coalesce(ns, '{}') || nm; end if;
    update notifications
       set names = ns,
           title = 'You overlap with ' || join_names(ns),
           body = 'You''ll all be in ' || city || ', ' || fmt_range(a, b) || '.'
     where id = nid;
    return;
  end if;
  insert into notifications(user_id, title, body, url, grp, names, from_user)
  values (to_user, 'You overlap with ' || nm,
          'You and ' || nm || ' will both be in ' || city || ', ' || fmt_range(a, b) || '.',
          '/?d=' || a::text, g, array[nm], friend);
end;
$$;
revoke execute on function public.queue_overlap(uuid, uuid, text, date, date) from public, anon, authenticated;
revoke execute on function public.join_names(text[]) from public, anon;
