-- 0036: the Invite sheet lists phone contacts who are NOT on Overlap yet, each with a Send button.
-- The app sends the contacts' numbers once; this answers which of them already have an account.
-- Same rules as "Find friends from contacts": signed in only, at most 10 lookups an hour, numbers never stored
-- (only the scrambled codes used for "joined Overlap" alerts, as in update 33). Safe to run more than once.
create or replace function public.numbers_on_overlap(nums text[]) returns setof text
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return; end if;
  if (select count(*) from lookup_log l where l.user_id = auth.uid() and l.at > now() - interval '1 hour') >= 10 then return; end if;
  insert into lookup_log(user_id) values (auth.uid());
  insert into contact_keys(owner, k)
    select distinct auth.uid(), phone_key(n) from unnest(nums[1:1500]) n where phone_key(n) is not null
    on conflict do nothing;
  return query
  select distinct n from unnest(nums[1:1500]) n
  where char_length(regexp_replace(n, '\D', '', 'g')) >= 8
    and exists (select 1 from profiles p
                where char_length(regexp_replace(p.phone, '\D', '', 'g')) >= 8
                  and right(regexp_replace(p.phone, '\D', '', 'g'), 9) = right(regexp_replace(n, '\D', '', 'g'), 9));
end;
$$;
revoke execute on function public.numbers_on_overlap(text[]) from public, anon;
grant execute on function public.numbers_on_overlap(text[]) to authenticated;
select 'Update 36 done' as result;
