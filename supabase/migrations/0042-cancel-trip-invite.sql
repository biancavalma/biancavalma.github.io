-- 0042: take back a trip invite that is still waiting (9 Dec 2026). Safe to run more than once.
create or replace function public.cancel_trip_invite(t uuid, p uuid) returns void
language plpgsql security definer set search_path = public as $$
declare tr trips;
begin
  select * into tr from trips where id = t and user_id = auth.uid();
  if not found then raise exception 'not your trip'; end if;
  delete from trip_invites where trip_id = t and to_user = p and from_user = auth.uid() and status = 'pending';
  -- the alert about it goes too
  delete from notifications where user_id = p and created_at > now() - interval '60 days'
    and title = coalesce((select nullif(split_part(name, ' ', 1), '') from profiles where id = auth.uid()), 'A friend') || ' invites you to ' || tr.city;
end;
$$;
revoke execute on function public.cancel_trip_invite(uuid, uuid) from public, anon;
grant execute on function public.cancel_trip_invite(uuid, uuid) to authenticated;
select 'Update 42 done' as result;
