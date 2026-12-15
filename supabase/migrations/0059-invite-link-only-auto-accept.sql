-- 0059: only people who open Bianca's own invite link become her friends at once (15 Dec 2026).
-- Everyone else who adds her sends a normal request, which she accepts. Replaces the rule in 0048.
-- Friends she already has stay friends. Safe to run more than once.

create or replace function public.request_user(other uuid) returns text
language plpgsql security definer set search_path = public as $$
declare em text;
begin
  if auth.uid() is null or other is null or other = auth.uid() then raise exception 'invalid'; end if;
  if is_friend(other) then return 'friend'; end if;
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

-- someone who came through an invite link: friends at once when the link is Bianca's, otherwise a request.
-- Only called by the two functions below, after they checked the link; never callable from the app.
create or replace function public.join_by_link(who uuid) returns text
language plpgsql security definer set search_path = public as $$
begin
  if who = (select value::uuid from app_private where key = 'admin') and who <> auth.uid() and not is_friend(who)
     and not exists (select 1 from blocks b where (b.blocker = who and b.blocked = auth.uid()) or (b.blocker = auth.uid() and b.blocked = who)) then
    perform make_friends(who); return 'friend';
  end if;
  return request_user(who);
end;
$$;
revoke execute on function public.join_by_link(uuid) from public, anon, authenticated;

-- a signed-in person opening an invite link; now also says whether they are friends or the request was sent
drop function if exists public.accept_code(text);
create function public.accept_code(code text) returns text
language plpgsql security definer set search_path = public as $$
declare who uuid;
begin
  if auth.uid() is null then raise exception 'invalid'; end if;
  select id into who from profiles where invite_code = code;
  if who is null then raise exception 'not found'; end if;
  if who = auth.uid() then return null; end if;
  return join_by_link(who);
end;
$$;
revoke execute on function public.accept_code(text) from public, anon;
grant execute on function public.accept_code(text) to authenticated;

-- Accept on "X invited you"
create or replace function public.accept_into(req uuid, g text) returns text
language plpgsql security definer set search_path = public as $$
declare who uuid; fl boolean;
begin
  select from_user, from_link into who, fl from friend_requests
  where id = req and to_email = lower(auth.jwt() ->> 'email') and not via_link;
  if who is null then raise exception 'not found'; end if;
  if fl then
    delete from friend_requests where id = req;
    return join_by_link(who);
  end if;
  perform make_friends(who);
  if g in ('best', 'work') then perform set_group(who, g); end if;
  return 'friend';
end;
$$;
revoke execute on function public.accept_into(uuid, text) from public, anon;
grant execute on function public.accept_into(uuid, text) to authenticated;

create or replace function public.accept_request(req uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform accept_into(req, 'friends');
end;
$$;

select 'Update 59 done' as result;
