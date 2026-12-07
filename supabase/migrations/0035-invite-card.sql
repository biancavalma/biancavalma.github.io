-- 0035: the welcome screen on an invite link shows the inviter's initials and how many friends they have on Overlap.
-- Only the inviter's initials and a number: no friend's name or plans. Safe to run more than once.
create or replace function public.invite_card(code text) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'initials', upper(left(split_part(trim(p.name), ' ', 1), 1) || left(nullif(split_part(trim(p.name), ' ', 2), ''), 1)),
    'friends', (select count(*) from friendships f where p.id in (f.user_a, f.user_b))
  )
  from profiles p where p.invite_code = code;
$$;
grant execute on function public.invite_card(text) to anon, authenticated;
select 'Update 35 done' as result;
