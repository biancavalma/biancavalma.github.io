-- Update 23: when something breaks on someone's phone, the app writes a short note here (no plans, no names).
-- Read it in the SQL editor: select * from app_errors order by id desc limit 50;
create table if not exists public.app_errors (
  id bigint generated always as identity primary key,
  user_id uuid references public.profiles(id) on delete cascade default auth.uid(),
  msg text not null check (char_length(msg) <= 300),
  place text check (char_length(place) <= 200),
  ver text check (char_length(ver) <= 20),
  device text check (char_length(device) <= 200),
  created_at timestamptz not null default now()
);
alter table public.app_errors enable row level security;
drop policy if exists "log my errors" on public.app_errors;
create policy "log my errors" on public.app_errors for insert to authenticated with check (user_id = auth.uid());
grant insert (msg, place, ver, device) on public.app_errors to authenticated;

-- at most 20 notes an hour from one person, so a loop on one phone cannot fill the table
create or replace function public.limit_errors() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from app_errors where user_id = new.user_id and created_at > now() - interval '1 hour') >= 20 then return null; end if;
  return new;
end;
$$;
drop trigger if exists app_errors_limit on public.app_errors;
create trigger app_errors_limit before insert on public.app_errors for each row execute function public.limit_errors();

-- notes older than 60 days go away by themselves
select cron.unschedule(jobid) from cron.job where jobname = 'overlap-errors-cleanup';
select cron.schedule('overlap-errors-cleanup', '13 3 * * *', $$delete from public.app_errors where created_at < now() - interval '60 days'$$);
