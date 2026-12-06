-- Tap "Requested" to take a friend request back, if you changed your mind.
-- Also removes the alert about it, if it has not reached their phone yet.
create or replace function public.cancel_request(other uuid) returns void
language plpgsql security definer set search_path = public as $$
declare em text; nm text;
begin
  if auth.uid() is null or other is null then raise exception 'invalid'; end if;
  select lower(email) into em from auth.users where id = other;
  delete from friend_requests where from_user = auth.uid() and to_email = em;
  select coalesce(nullif(split_part(name, ' ', 1), ''), 'Your friend') into nm from profiles where id = auth.uid();
  delete from notifications where user_id = other and sent_at is null and title = nm || ' wants to share plans';
end;
$$;
revoke execute on function public.cancel_request(uuid) from public, anon;
grant execute on function public.cancel_request(uuid) to authenticated;

select 'Update 31 done' as result;
