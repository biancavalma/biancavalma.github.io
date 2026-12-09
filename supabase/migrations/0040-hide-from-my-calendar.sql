-- 0040: hide a friend from your own calendar only (9 Dec 2026). Safe to run more than once.
-- One way: they still see your plans and are not told. Kept in its own table so only you can read it.
create table if not exists public.calendar_hidden (
  owner uuid not null references public.profiles(id) on delete cascade,
  friend uuid not null references public.profiles(id) on delete cascade,
  primary key (owner, friend)
);
alter table public.calendar_hidden enable row level security;
drop policy if exists "my hidden" on public.calendar_hidden;
create policy "my hidden" on public.calendar_hidden for all using (owner = auth.uid()) with check (owner = auth.uid());
revoke all on public.calendar_hidden from anon;
grant select, insert, delete on public.calendar_hidden to authenticated;
select 'Update 40 done' as result;
