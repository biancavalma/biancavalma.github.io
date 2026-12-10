-- Privacy made simple, like Instagram: everyone can always be found by name or @username,
-- and Contacts syncing can be turned off (then your contact codes are deleted and nothing is looked up).
update public.profiles set searchable = true where not searchable;
update public.profiles set contact_findable = true where not contact_findable;
alter table public.profiles add column if not exists contacts_sync boolean not null default true;
grant update (contacts_sync) on public.profiles to authenticated;

create or replace function public.clear_contacts_when_off() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.contacts_sync = false and coalesce(old.contacts_sync, true) then
    delete from contact_keys where owner = new.id;
  end if;
  return new;
end $$;
drop trigger if exists contacts_sync_off on public.profiles;
create trigger contacts_sync_off after update of contacts_sync on public.profiles
  for each row execute function public.clear_contacts_when_off();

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

create or replace function public.find_by_phones(nums text[])
returns table(id uuid, name text, username text, avatar_url text, status text)
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return; end if;
  if not coalesce((select contacts_sync from profiles where id = auth.uid()), true) then return; end if;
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
