-- 0062: Overlap is invite only for now (20 Dec 2026).
-- A new account can be made only by someone a friend invited:
--   * with a friend's invite code (the first 6 letters of their invite link code, sent in the invite message), or
--   * whose email a friend already added in Overlap, or
--   * Apple's review account.
-- People who already have an account sign in as before.

create or replace function public.invite_only() returns trigger
language plpgsql security definer set search_path = public as $$
declare c text;
begin
  if lower(coalesce(new.email, '')) = 'review.overlap@example.com' then return new; end if;
  if exists (select 1 from public.friend_requests r where r.to_email = lower(new.email)) then return new; end if;
  c := lower(regexp_replace(coalesce(new.raw_user_meta_data ->> 'inv', ''), '[^0-9a-zA-Z]', '', 'g'));
  if char_length(c) >= 6 and exists (select 1 from public.profiles p where p.invite_code like c || '%') then return new; end if;
  raise exception 'invite_only';
end;
$$;
drop trigger if exists a_invite_only on auth.users;
create trigger a_invite_only before insert on auth.users
  for each row execute function public.invite_only();

-- after signing up with a code, become friends with the person who invited you (like their invite link)
create or replace function public.accept_short(code text) returns text
language plpgsql security definer set search_path = public as $$
declare c text; who uuid;
begin
  if auth.uid() is null then raise exception 'invalid'; end if;
  c := lower(regexp_replace(coalesce(code, ''), '[^0-9a-zA-Z]', '', 'g'));
  if char_length(c) < 6 then return null; end if;
  select id into who from profiles where invite_code like c || '%' order by created_at limit 1;
  if who is null or who = auth.uid() then return null; end if;
  return join_by_link(who);
end;
$$;
revoke execute on function public.accept_short(text) from public, anon;
grant execute on function public.accept_short(text) to authenticated;

select 'Update 62 done' as result;
