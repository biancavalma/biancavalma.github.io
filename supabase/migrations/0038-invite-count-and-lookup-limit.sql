-- 0038: two privacy fixes (9 Dec 2026). Safe to run more than once.
-- 1. An invite link no longer shows the inviter's trips (city and dates) to whoever opens it,
--    only how many trips are coming up. Cities and dates are seen once you are friends.
-- 2. Looking up names and photos from your phone contacts: at most 3 times a day (before: 10 an hour),
--    so nobody can use it to find out who owns a list of numbers.

-- ---------- 1. invite links: a count, never the trips ----------
create or replace function public.invite_plans(code text)
returns table (city text, a date, b date)
language sql stable security definer set search_path = public as $$
  select null::text, null::date, null::date where false;
$$;
grant execute on function public.invite_plans(text) to anon, authenticated;

create or replace function public.invite_plan_count(code text) returns int
language sql stable security definer set search_path = public as $$
  select least(count(*), 20)::int from trips t join profiles p on p.id = t.user_id
  where p.invite_code = code and not t.private and not t.close and not t.nowork
    and t.end_date >= current_date and t.start_date <= current_date + 183
    and not exists (select 1 from hidden_from h where h.owner = p.id and h.friend = auth.uid())
    and not exists (select 1 from blocks k where (k.blocker = p.id and k.blocked = auth.uid()) or (k.blocker = auth.uid() and k.blocked = p.id));
$$;
revoke execute on function public.invite_plan_count(text) from public;
grant execute on function public.invite_plan_count(text) to anon, authenticated;

-- ---------- 2. contacts lookup with names: 3 a day ----------
alter table public.lookup_log add column if not exists kind text not null default 'numbers';

create or replace function public.find_by_phones(nums text[])
returns table(id uuid, name text, username text, avatar_url text, status text)
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return; end if;
  if (select count(*) from lookup_log l where l.user_id = auth.uid() and l.kind = 'names' and l.at > now() - interval '1 day') >= 3 then return; end if;
  insert into lookup_log(user_id, kind) values (auth.uid(), 'names');
  delete from contact_keys where owner = auth.uid();
  insert into contact_keys(owner, k)
    select distinct auth.uid(), phone_key(n) from unnest(nums[1:1500]) n where phone_key(n) is not null
    on conflict do nothing;
  return query
  with mine as (
    select distinct right(regexp_replace(n, '\D', '', 'g'), 9) as k
    from unnest(nums[1:1500]) n
    where char_length(regexp_replace(n, '\D', '', 'g')) >= 8
  )
  select p.id, p.name, p.username::text, p.avatar_url,
    case
      when is_friend(p.id) then 'friend'
      when exists (select 1 from friend_requests r where r.from_user = auth.uid()
                   and r.to_email = (select lower(email) from auth.users where auth.users.id = p.id)) then 'sent'
      when exists (select 1 from friend_requests r where r.from_user = p.id
                   and r.to_email = lower(auth.jwt() ->> 'email')) then 'asked you'
      else 'none' end
  from profiles p join mine on mine.k = right(regexp_replace(p.phone, '\D', '', 'g'), 9)
  where p.id <> auth.uid()
    and char_length(regexp_replace(p.phone, '\D', '', 'g')) >= 8
    and not exists (select 1 from blocks b where (b.blocker = auth.uid() and b.blocked = p.id) or (b.blocker = p.id and b.blocked = auth.uid()))
  order by p.name
  limit 60;
end;
$$;
revoke execute on function public.find_by_phones(text[]) from public, anon;
grant execute on function public.find_by_phones(text[]) to authenticated;
