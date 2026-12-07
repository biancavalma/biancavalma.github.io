-- 0033: "Anna joined Overlap".
-- 1. Bianca (username bianca) hears about every new account, even if they have not added her.
-- 2. Like Telegram: when someone joins and their number is in your contacts, you hear about it.
--    Only people who used "Find friends from contacts" take part. Their contacts are kept as
--    scrambled codes of the last 9 digits (never the numbers or names), and go when the account goes.
-- The alert only says who joined, with an Add button. Their trips stay hidden until they accept.

create table if not exists public.contact_keys (
  owner uuid not null references public.profiles(id) on delete cascade,
  k text not null,
  primary key (owner, k)
);
create index if not exists contact_keys_k on public.contact_keys(k);
alter table public.contact_keys enable row level security;
-- no policies: only the functions below read or write it

create or replace function public.phone_key(p text) returns text
language sql immutable set search_path = public as $$
  select case when char_length(regexp_replace(coalesce(p, ''), '\D', '', 'g')) >= 8
    then encode(sha256(convert_to(right(regexp_replace(p, '\D', '', 'g'), 9), 'UTF8')), 'hex') end;
$$;
revoke execute on function public.phone_key(text) from public, anon, authenticated;

-- contacts lookup (same as update 21), now also remembering the contacts for later alerts
create or replace function public.find_by_phones(nums text[])
returns table(id uuid, name text, username text, avatar_url text, status text)
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return; end if;
  if (select count(*) from lookup_log l where l.user_id = auth.uid() and l.at > now() - interval '1 hour') >= 10 then return; end if;
  insert into lookup_log(user_id) values (auth.uid());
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

-- when a new person finishes the welcome screen (name set), or first saves a number
create or replace function public.notify_joined() returns trigger
language plpgsql security definer set search_path = public as $$
declare nm text; admin uuid; pk text;
begin
  if coalesce(new.name, '') = '' then return new; end if;
  nm := coalesce(nullif(split_part(new.name, ' ', 1), ''), 'Someone');

  -- 1. Bianca: every new account
  if coalesce(old.name, '') = '' then
    select id into admin from profiles where username = 'bianca';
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
drop trigger if exists notify_joined on public.profiles;
create trigger notify_joined after update of name, phone on public.profiles
  for each row execute function public.notify_joined();

select 'Update 33 done' as result;
