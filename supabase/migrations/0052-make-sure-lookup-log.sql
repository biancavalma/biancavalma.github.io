-- 0052: the table that counts contact lookups must exist, or "friends from your contacts" fails
-- (an error seen on phones: relation "lookup_log" does not exist). Creates it only if missing.
create table if not exists public.lookup_log (user_id uuid not null, at timestamptz not null default now());
alter table public.lookup_log enable row level security;
alter table public.lookup_log add column if not exists kind text not null default 'numbers';
create index if not exists lookup_log_user_at on public.lookup_log(user_id, at);
select 'Update 52 done' as result;
