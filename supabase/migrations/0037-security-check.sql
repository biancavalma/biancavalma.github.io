-- 0037: fixes from the full security and privacy check (8 Dec 2026). Safe to run more than once.
-- 1. Invite links typed into the website by someone else can no longer make you send a friend request
--    by yourself. Before: anyone with an invite link could type your email on the website, and when you
--    signed in the app sent a request from you to them. Now that invite shows up as "X invited you":
--    you tap Accept, and the inviter still approves, as before.
-- 2. An invite link opened by strangers can no longer use up the inviter's 100 friend requests,
--    and can no longer turn a real request into a link note.
-- 3. Contact codes get a secret key, so they cannot be turned back into phone numbers by trying them all.
-- 4. Search no longer shows people who blocked you, or whom you blocked.
-- 5. Nobody can ask the database who blocked whom.
-- 6. The admin alerts (new accounts, reports) go to Bianca's account itself, not to whoever has the username "bianca".
-- 7. Emails typed on invite links and the contact lookup log are cleaned up after a while.
-- 8. "New invite link" in More settings: the old link stops working.

-- ---------- private settings, readable only by the database itself ----------
create table if not exists public.app_private (key text primary key, value text not null);
alter table public.app_private enable row level security;
revoke all on public.app_private from public, anon, authenticated;

insert into public.app_private(key, value)
  select 'admin', id::text from public.profiles where username = 'bianca'
  on conflict (key) do nothing;

-- ---------- 3. contact codes with a secret key ----------
do $$
declare pep text;
begin
  if not exists (select 1 from public.app_private where key = 'pepper') then
    pep := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
    insert into public.app_private(key, value) values ('pepper', pep);
    -- the codes already stored become keyed codes, the same way new ones are made below
    update public.contact_keys
       set k = encode(sha256(convert_to(pep || ':' || k, 'UTF8')), 'hex');
  end if;
end $$;

create or replace function public.phone_key(p text) returns text
language sql stable security definer set search_path = public as $$
  select case when char_length(regexp_replace(coalesce(p, ''), '\D', '', 'g')) >= 8
    then encode(sha256(convert_to(
           (select value from app_private where key = 'pepper') || ':' ||
           encode(sha256(convert_to(right(regexp_replace(p, '\D', '', 'g'), 9), 'UTF8')), 'hex'),
         'UTF8')), 'hex') end;
$$;
revoke execute on function public.phone_key(text) from public, anon, authenticated;

-- ---------- 5. who blocked whom stays private ----------
revoke execute on function public.is_blocked(uuid, uuid) from public, anon, authenticated;

-- ---------- 1. invite links need the invited person's tap ----------
alter table public.friend_requests add column if not exists from_link boolean not null default false;

-- signing in: invites left for my email on the website become "X invited you", waiting for my Accept
create or replace function public.claim_link_invites() returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if auth.uid() is null then return 0; end if;
  update friend_requests set via_link = false, from_link = true, created_at = now()
   where via_link and to_email = lower(auth.jwt() ->> 'email') and from_user <> auth.uid()
     and not exists (select 1 from blocks b where (b.blocker = auth.uid() and b.blocked = from_user) or (b.blocker = from_user and b.blocked = auth.uid()));
  get diagnostics n = row_count;
  return n;
end;
$$;
revoke execute on function public.claim_link_invites() from public, anon;
grant execute on function public.claim_link_invites() to authenticated;

-- asking someone: only a real request from them (not a link note or a link invite) makes you friends at once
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

-- Accept on "X invited you": a link invite sends my request to X, who approves; a real request makes us friends
drop function if exists public.accept_into(uuid, text);
create function public.accept_into(req uuid, g text) returns text
language plpgsql security definer set search_path = public as $$
declare who uuid; fl boolean;
begin
  select from_user, from_link into who, fl from friend_requests
  where id = req and to_email = lower(auth.jwt() ->> 'email') and not via_link;
  if who is null then raise exception 'not found'; end if;
  if fl then
    delete from friend_requests where id = req;
    return request_user(who);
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
declare who uuid; fl boolean;
begin
  select from_user, from_link into who, fl from friend_requests
  where id = req and to_email = lower(auth.jwt() ->> 'email') and not via_link;
  if who is null then raise exception 'not found'; end if;
  if fl then
    delete from friend_requests where id = req;
    perform request_user(who);
    return;
  end if;
  perform make_friends(who);
end;
$$;

-- ---------- 2. invite links cannot crowd out real requests ----------
create or replace function public.request_by_code(code text, email text) returns void
language plpgsql security definer set search_path = public as $$
declare inviter uuid;
begin
  select id into inviter from profiles where invite_code = code;
  if inviter is null or email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(email) > 200 then raise exception 'invalid'; end if;
  if (select count(*) from friend_requests where from_user = inviter and via_link) >= 200 then raise exception 'too many'; end if;
  -- a real request already there stays a real request
  insert into friend_requests(from_user, to_email, via_link) values (inviter, lower(trim(email)), true)
  on conflict (from_user, to_email) do nothing;
end;
$$;
grant execute on function public.request_by_code(text, text) to anon, authenticated;

