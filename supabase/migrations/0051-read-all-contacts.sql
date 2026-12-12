-- 0051: contacts are read in full: up to 10000 numbers, not 1500, so nobody is missed in a big address book.
-- Safe to run more than once.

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
    select distinct auth.uid(), phone_key(n) from unnest(nums[1:10000]) n where phone_key(n) is not null
    on conflict do nothing;
  return query
  with mine as (
    select distinct right(regexp_replace(n, '\D', '', 'g'), 9) as k
    from unnest(nums[1:10000]) n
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
revoke execute on function public.find_by_phones(text[]) from public, anon;
grant execute on function public.find_by_phones(text[]) to authenticated;

create or replace function public.numbers_on_overlap(nums text[]) returns setof text
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return; end if;
  if (select count(*) from lookup_log l where l.user_id = auth.uid() and l.at > now() - interval '1 hour') >= 10 then return; end if;
  insert into lookup_log(user_id) values (auth.uid());
  insert into contact_keys(owner, k)
    select distinct auth.uid(), phone_key(n) from unnest(nums[1:10000]) n where phone_key(n) is not null
    on conflict do nothing;
  return query
  select distinct n from unnest(nums[1:10000]) n
  where char_length(regexp_replace(n, '\D', '', 'g')) >= 8
    and exists (select 1 from profiles p
                where char_length(regexp_replace(p.phone, '\D', '', 'g')) >= 8
                  and right(regexp_replace(p.phone, '\D', '', 'g'), 9) = right(regexp_replace(n, '\D', '', 'g'), 9));
end;
$$;

revoke execute on function public.numbers_on_overlap(text[]) from public, anon;
grant execute on function public.numbers_on_overlap(text[]) to authenticated;

select 'Update 51 done' as result;
