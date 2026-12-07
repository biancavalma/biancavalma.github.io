-- 0034: the table that limits contact lookups to 10 an hour (from update 21, missing in some databases).
-- Without it, "Find friends from contacts" fails. Safe to run more than once.
create table if not exists public.lookup_log (user_id uuid not null, at timestamptz not null default now());
alter table public.lookup_log enable row level security;
create index if not exists lookup_log_user_at on public.lookup_log(user_id, at);
select 'Update 34 done' as result;
