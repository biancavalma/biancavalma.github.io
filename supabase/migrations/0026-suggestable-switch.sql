-- 0026: the switch "Show me to friends of friends" can be saved (the column needed its own permission).
-- Safe to run more than once.
alter table public.profiles add column if not exists suggestable boolean not null default true;
grant update (name, home, phone, username, avatar_url, digest, home_lat, home_lon, home_cc, suggestable) on public.profiles to authenticated;
