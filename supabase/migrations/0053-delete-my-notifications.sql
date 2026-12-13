-- Update 53: you can delete lines from your bell (swipe left in Activity). Safe to run more than once.
drop policy if exists "delete my notifications" on public.notifications;
create policy "delete my notifications" on public.notifications for delete using (user_id = auth.uid());
grant delete on public.notifications to authenticated;
select 'Update 53 done' as result;
