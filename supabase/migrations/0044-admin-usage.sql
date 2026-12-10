-- Usage list for the person who runs Overlap only: who opened the app lately and who added trips.
-- Anyone else gets nothing. Read-only.
create or replace function public.admin_usage()
returns table(name text, days_ago int, trips int, upcoming int, friends int)
language plpgsql stable security definer set search_path = public, auth as $$
declare admin uuid;
begin
  select value::uuid into admin from app_private where key = 'admin';
  if admin is null or auth.uid() is distinct from admin then return; end if;
  return query
  select p.name::text,
    (current_date - greatest(u.last_sign_in_at,(select max(coalesce(s.refreshed_at,s.updated_at)) from auth.sessions s where s.user_id=u.id))::date)::int,
    (select count(*) from trips t where t.user_id=p.id)::int,
    (select count(*) from trips t where t.user_id=p.id and t.end_date>=current_date)::int,
    (select count(*) from friendships f where p.id in (f.user_a,f.user_b))::int
  from profiles p join auth.users u on u.id=p.id
  order by 2 nulls last, 1;
end $$;
revoke execute on function public.admin_usage() from public, anon;
grant execute on function public.admin_usage() to authenticated;
