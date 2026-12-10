-- Real privacy choices in More settings, like Instagram and WhatsApp:
--   searchable        others can find you by name or @username (friends always can)
--   contact_findable  people with your number in their contacts can find you
--   photo_public      your photo shows to people who are not your friends yet
--   default_vis       who sees new trips by default: all, close (Only Besties) or me
alter table public.profiles add column if not exists searchable boolean not null default true;
alter table public.profiles add column if not exists contact_findable boolean not null default true;
alter table public.profiles add column if not exists photo_public boolean not null default true;
alter table public.profiles add column if not exists default_vis text not null default 'all' check (default_vis in ('all','close','me'));
grant update (searchable, contact_findable, photo_public, default_vis) on public.profiles to authenticated;

create or replace function public.friends_of_friend(f uuid)
returns table (id uuid, name text, username text, avatar_url text, home text, common int, status text)
language sql stable security definer set search_path = public as $$
  with mine as (select my_friend_ids(auth.uid()) as id)
  select p.id, p.name, p.username::text, case when p.photo_public or is_friend(p.id) then p.avatar_url end, p.home,
    (select count(*)::int from my_friend_ids(p.id) x where x in (select id from mine)) as common,
    case
      when exists (select 1 from friend_requests r where r.from_user = auth.uid() and not r.via_link
                   and r.to_email = (select lower(email) from auth.users u where u.id = p.id)) then 'sent'
      when exists (select 1 from friend_requests r where r.from_user = p.id and not r.via_link
                   and r.to_email = lower(auth.jwt() ->> 'email')) then 'asked you'
      else 'none' end as status
  from profiles p
  where auth.uid() is not null and is_friend(f)
    and p.id in (select my_friend_ids(f))
    and p.id <> auth.uid() and p.id not in (select id from mine)
    and p.suggestable and coalesce(p.name, '') <> ''
    and not exists (select 1 from blocks b where (b.blocker = auth.uid() and b.blocked = p.id) or (b.blocker = p.id and b.blocked = auth.uid()))
  order by common desc, p.name
  limit 24;
$$;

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
  where auth.uid() is not null and p.id <> auth.uid() and (p.searchable or is_friend(p.id))
    and char_length(trim(q)) >= 2
    and (p.username ilike ltrim(s.t, '@') || '%' or p.name ilike '%' || s.t || '%')
    and not exists (select 1 from blocks b where (b.blocker = auth.uid() and b.blocked = p.id) or (b.blocker = p.id and b.blocked = auth.uid()))
  order by (p.username ilike ltrim(s.t, '@') || '%') desc, p.name
  limit 20;
$$;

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
  select p.id, p.name, p.username::text, case when p.photo_public or is_friend(p.id) then p.avatar_url end,
    case
      when is_friend(p.id) then 'friend'
      when exists (select 1 from friend_requests r where r.from_user = auth.uid()
                   and r.to_email = (select lower(email) from auth.users where auth.users.id = p.id)) then 'sent'
      when exists (select 1 from friend_requests r where r.from_user = p.id
                   and r.to_email = lower(auth.jwt() ->> 'email')) then 'asked you'
      else 'none' end
  from profiles p join mine on mine.k = right(regexp_replace(p.phone, '\D', '', 'g'), 9)
  where p.id <> auth.uid() and p.contact_findable
    and char_length(regexp_replace(p.phone, '\D', '', 'g')) >= 8
    and not exists (select 1 from blocks b where (b.blocker = auth.uid() and b.blocked = p.id) or (b.blocker = p.id and b.blocked = auth.uid()))
  order by p.name
  limit 60;
end;
$$;
