-- 0027: the "wants to share plans" alert always arrives.
-- Before, if a request between the same two people was already stored (for example from an invite link opened earlier),
-- the new request only updated that row, and the alert, which ran only on brand-new rows, never went out.

create or replace function public.notify_request_again() returns trigger
language plpgsql security definer set search_path = public as $$
declare who uuid; nm text;
begin
  -- a link note turned into a real request, or the same request sent again after a day: alert once more
  if new.via_link then return new; end if;
  if not (old.via_link or old.created_at < now() - interval '1 day') then return new; end if;
  select id into who from auth.users where lower(email) = lower(new.to_email) limit 1;
  if who is null then return new; end if;
  insert into notifications(user_id, title, body, url)
  values (who, first_name(new.from_user) || ' wants to share plans', 'Open Overlap and tap Accept to see each other''s trips.', '/');
  return new;
end;
$$;
drop trigger if exists friend_request_alert_again on public.friend_requests;
create trigger friend_request_alert_again after update on public.friend_requests
  for each row execute function public.notify_request_again();

-- sending a request again counts as new (so the alert above can tell an old row from a fresh one)
create or replace function public.request_user(other uuid) returns text
language plpgsql security definer set search_path = public as $$
declare em text;
begin
  if auth.uid() is null or other is null or other = auth.uid() then raise exception 'invalid'; end if;
  if is_friend(other) then return 'friend'; end if;
  if exists (select 1 from friend_requests where from_user = other and to_email = lower(auth.jwt() ->> 'email') and not via_link) then
    perform make_friends(other); return 'friend';
  end if;
  if (select count(*) from friend_requests where from_user = auth.uid()) >= 100 then raise exception 'too many'; end if;
  select lower(email) into em from auth.users where id = other;
  insert into friend_requests(from_user, to_email) values (auth.uid(), em)
  on conflict (from_user, to_email) do update set via_link = false, created_at = now();
  return 'sent';
end;
$$;
revoke execute on function public.request_user(uuid) from public, anon;
grant execute on function public.request_user(uuid) to authenticated;

select 'Update 27 done' as result;
