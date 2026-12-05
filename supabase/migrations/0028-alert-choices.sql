-- 0028: choose which alerts reach your phone. Every alert still appears in the bell; switched off ones just don't buzz.
-- Safe to run more than once.

alter table public.profiles add column if not exists alerts_off text[] not null default '{}';
grant update (alerts_off) on public.profiles to authenticated;
alter table public.notifications add column if not exists kind text;

-- each alert gets its kind from its title
create or replace function public.notification_kind() returns trigger
language plpgsql as $$
begin
  if new.kind is null then
    new.kind := case
      when new.title like '% wants to share plans' or new.title like '% accepted' then 'friends'
      when new.title like 'You overlap with %' then 'overlaps'
      when new.title like 'Your friends this week%' then 'digest'
      when new.title like '% invites you to %' or new.title like '% joined your %' or new.title like '% is in' then 'invites'
      when new.title like '%let''s meet in%' or new.title like '% said yes%' or new.title like '% can''t make it' then 'meetups'
      else 'other' end;
  end if;
  return new;
end $$;
drop trigger if exists notification_kind on public.notifications;
create trigger notification_kind before insert on public.notifications
  for each row execute function public.notification_kind();

-- sending: skip the kinds a person switched off (they stay in the bell)
create or replace function public.send_pushes() returns void
language plpgsql security definer set search_path = public as $$
declare ids bigint[]; msgs jsonb;
begin
  update notifications set sent_at = now() where sent_at is null and created_at < now() - interval '1 day';
  select array_agg(id) into ids from (select id from notifications where sent_at is null order by id limit 30) x;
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

select 'Update 28 done' as result;
