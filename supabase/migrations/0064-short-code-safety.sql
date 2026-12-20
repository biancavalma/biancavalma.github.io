-- 0064: safety check found by the code review (20 Dec 2026).
-- A 6-letter invite code is short, so it must not let anyone become friends with a stranger by guessing.
-- Now the short code only makes you friends with the person whose code you actually signed up with,
-- and only in the first 2 days after creating your account. Otherwise nothing happens.

create or replace function public.accept_short(code text) returns text
language plpgsql security definer set search_path = public as $$
declare c text; used text; made timestamptz; who uuid;
begin
  if auth.uid() is null then raise exception 'invalid'; end if;
  c := lower(regexp_replace(coalesce(code, ''), '[^0-9a-zA-Z]', '', 'g'));
  if char_length(c) < 6 then return null; end if;
  select lower(regexp_replace(coalesce(raw_user_meta_data ->> 'inv', ''), '[^0-9a-zA-Z]', '', 'g')), created_at
    into used, made from auth.users where id = auth.uid();
  if used is null or char_length(used) < 6 or used <> c or made < now() - interval '2 days' then return null; end if;
  select id into who from profiles where invite_code like c || '%' order by created_at limit 1;
  if who is null or who = auth.uid() then return null; end if;
  return join_by_link(who);
end;
$$;
revoke execute on function public.accept_short(text) from public, anon;
grant execute on function public.accept_short(text) to authenticated;

select 'Update 64 done' as result;
