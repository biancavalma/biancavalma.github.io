-- 0025: friends of friends. On a friend's card you see their friends you may know, and can send them a request.
-- Only name, photo and home city are shown, never trips. Anyone can switch it off: "Show me to my friends' friends".
-- Safe to run more than once.

alter table public.profiles add column if not exists suggestable boolean not null default true;

-- my friends' ids
create or replace function public.my_friend_ids(u uuid) returns setof uuid
language sql stable security definer set search_path = public as $$
  select case when user_a = u then user_b else user_a end from friendships where u in (user_a, user_b);
$$;
revoke execute on function public.my_friend_ids(uuid) from public, anon, authenticated;

-- friend f's friends that I may know: not me, not already my friends, not blocked either way, and who allow it
create or replace function public.friends_of_friend(f uuid)
returns table (id uuid, name text, username text, avatar_url text, home text, common int, status text)
language sql stable security definer set search_path = public as $$
  with mine as (select my_friend_ids(auth.uid()) as id)
  select p.id, p.name, p.username::text, p.avatar_url, p.home,
    (select count(*)::int from my_friend_ids(p.id) x where x in (select id from mine)) as common,
    case
      when exists (select 1 from friend_requests r where r.from_user = auth.uid() and not r.via_link
                   and r.to_email = (select lower(email) from auth.users u where u.id = p.id)) then 'sent'
      when exists (select 1 from friend_requests r where r.from_user = p.id and not r.via_link
                   and r.to_email = lower(auth.jwt() ->> 'email')) then 'asked you'
      else 'none' end as status
  from profiles p
  where auth.uid() is not null and is_friend(f)
    and p.id in (select my_friend_ids(f))
    and p.id <> auth.uid() and p.id not in (select id from mine)
    and p.suggestable and coalesce(p.name, '') <> ''
    and not exists (select 1 from blocks b where (b.blocker = auth.uid() and b.blocked = p.id) or (b.blocker = p.id and b.blocked = auth.uid()))
  order by common desc, p.name
  limit 24;
$$;
revoke execute on function public.friends_of_friend(uuid) from public, anon;
grant execute on function public.friends_of_friend(uuid) to authenticated;

-- how many friends I have in common with someone
create or replace function public.friends_in_common(f uuid) returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from my_friend_ids(f) x where auth.uid() is not null and x in (select my_friend_ids(auth.uid()));
$$;
revoke execute on function public.friends_in_common(uuid) from public, anon;
grant execute on function public.friends_in_common(uuid) to authenticated;

select 'Update 25 done' as result;
