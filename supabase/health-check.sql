-- Overlap health check: lists what the app needs but the database is missing. Changes nothing.
with m(kind, missing) as (
select 'function' as kind, n as missing from (values ('accept_code'),('accept_into'),('accept_request'),('answer_meetup'),('answer_trip_invite'),('block_user'),('cancel_meetup'),('cancel_request'),('city_on'),('claim_link_invites'),('delete_me'),('find_by_phones'),('first_name'),('fmt_range'),('friend_ids'),('friends_in_common'),('friends_of_friend'),('hides_from_me'),('invite_info'),('invite_plans'),('invite_to_trip'),('is_blocked'),('is_close_to'),('is_friend'),('is_work_to'),('join_plan'),('km_between'),('leave_plan'),('limit_errors'),('make_friends'),('make_plan'),('my_blocks'),('my_friend_ids'),('my_meetups'),('my_requests'),('my_trip_guests'),('my_trip_invites'),('near_km'),('notification_kind'),('notify_friends'),('notify_joined'),('notify_request'),('notify_request_again'),('on_friendship'),('on_home_change'),('on_new_user'),('on_trip_change'),('phone_key'),('place_on'),('plan_info'),('propose_meetup'),('queue_digest'),('queue_overlap'),('queue_reminders'),('report_user'),('request_by_code'),('request_by_email'),('request_user'),('scan_pair'),('scan_user'),('search_people'),('send_pushes'),('set_group'),('stop_blocked_friendship'),('stop_blocked_request'),('unblock_user'),('unfriend')) v(n)
 where not exists (select 1 from pg_proc p join pg_namespace s on s.oid=p.pronamespace where s.nspname='public' and p.proname=v.n)
union all
select 'table', n from (values ('app_errors'),('app_private'),('app_events'),('blocks'),('close_friends'),('contact_keys'),('friend_requests'),('friendships'),('group_people'),('group_plans'),('hidden_from'),('lookup_log'),('meetups'),('notifications'),('overlap_seen'),('profiles'),('push_subscriptions'),('reports'),('trip_invites'),('trips'),('work_friends')) v(n)
 where to_regclass('public.'||n) is null
union all
select 'column', t||'.'||c from (values ('friend_requests','from_link'),('friend_requests','via_link'),('notifications','from_user'),('notifications','kind'),('profiles','alerts_off'),('profiles','avatar_url'),('profiles','digest'),('profiles','friend_order'),('profiles','home_cc'),('profiles','home_lat'),('profiles','home_lon'),('profiles','phone'),('profiles','suggestable'),('profiles','username'),('trips','cc'),('trips','close'),('trips','lat'),('trips','lon'),('trips','note'),('trips','nowork'),('trips','private'),('trips','whole')) v(t,c)
 where to_regclass('public.'||t) is not null and not exists (select 1 from information_schema.columns where table_schema='public' and table_name=v.t and column_name=v.c)
)
select * from m
union all select 'all good', 'nothing missing' where not exists (select 1 from m)
order by 1, 2;