create or replace function public.request_by_email(email text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'invalid'; end if;
  if lower(trim(email)) = lower(auth.jwt() ->> 'email') then raise exception 'self'; end if;
  if (select count(*) from friend_requests where from_user = auth.uid() and not via_link and not from_link) >= 100 then raise exception 'too many'; end if;
  insert into friend_requests(from_user, to_email) values (auth.uid(), lower(trim(email)))
  on conflict (from_user, to_email) do update set via_link = false, from_link = false, created_at = now();
end;
$$;

-- ---------- 4. search skips blocked people; % and _ are searched as letters ----------
create or replace function public.search_people(q text)
returns table(id uuid, name text, username text, status text)
language sql stable security definer set search_path = public as $$
  with s as (select replace(replace(replace(trim(q), '\', '\\'), '%', '\%'), '_', '\_') as t)
  select p.id, p.name, p.username::text,
    case
      when is_friend(p.id) then 'friend'
      when exists (select 1 from friend_requests r where r.from_user = auth.uid() and not r.via_link
                   and r.to_email = (select lower(email) from auth.users where auth.users.id = p.id)) then 'sent'
      when exists (select 1 from friend_requests r where r.from_user = p.id and not r.via_link
                   and r.to_email = lower(auth.jwt() ->> 'email')) then 'asked you'
      else 'none' end
  from profiles p, s
  where auth.uid() is not null and p.id <> auth.uid()
    and char_length(trim(q)) >= 2
    and (p.username ilike ltrim(s.t, '@') || '%' or p.name ilike '%' || s.t || '%')
    and not exists (select 1 from blocks b where (b.blocker = auth.uid() and b.blocked = p.id) or (b.blocker = p.id and b.blocked = auth.uid()))
  order by (p.username ilike ltrim(s.t, '@') || '%') desc, p.name
  limit 20;
$$;
revoke execute on function public.search_people(text) from public, anon;
grant execute on function public.search_people(text) to authenticated;

-- ---------- 6. admin alerts go to Bianca's account id ----------
create or replace function public.notify_joined() returns trigger
language plpgsql security definer set search_path = public as $$
declare nm text; admin uuid; pk text;
begin
  if coalesce(new.name, '') = '' then return new; end if;
  nm := coalesce(nullif(split_part(new.name, ' ', 1), ''), 'Someone');

  -- 1. Bianca: every new account
  if coalesce(old.name, '') = '' then
    select value::uuid into admin from app_private where key = 'admin';
    if admin is not null and admin <> new.id
       and not exists (select 1 from notifications where user_id = admin and from_user = new.id and kind = 'joined') then
      insert into notifications(user_id, title, body, url, from_user, kind)
      values (admin, nm || ' joined Overlap', 'New on Overlap. Tap Add to share plans.', '/', new.id, 'joined');
    end if;
  end if;

  -- 2. people who have this number in their contacts
  pk := phone_key(new.phone);
  if pk is not null and (coalesce(old.name, '') = '' or phone_key(old.phone) is distinct from pk) then
    insert into notifications(user_id, title, body, url, from_user, kind)
    select c.owner, nm || ' joined Overlap', 'From your contacts. Tap Add to share plans.', '/', new.id, 'joined'
      from contact_keys c
     where c.k = pk and c.owner <> new.id
       and not exists (select 1 from friendships f where (f.user_a = c.owner and f.user_b = new.id) or (f.user_b = c.owner and f.user_a = new.id))
       and not exists (select 1 from blocks b where (b.blocker = c.owner and b.blocked = new.id) or (b.blocker = new.id and b.blocked = c.owner))
       and not exists (select 1 from notifications n where n.user_id = c.owner and n.from_user = new.id and n.kind = 'joined');
  end if;
  return new;
end;
$$;

create or replace function public.report_user(other uuid, why text) returns void
language plpgsql security definer set search_path = public as $$
declare admin uuid;
begin
  if auth.uid() is null or other is null or other = auth.uid() then raise exception 'invalid'; end if;
  insert into reports (reporter, reported, reason) values (auth.uid(), other, left(coalesce(why, ''), 500));
  perform block_user(other);
  select value::uuid into admin from app_private where key = 'admin';
  if admin is not null then
    insert into notifications (user_id, title, body, url) values (admin, 'Overlap: someone was reported', 'Open Supabase, table reports, to see it.', '/');
  end if;
end;
$$;
grant execute on function public.report_user(uuid, text) to authenticated;

-- ---------- 7. tidy up ----------
select cron.unschedule(jobid) from cron.job where jobname = 'overlap-cleanup';
select cron.schedule('overlap-cleanup', '23 3 * * *', $$
  delete from public.friend_requests where via_link and created_at < now() - interval '30 days';
  delete from public.lookup_log where at < now() - interval '2 days';
$$);

-- ---------- 8. a new invite link: the old one stops working (it shows your next plans to whoever has it) ----------
create or replace function public.new_invite_code() returns text
language plpgsql security definer set search_path = public as $$
declare c text;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  update profiles set invite_code = substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)
   where id = auth.uid() returning invite_code into c;
  return c;
end;
$$;
revoke execute on function public.new_invite_code() from public, anon;
grant execute on function public.new_invite_code() to authenticated;
