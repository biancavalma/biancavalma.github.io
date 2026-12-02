-- Update 15: either person can cancel a meeting (proposed or agreed); the other one gets told.
create or replace function public.cancel_meetup(m uuid) returns void
language plpgsql security definer set search_path = public as $$
declare r meetups; nm text; other uuid;
begin
  select * into r from meetups where id = m and auth.uid() in (from_user, to_user) and status in ('pending', 'yes');
  if not found then return; end if;
  update meetups set status = 'no' where id = m;
  other := case when r.from_user = auth.uid() then r.to_user else r.from_user end;
  select coalesce(nullif(split_part(name, ' ', 1), ''), 'Your friend') into nm from profiles where id = auth.uid();
  insert into notifications (user_id, title, body, url)
  values (other, nm || ' can''t make it', r.city || ', ' || to_char(r.day, 'Dy DD Mon'), '/');
end;
$$;
revoke execute on function public.cancel_meetup(uuid) from public, anon;
grant execute on function public.cancel_meetup(uuid) to authenticated;
select 'Update 15 done' as result;
