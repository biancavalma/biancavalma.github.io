-- Update 20: whoever comes in through your invite link becomes your friend by themselves,
-- even if they open the link in Safari and sign in later inside the iPhone app.

alter table public.friend_requests add column if not exists via_link boolean not null default false;

-- the invite link page keeps the email, marked as coming from the link
create or replace function public.request_by_code(code text, email text) returns void
language plpgsql security definer set search_path = public as $$
declare inviter uuid;
begin
  select id into inviter from profiles where invite_code = code;
  if inviter is null or email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'invalid'; end if;
  if (select count(*) from friend_requests where from_user = inviter) >= 100 then raise exception 'too many'; end if;
  insert into friend_requests(from_user, to_email, via_link) values (inviter, lower(trim(email)), true)
  on conflict (from_user, to_email) do update set via_link = true;
end;
$$;

-- at sign in: every invite link I opened with this email becomes a friendship
create or replace function public.claim_link_invites() returns int
language plpgsql security definer set search_path = public as $$
declare r record; n int := 0;
begin
  if auth.uid() is null then return 0; end if;
  for r in select from_user from friend_requests
           where via_link and to_email = lower(auth.jwt() ->> 'email') and from_user <> auth.uid() loop
    perform make_friends(r.from_user);
    n := n + 1;
  end loop;
  return n;
end;
$$;
revoke execute on function public.claim_link_invites() from public, anon;
grant execute on function public.claim_link_invites() to authenticated;

-- one time: friends who already signed up through Bianca's link but whose invite is still waiting
do $$
declare r record; bianca uuid;
begin
  select id into bianca from profiles where username = 'bianca';
  if bianca is null then return; end if;
  for r in select f.id as who from friend_requests q join auth.users u on lower(u.email) = q.to_email
           join profiles f on f.id = u.id
           where q.from_user = bianca and f.id <> bianca loop
    insert into friendships(user_a, user_b) values (least(bianca, r.who), greatest(bianca, r.who)) on conflict do nothing;
    delete from friend_requests where from_user = bianca and to_email = (select lower(email) from auth.users where id = r.who);
  end loop;
end $$;

-- who is in now: newest first
select p.name, p.username, p.created_at::date as joined,
       exists (select 1 from friendships x where (x.user_a = p.id or x.user_b = p.id)
               and (select id from profiles where username = 'bianca') in (x.user_a, x.user_b)) as friends_with_bianca
from profiles p where p.username is distinct from 'bianca' order by p.created_at desc limit 20;
