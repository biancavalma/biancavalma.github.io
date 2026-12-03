-- Update 13: see the people you blocked and unblock them
create or replace function public.my_blocks() returns table (id uuid, name text)
language sql security definer set search_path = public stable as $$
  select p.id, p.name from blocks b join profiles p on p.id = b.blocked where b.blocker = auth.uid() order by p.name;
$$;
grant execute on function public.my_blocks() to authenticated;

-- unblocking lets you add each other again (it does not make you friends by itself)
create or replace function public.unblock_user(other uuid) returns void
language sql security definer set search_path = public as $$
  delete from blocks where blocker = auth.uid() and blocked = other;
$$;
grant execute on function public.unblock_user(uuid) to authenticated;
