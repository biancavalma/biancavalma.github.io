-- Update 21: safety fixes after a full check.
-- 1. Signing in no longer turns invites into friendships by itself: anyone holding an invite link could
--    have used it to connect themselves to a stranger's email. Invites now open in a window with Accept.
create or replace function public.claim_link_invites() returns int
language sql stable security definer set search_path = public as $$
  select 0;
$$;

-- 2. Someone you hid your plans from, or blocked, no longer sees them through your invite link.
create or replace function public.invite_plans(code text)
returns table (city text, a date, b date)
language sql stable security definer set search_path = public as $$
  select t.city, t.start_date, t.end_date from trips t join profiles p on p.id = t.user_id
  where p.invite_code = code and not t.private and not t.close
    and t.end_date >= current_date and t.start_date <= current_date + 183
    and not exists (select 1 from hidden_from h where h.owner = p.id and h.friend = auth.uid())
    and not exists (select 1 from blocks k where (k.blocker = p.id and k.blocked = auth.uid()) or (k.blocker = auth.uid() and k.blocked = p.id))
  order by t.start_date limit 8;
$$;
grant execute on function public.invite_plans(text) to anon, authenticated;

-- 3. Contacts lookup: at most 10 lookups an hour per person, so nobody can use it to learn who owns a number.
create table if not exists public.lookup_log (user_id uuid not null, at timestamptz not null default now());
alter table public.lookup_log enable row level security;
create or replace function public.find_by_phones(nums text[])
returns table(id uuid, name text, username text, avatar_url text, status text)
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return; end if;
  if (select count(*) from lookup_log l where l.user_id = auth.uid() and l.at > now() - interval '1 hour') >= 10 then return; end if;
  insert into lookup_log(user_id) values (auth.uid());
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

-- 4. Fix: the app could not save where your home city is on the map (update 17 forgot to allow it),
--    so alerts only matched home cities spelled the same way. Now it can.
grant update (name, home, phone, username, avatar_url, digest, home_lat, home_lon, home_cc) on public.profiles to authenticated;

-- 5. Check: the people update 20 connected to you this morning. If someone here should not be
--    your friend, open them in Friends and tap Remove friend.
select first_name(case when f.user_a = b.id then f.user_b else f.user_a end) as connected_this_morning, f.created_at
from friendships f, profiles b
where b.username = 'bianca' and b.id in (f.user_a, f.user_b)
  and f.created_at > now() - interval '6 hours'
order by f.created_at;
