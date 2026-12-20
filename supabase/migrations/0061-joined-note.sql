-- 0061: Bianca's "Anna joined Overlap" notice also says who it is:
-- the city they live in and whose friend they are (or who invited them), e.g. "Milan · friend of Lore".
-- The line fills in as soon as it is known (city saved, first friend, an invite waiting for them).

create or replace function public.join_note(u uuid) returns text
language plpgsql security definer set search_path = public as $$
declare city text; who text; how text;
begin
  select nullif(trim(home), '') into city from profiles where id = u;
  select split_part(p.name, ' ', 1) into who
    from friendships f join profiles p on p.id = case when f.user_a = u then f.user_b else f.user_a end
   where u in (f.user_a, f.user_b) and p.username is distinct from 'bianca'
   order by f.created_at limit 1;
  if who is not null and who <> '' then how := 'friend of ' || who;
  else
    select split_part(p.name, ' ', 1) into who
      from friend_requests r join profiles p on p.id = r.from_user
     where r.to_email = (select lower(email) from auth.users where id = u)
     order by r.created_at limit 1;
    if who is not null and who <> '' then how := 'invited by ' || who; end if;
  end if;
  return nullif(concat_ws(' · ', city, how), '');
end;
$$;
revoke execute on function public.join_note(uuid) from public, anon, authenticated;

create or replace function public.refresh_join_note(u uuid) returns void
language plpgsql security definer set search_path = public as $$
declare n text;
begin
  n := join_note(u);
  if n is null then return; end if;
  update notifications set body = n
   where kind = 'joined' and from_user = u
     and user_id = (select id from profiles where username = 'bianca')
     and body is distinct from n;
end;
$$;
revoke execute on function public.refresh_join_note(uuid) from public, anon, authenticated;

create or replace function public.join_note_profiles() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform refresh_join_note(new.id);
  return new;
end;
$$;
drop trigger if exists zz_join_note_profiles on public.profiles;
create trigger zz_join_note_profiles after update of home, name on public.profiles
  for each row execute function public.join_note_profiles();

create or replace function public.join_note_friends() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform refresh_join_note(new.user_a);
  perform refresh_join_note(new.user_b);
  return new;
end;
$$;
drop trigger if exists join_note_friends on public.friendships;
create trigger join_note_friends after insert on public.friendships
  for each row execute function public.join_note_friends();

create or replace function public.join_note_requests() returns trigger
language plpgsql security definer set search_path = public as $$
declare u uuid;
begin
  select id into u from auth.users where lower(email) = new.to_email;
  if u is not null then perform refresh_join_note(u); end if;
  return new;
end;
$$;
drop trigger if exists join_note_requests on public.friend_requests;
create trigger join_note_requests after insert on public.friend_requests
  for each row execute function public.join_note_requests();

-- a new notice gets the line straight away when it is already known
create or replace function public.join_note_new() returns trigger
language plpgsql security definer set search_path = public as $$
declare n text;
begin
  if new.kind = 'joined' and new.from_user is not null
     and new.user_id = (select id from profiles where username = 'bianca') then
    n := join_note(new.from_user);
    if n is not null then new.body := n; end if;
  end if;
  return new;
end;
$$;
drop trigger if exists join_note_new on public.notifications;
create trigger join_note_new before insert on public.notifications
  for each row execute function public.join_note_new();

-- fill in the notices already there (Teomy, Arely and the others)
select refresh_join_note(n.from_user) from notifications n
 where n.kind = 'joined' and n.from_user is not null
   and n.user_id = (select id from profiles where username = 'bianca');

select 'Update 61 done' as result;
