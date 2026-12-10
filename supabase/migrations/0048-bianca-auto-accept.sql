-- 0048: adding Bianca (the account that runs Overlap) makes you friends at once, so a new person
-- sees her friends in People you may know straight away. Only her account works like this.
-- Requests already waiting for her are accepted now.

create or replace function public.request_user(other uuid) returns text
language plpgsql security definer set search_path = public as $$
declare em text;
begin
  if auth.uid() is null or other is null or other = auth.uid() then raise exception 'invalid'; end if;
  if is_friend(other) then return 'friend'; end if;
  if other = (select value::uuid from app_private where key = 'admin')
     and not exists (select 1 from blocks b where (b.blocker = other and b.blocked = auth.uid()) or (b.blocker = auth.uid() and b.blocked = other)) then
    perform make_friends(other); return 'friend';
  end if;
  if exists (select 1 from friend_requests where from_user = other and to_email = lower(auth.jwt() ->> 'email')
             and not via_link and not from_link) then
    perform make_friends(other); return 'friend';
  end if;
  if (select count(*) from friend_requests where from_user = auth.uid() and not via_link and not from_link) >= 100 then raise exception 'too many'; end if;
  select lower(email) into em from auth.users where id = other;
  insert into friend_requests(from_user, to_email) values (auth.uid(), em)
  on conflict (from_user, to_email) do update set via_link = false, from_link = false, created_at = now();
  return 'sent';
end;
$$;
revoke execute on function public.request_user(uuid) from public, anon;
grant execute on function public.request_user(uuid) to authenticated;

-- requests already waiting for Bianca become friendships
with admin as (select value::uuid as id from app_private where key = 'admin'),
     em as (select lower(u.email) as e from auth.users u, admin where u.id = admin.id),
     w as (select r.id, r.from_user from friend_requests r, em where r.to_email = em.e and not r.via_link and not r.from_link)
insert into friendships(user_a, user_b)
select least(w.from_user, admin.id), greatest(w.from_user, admin.id) from w, admin
where w.from_user <> admin.id
on conflict do nothing;

with admin as (select value::uuid as id from app_private where key = 'admin'),
     em as (select lower(u.email) as e from auth.users u, admin where u.id = admin.id)
delete from friend_requests r using em where r.to_email = em.e and not r.via_link and not r.from_link;
