-- Update 16: hide your plans from one friend. They stop seeing you, your trips and your home city,
-- and they get no overlap alerts about you. You still see them. Undo it any time.
create table if not exists public.hidden_from (
  owner uuid not null references public.profiles(id) on delete cascade,
  friend uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (owner, friend)
);
alter table public.hidden_from enable row level security;
drop policy if exists "my hidden list" on public.hidden_from;
create policy "my hidden list" on public.hidden_from for all using (owner = auth.uid()) with check (owner = auth.uid());

-- true when the person `owner` has hidden their plans from whoever is asking
create or replace function public.hides_from_me(owner uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from hidden_from h where h.owner = hides_from_me.owner and h.friend = auth.uid());
$$;

drop policy if exists "see me and friends" on public.profiles;
create policy "see me and friends" on public.profiles for select
  using (id = auth.uid() or (is_friend(id) and not hides_from_me(id)));

drop policy if exists "see my and friends trips" on public.trips;
create policy "see my and friends trips" on public.trips for select
  using (user_id = auth.uid() or (is_friend(user_id) and not private and (not close or is_close_to(user_id)) and not hides_from_me(user_id)));

-- no overlap alert tells someone where a friend who hid from them will be
create or replace function public.queue_overlap(to_user uuid, friend uuid, city text, a date, b date) returns void
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from hidden_from h where h.owner = queue_overlap.friend and h.friend = queue_overlap.to_user) then return; end if;
  insert into overlap_seen(user_id, friend_id, city_key, first_day)
  values (to_user, friend, lower(trim(city)), a)
  on conflict do nothing;
  if found then
    insert into notifications(user_id, title, body, url)
    values (to_user, 'You overlap with ' || first_name(friend),
            'You and ' || first_name(friend) || ' will both be in ' || city || ', ' || fmt_range(a, b) || '.',
            '/?d=' || a::text);
  end if;
end;
$$;
revoke execute on function public.queue_overlap(uuid, uuid, text, date, date) from public, anon, authenticated;

select 'Update 16 done' as result;
