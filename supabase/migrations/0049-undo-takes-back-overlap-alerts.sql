-- 0049: a trip added and then undone (or deleted) takes back its overlap alerts.
-- 1. Overlap alerts wait 3 minutes before reaching the phone, so Undo is in time.
-- 2. Deleting a trip removes the overlap alerts it caused, for you and for your friends,
--    and forgets them as "already told", so a real trip there later is announced again.
-- Safe to run more than once.

create or replace function public.forget_overlaps(u uuid, d0 date, d1 date) returns void
language plpgsql security definer set search_path = public as $$
declare nm text := first_name(u); n record; ns text[]; c text;
begin
  -- your own alerts about this trip
  delete from notifications
   where user_id = u and kind = 'overlaps' and grp is not null
     and created_at > now() - interval '2 days'
     and right(grp, 10) between d0::text and d1::text;
  -- your friends' alerts about you: take your name out, or the whole alert if you were the only one
  for n in select id, names, title, body, grp from notifications
            where user_id <> u and kind = 'overlaps' and grp is not null
              and created_at > now() - interval '2 days'
              and right(grp, 10) between d0::text and d1::text
              and (from_user = u or nm = any(coalesce(names, '{}'))) loop
    ns := array_remove(coalesce(n.names, '{}'), nm);
    if coalesce(array_length(ns, 1), 0) = 0 then
      delete from notifications where id = n.id;
    else
      c := split_part(n.body, ' in ', 2);
      update notifications
         set names = ns,
             title = 'You overlap with ' || join_names(ns),
             body = case when array_length(ns, 1) = 1
                         then 'You and ' || ns[1] || ' will both be in ' || c
                         else n.body end
       where id = n.id;
    end if;
  end loop;
  delete from overlap_seen
   where (user_id = u or friend_id = u) and first_day between d0 and d1;
end;
$$;
revoke execute on function public.forget_overlaps(uuid, date, date) from public, anon, authenticated;

create or replace function public.on_trip_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    perform forget_overlaps(old.user_id, old.start_date, old.end_date);
  end if;
  if tg_op in ('UPDATE', 'DELETE') then
    perform scan_user(old.user_id, old.start_date, old.end_date);
  end if;
  if tg_op in ('INSERT', 'UPDATE') then
    perform scan_user(new.user_id, new.start_date, new.end_date);
  end if;
  return null;
end;
$$;

-- sending: overlap alerts wait 3 minutes, so an Undo can still take them back
create or replace function public.send_pushes() returns void
language plpgsql security definer set search_path = public as $$
declare ids bigint[]; msgs jsonb;
begin
  update notifications set sent_at = now() where sent_at is null and created_at < now() - interval '1 day';
  select array_agg(id) into ids from (
    select id from notifications
     where sent_at is null
       and (coalesce(kind, 'other') <> 'overlaps' or created_at < now() - interval '3 minutes')
     order by id limit 30) x;
  if ids is null then return; end if;
  select jsonb_agg(jsonb_build_object('to', s.endpoint, 'title', n.title, 'body', n.body, 'sound', 'default',
           'data', jsonb_build_object('url', n.url)))
    into msgs
    from notifications n
    join push_subscriptions s on s.user_id = n.user_id and s.endpoint like 'ExponentPushToken%'
    join profiles p on p.id = n.user_id
   where n.id = any(ids) and not (coalesce(n.kind, 'other') = any(p.alerts_off));
  update notifications set sent_at = now() where id = any(ids);
  if msgs is not null then
    perform net.http_post(url := 'https://exp.host/--/api/v2/push/send', body := msgs,
      headers := '{"Content-Type":"application/json","Accept":"application/json"}'::jsonb);
  end if;
end $$;
revoke execute on function public.send_pushes() from public, anon, authenticated;

select 'Update 49 done' as result;
