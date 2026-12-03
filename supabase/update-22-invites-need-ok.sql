-- Update 22: an invite link or a group plan link no longer makes someone your friend by itself.
-- Whoever opens your link sends you a request, and you tap Accept. If you already asked them, you become friends at once.

-- asking someone: only a real request from them (not a link note) makes you friends at once
create or replace function public.request_user(other uuid) returns text
language plpgsql security definer set search_path = public as $$
declare em text;
begin
  if auth.uid() is null or other is null or other = auth.uid() then raise exception 'invalid'; end if;
  if is_friend(other) then return 'friend'; end if;
  if exists (select 1 from friend_requests where from_user = other and to_email = lower(auth.jwt() ->> 'email') and not via_link) then
    perform make_friends(other); return 'friend';
  end if;
  if (select count(*) from friend_requests where from_user = auth.uid()) >= 100 then raise exception 'too many'; end if;
  select lower(email) into em from auth.users where id = other;
  insert into friend_requests(from_user, to_email) values (auth.uid(), em)
  on conflict (from_user, to_email) do update set via_link = false;
  return 'sent';
end;
$$;
revoke execute on function public.request_user(uuid) from public, anon;
grant execute on function public.request_user(uuid) to authenticated;

-- 1. A signed-in person opening your invite link: a request to you (or friends at once if you had asked them)
create or replace function public.accept_code(code text) returns void
language plpgsql security definer set search_path = public as $$
declare who uuid;
begin
  select id into who from profiles where invite_code = code;
  if who is null then raise exception 'not found'; end if;
  if who = auth.uid() then return; end if;
  perform request_user(who);
end;
$$;

-- 2. The email left on the invite page waits as a "link" note, not as a request that could be accepted from the other side
create or replace function public.accept_request(req uuid) returns void
language plpgsql security definer set search_path = public as $$
declare who uuid;
begin
  select from_user into who from friend_requests
  where id = req and to_email = lower(auth.jwt() ->> 'email') and not via_link;
  if who is null then raise exception 'not found'; end if;
  perform make_friends(who);
end;
$$;

create or replace function public.my_requests() returns table(id uuid, from_name text)
language sql stable security definer set search_path = public as $$
  select r.id, first_name(r.from_user) from friend_requests r
  where r.to_email = lower(auth.jwt() ->> 'email') and not r.via_link order by r.created_at;
$$;

-- no "wants to share plans" alert for a link note
create or replace function public.notify_request() returns trigger
language plpgsql security definer set search_path = public as $$
declare who uuid; nm text;
begin
  if new.via_link then return new; end if;
  select id into who from auth.users where lower(email) = lower(new.to_email) limit 1;
  if who is null then return new; end if;
  select coalesce(nullif(split_part(name, ' ', 1), ''), 'A friend') into nm from profiles where id = new.from_user;
  insert into notifications(user_id, title, body, url)
  values (who, nm || ' wants to share plans', 'Open Overlap and tap Accept to see each other''s trips.', '/');
  return new;
end;
$$;

-- 3. At sign in, each link note for my email becomes my request to whoever sent the link
create or replace function public.claim_link_invites() returns int
language plpgsql security definer set search_path = public as $$
declare ids uuid[]; x uuid; n int := 0;
begin
  if auth.uid() is null then return 0; end if;
  with gone as (
    delete from friend_requests
    where via_link and to_email = lower(auth.jwt() ->> 'email') and from_user <> auth.uid()
    returning from_user
  ) select array_agg(distinct from_user) into ids from gone;
  foreach x in array coalesce(ids, '{}') loop
    begin
      perform request_user(x);
      n := n + 1;
    exception when others then null;
    end;
  end loop;
  return n;
end;
$$;
revoke execute on function public.claim_link_invites() from public, anon;
grant execute on function public.claim_link_invites() to authenticated;

-- link notes already waiting turn into nothing that can be accepted the wrong way
-- (they become requests to the link owner when that person signs in)

-- 4. Joining a group plan: you are in the plan, and the organiser gets a request instead of a new friend
create or replace function public.join_plan(c text) returns void
language plpgsql security definer set search_path = public as $$
declare g group_plans;
begin
  select * into g from group_plans where code = c;
  if g.id is null or auth.uid() is null then raise exception 'not found'; end if;
  if exists (select 1 from blocks b where (b.blocker = g.owner and b.blocked = auth.uid()) or (b.blocker = auth.uid() and b.blocked = g.owner)) then raise exception 'not found'; end if;
  insert into group_people(plan, user_id) values (g.id, auth.uid()) on conflict do nothing;
  if found and g.owner <> auth.uid() then
    insert into notifications(user_id, title, body, url)
    values (g.owner, first_name(auth.uid()) || ' is in', first_name(auth.uid()) || ' joined ' || g.title || ', ' || fmt_range(g.start_date, g.end_date) || '.', '/?d=' || g.start_date::text);
  end if;
  if g.owner <> auth.uid() and not is_friend(g.owner) then
    begin perform request_user(g.owner); exception when others then null; end;
  end if;
end;
$$;
revoke execute on function public.join_plan(text) from public, anon;
grant execute on function public.join_plan(text) to authenticated;

-- 5. Reports reach Bianca's Overlap account by its @username, so no email address needs to be written here
create or replace function public.report_user(other uuid, why text) returns void
language plpgsql security definer set search_path = public as $$
declare admin uuid;
begin
  if auth.uid() is null or other is null or other = auth.uid() then raise exception 'invalid'; end if;
  insert into reports (reporter, reported, reason) values (auth.uid(), other, left(coalesce(why, ''), 500));
  perform block_user(other);
  select id into admin from profiles where username = 'bianca';
  if admin is not null then
    insert into notifications (user_id, title, body, url) values (admin, 'Overlap: someone was reported', 'Open Supabase, table reports, to see it.', '/');
  end if;
end;
$$;
grant execute on function public.report_user(uuid, text) to authenticated;

select 'Update 22 done' as result;
