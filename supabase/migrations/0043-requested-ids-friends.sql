-- "X joined Overlap" in Activity: Add must turn into Sent both for people you already asked and for people who are already your friends
create or replace function public.requested_ids(ids uuid[]) returns setof uuid
language sql stable security definer set search_path = public as $$
  select u.id from auth.users u
  join friend_requests r on r.to_email = lower(u.email)
  where r.from_user = auth.uid() and u.id = any(ids[1:200])
  union
  select i from unnest(ids[1:200]) i
  where exists (select 1 from friendships f where f.user_a = least(auth.uid(), i) and f.user_b = greatest(auth.uid(), i));
$$;
revoke execute on function public.requested_ids(uuid[]) from public, anon;
grant execute on function public.requested_ids(uuid[]) to authenticated;
