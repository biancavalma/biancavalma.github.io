-- 0029: your own order of friends on the Friends page, kept on every device. Safe to run more than once.
alter table public.profiles add column if not exists friend_order uuid[] not null default '{}';
grant update (friend_order) on public.profiles to authenticated;
select 'Update 29 done' as result;
