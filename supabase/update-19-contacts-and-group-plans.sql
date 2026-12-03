-- Update 19: find friends from your phone's contacts, and group plans anyone with the link can join.

-- 1. Contacts: the phone sends the numbers in your contacts; you get back only the people on Overlap
--    who saved one of those numbers. Numbers are compared on their last 9 digits and never stored.
create or replace function public.find_by_phones(nums text[])
returns table(id uuid, name text, username text, avatar_url text, status text)
language sql stable security definer set search_path = public as $$
  with mine as (
    select distinct right(regexp_replace(n, '\D', '', 'g'), 9) as k
    from unnest(nums[1:1500]) n
    where char_length(regexp_replace(n, '\D', '', 'g')) >= 8
  )
  select p.id, p.name, p.username::text, p.avatar_url,
    case
      when is_friend(p.id) then 'friend'
      when exists (select 1 from friend_requests r where r.from_user = auth.uid()
                   and r.to_email = (select lower(email) from auth.users where id = p.id)) then 'sent'
      when exists (select 1 from friend_requests r where r.from_user = p.id
                   and r.to_email = lower(auth.jwt() ->> 'email')) then 'asked you'
      else 'none' end
  from profiles p join mine on mine.k = right(regexp_replace(p.phone, '\D', '', 'g'), 9)
  where auth.uid() is not null and p.id <> auth.uid()
    and char_length(regexp_replace(p.phone, '\D', '', 'g')) >= 8
    and not exists (select 1 from blocks b where (b.blocker = auth.uid() and b.blocked = p.id) or (b.blocker = p.id and b.blocked = auth.uid()))
  order by p.name
  limit 60;
$$;
revoke execute on function public.find_by_phones(text[]) from public, anon;
grant execute on function public.find_by_phones(text[]) to authenticated;

-- 2. Group plans: "Biennale weekend, Venice, 15 to 16 May". Whoever opens the link sees the plan and
--    who is in (first names), and taps "I'm in": the plan becomes a trip of theirs and they become
--    friends with whoever made it.
create table if not exists public.group_plans (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references public.profiles(id) on delete cascade default auth.uid(),
  trip_id uuid references public.trips(id) on delete set null,
  title text not null check (char_length(title) between 1 and 60),
  city text not null check (char_length(city) between 1 and 40),
  start_date date not null,
  end_date date not null,
  code text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 10),
  created_at timestamptz not null default now(),
  check (end_date >= start_date and end_date - start_date <= 60)
);
create table if not exists public.group_people (
  plan uuid not null references public.group_plans(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (plan, user_id)
);
alter table public.group_plans enable row level security;
alter table public.group_people enable row level security;
-- everything goes through the functions below
drop policy if exists "my plans" on public.group_plans;
create policy "my plans" on public.group_plans for select using (owner = auth.uid());

create or replace function public.make_plan(t text, c text, a date, b date, trip uuid) returns text
language plpgsql security definer set search_path = public as $$
declare pid uuid; cd text;
begin
  if auth.uid() is null then raise exception 'invalid'; end if;
  if (select count(*) from group_plans where owner = auth.uid() and created_at > now() - interval '1 day') >= 20 then raise exception 'too many'; end if;
  if trip is not null and not exists (select 1 from trips where id = trip and user_id = auth.uid()) then trip := null; end if;
  select id, code into pid, cd from group_plans where owner = auth.uid() and trip_id = trip and trip is not null;
  if pid is not null then
    update group_plans set title = left(trim(t), 60), city = left(trim(c), 40), start_date = a, end_date = b where id = pid;
    return cd;
  end if;
  insert into group_plans(owner, trip_id, title, city, start_date, end_date)
  values (auth.uid(), trip, left(trim(t), 60), left(trim(c), 40), a, b) returning id, code into pid, cd;
  insert into group_people(plan, user_id) values (pid, auth.uid()) on conflict do nothing;
  return cd;
end;
$$;
revoke execute on function public.make_plan(text, text, date, date, uuid) from public, anon;
grant execute on function public.make_plan(text, text, date, date, uuid) to authenticated;

-- what the link shows, also before signing up
create or replace function public.plan_info(c text)
returns table(title text, city text, a date, b date, owner_name text, people text[], joined boolean, mine boolean)
language sql stable security definer set search_path = public as $$
  select g.title, g.city, g.start_date, g.end_date, first_name(g.owner),
    array(select first_name(x.user_id) from group_people x where x.plan = g.id order by x.created_at limit 30),
    exists (select 1 from group_people x where x.plan = g.id and x.user_id = auth.uid()),
    g.owner = auth.uid()
  from group_plans g where g.code = c;
$$;
grant execute on function public.plan_info(text) to anon, authenticated;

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
  perform make_friends(g.owner);
end;
$$;
revoke execute on function public.join_plan(text) from public, anon;
grant execute on function public.join_plan(text) to authenticated;

create or replace function public.leave_plan(c text) returns void
language sql security definer set search_path = public as $$
  delete from group_people where user_id = auth.uid() and plan = (select id from group_plans where code = c and owner <> auth.uid());
$$;
revoke execute on function public.leave_plan(text) from public, anon;
grant execute on function public.leave_plan(text) to authenticated;

select 'Update 19 done' as result;
