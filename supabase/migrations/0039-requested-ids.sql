-- 0039: which of these people you have already asked to be friends (9 Dec 2026). Safe to run more than once.
-- The Activity list used to show Add next to "X joined Overlap" even after you had sent X a request.
create or replace function public.requested_ids(ids uuid[]) returns setof uuid
language sql stable security definer set search_path = public as $$
  select u.id from auth.users u
  join friend_requests r on r.to_email = lower(u.email)
  where r.from_user = auth.uid() and u.id = any(ids[1:200]);
$$;
revoke execute on function public.requested_ids(uuid[]) from public, anon;
grant execute on function public.requested_ids(uuid[]) to authenticated;
