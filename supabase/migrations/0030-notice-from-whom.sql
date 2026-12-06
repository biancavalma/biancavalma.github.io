-- Activity: every notice about a friend remembers who it is about,
-- so the app shows their face and name even if they had no name yet when it was sent ("Your friend accepted").

alter table public.notifications add column if not exists from_user uuid references public.profiles(id) on delete set null;

-- the accept alert now says who
create or replace function public.notify_friends() returns trigger
language plpgsql security definer set search_path = public as $$
declare other uuid; nm text;
begin
  -- tell the person who did not just accept
  other := case when new.user_a = auth.uid() then new.user_b else new.user_a end;
  if auth.uid() is null or other = auth.uid() then return new; end if;
  select coalesce(nullif(split_part(name, ' ', 1), ''), 'Your friend') into nm from profiles where id = auth.uid();
  insert into notifications(user_id, title, body, url, from_user)
  values (other, nm || ' accepted', 'You now see each other''s trips on Overlap.', '/', auth.uid());
  return new;
end;
$$;

-- old accept alerts: the friendship made within a minute of the alert tells who it was
update public.notifications n
   set from_user = case when f.user_a = n.user_id then f.user_b else f.user_a end
  from public.friendships f
 where n.from_user is null
   and n.title like '% accepted'
   and (f.user_a = n.user_id or f.user_b = n.user_id)
   and abs(extract(epoch from (f.created_at - n.created_at))) < 60;

select 'Update 30 done' as result;
