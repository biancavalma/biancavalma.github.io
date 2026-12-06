-- When a friendship starts, both people see it in Activity:
-- the other person gets "X accepted" (and a phone alert), you get "Now friends with X" (no phone alert, you just did it).
alter table public.notifications add column if not exists from_user uuid references public.profiles(id) on delete set null;

create or replace function public.notify_friends() returns trigger
language plpgsql security definer set search_path = public as $$
declare other uuid; nm text; onm text;
begin
  other := case when new.user_a = auth.uid() then new.user_b else new.user_a end;
  if auth.uid() is null or other = auth.uid() then return new; end if;
  select coalesce(nullif(split_part(name, ' ', 1), ''), 'Your friend') into nm from profiles where id = auth.uid();
  select coalesce(nullif(split_part(name, ' ', 1), ''), 'your friend') into onm from profiles where id = other;
  insert into notifications(user_id, title, body, url, from_user)
  values (other, nm || ' accepted', 'You now see each other''s trips on Overlap.', '/', auth.uid());
  insert into notifications(user_id, title, body, url, from_user, sent_at)
  values (auth.uid(), 'Now friends with ' || onm, 'You now see each other''s trips on Overlap.', '/', other, now());
  return new;
end;
$$;

select 'Update 32 done' as result;
