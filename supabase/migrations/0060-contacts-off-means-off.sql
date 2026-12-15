-- 0060: Contacts syncing off means off, in the database too (15 Dec 2026).
-- 1. "Invite friends" no longer checks or saves contact codes for someone who turned Contacts syncing off.
-- 2. Removes the contact codes saved by mistake for those people only. Nobody else is touched:
--    trips, friends and accounts stay as they are. Safe to run more than once.
create or replace function public.numbers_on_overlap(nums text[]) returns setof text
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return; end if;
  if not coalesce((select pr.contacts_sync from profiles pr where pr.id = auth.uid()), true) then return; end if;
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

delete from public.contact_keys c using public.profiles p
 where p.id = c.owner and p.contacts_sync = false;

select 'Update 60 done' as result;
