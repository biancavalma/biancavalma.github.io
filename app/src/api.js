// Everything that talks to the database lives here.
import { savePhoto, dropPhoto, dropFiles, movePhoto } from './photo.js';
import { createClient } from '@supabase/supabase-js';

const URL = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const VAPID = import.meta.env.VITE_VAPID_PUBLIC_KEY || '';
export const configured = !!(URL && KEY);
/* a weak signal can leave a request hanging for minutes: after 25 seconds it fails, so buttons say so instead of waiting forever */
function patientFetch(input, init) {
  if (typeof AbortController === 'undefined') return fetch(input, init);
  const c = new AbortController(), t = setTimeout(() => c.abort(), 25000);
  if (init && init.signal) init.signal.addEventListener('abort', () => c.abort());
  return fetch(input, Object.assign({}, init, { signal: c.signal })).finally(() => clearTimeout(t));
}

export const sb = configured
  ? createClient(URL, KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }, global: { fetch: patientFetch } })
  : null;

const today = () => {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
};
const back = (days) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
};

/* who was signed in last time, read from the phone with no waiting */
export function sessionHint() {
  try {
    const s = JSON.parse(localStorage.getItem(sb.auth.storageKey) || 'null');
    return s && s.refresh_token && s.user && s.user.id ? { id: s.user.id, email: s.user.email } : null;
  } catch { return null; }
}
export async function session() {
  const { data } = await sb.auth.getSession();
  return data.session;
}

/* Overlap is invite only: an existing account just gets its code; a new one needs a friend's invite code (inv).
   Returns 'new' when the email has no account yet and no code was given. */
export async function sendCode(email, inv) {
  const first = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
  if (!first.error) return 'sent';
  if (!/signup|not allowed|otp_disabled|not found/i.test(first.error.message || '') && first.error.code !== 'otp_disabled') throw first.error;
  if (!inv) return 'new';
  const { error } = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: true, data: { inv } } });
  if (error) { if (/database|invite_only|saving new user/i.test(error.message || '')) { const e = new Error('bad_code'); e.code = 'bad_code'; throw e; } throw error; }
  return 'sent';
}

export async function acceptShort(code) {
  const { data, error } = await sb.rpc('accept_short', { code });
  if (error) throw error;
  return data;
}

export async function verifyCode(email, token) {
  const { data, error } = await sb.auth.verifyOtp({ email, token, type: 'email' });
  if (error) throw error;
  return data.session;
}

/* only for Apple's test account: sign in with a password instead of an email code */
export const REVIEW_EMAIL = 'review.overlap@example.com';
export async function signInPassword(email, password) {
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data.session;
}

/* block someone: no more sharing, requests or invites between you; a report also blocks */
export async function blockUser(id) {
  const { error } = await sb.rpc('block_user', { other: id });
  if (error) throw error;
}
export async function myBlocks() {
  const { data, error } = await sb.rpc('my_blocks');
  if (error) return [];
  return data || [];
}
export async function unblockUser(id) {
  const { error } = await sb.rpc('unblock_user', { other: id });
  if (error) throw error;
}
export async function reportUser(id, why) {
  const { error } = await sb.rpc('report_user', { other: id, why: why || '' });
  if (error) throw error;
}

export async function signOut() {
  await sb.auth.signOut();
}

export async function inviteName(code) {
  const { data, error } = await sb.rpc('invite_info', { code });
  if (error) return null;
  return data;
}

/* the inviter's initials and how many friends they have on Overlap, for the iPhone welcome screen (needs update 35) */
export async function inviteCard(code) {
  const { data, error } = await sb.rpc('invite_card', { code });
  return error || !data ? null : data;
}

/* how many trips whoever sent the invite link has coming up; cities and dates only once you are friends */
export async function invitePlanCount(code) {
  const { data, error } = await sb.rpc('invite_plan_count', { code });
  return error ? 0 : (+data || 0);
}

/* the next plans of whoever sent the invite link: city and dates only (needs update 18) */
export async function invitePlans(code) {
  const { data, error } = await sb.rpc('invite_plans', { code });
  return error ? [] : (data || []);
}

/* a count of what people do (an overlap opened, a message sent), never what they wrote */
export function logEvent(kind, n) {
  try { sb.from('app_events').insert({ kind, n: n || 1 }).then(() => {}, () => {}); } catch (e) {}
}

/* when something breaks: a short note for Bianca (the error, where, which version, which phone), never plans or names */
export function logError(msg, place, ver) {
  try {
    sb.from('app_errors').insert({ msg: String(msg || '').slice(0, 300), place: String(place || '').slice(0, 200), ver: String(ver || '').slice(0, 20), device: String(navigator.userAgent || '').slice(0, 200) }).then(() => {}, () => {});
  } catch (e) {}
}

/* the Sunday summary alert: on unless turned off (needs update 18) */
/* friends of a friend you may know, and the switch to be shown to friends of friends (update 25) */
export async function friendsOfFriend(id) {
  const { data, error } = await sb.rpc('friends_of_friend', { f: id });
  if (error) throw error;
  return data || [];
}
export async function getSuggestable(uid) {
  const r = await sb.from('profiles').select('suggestable').eq('id', uid).maybeSingle();
  return r.error ? null : !(r.data && r.data.suggestable === false);
}
/* all privacy choices at once: suggestable, searchable, contact_findable, photo_public, default_vis */
export async function getPrivacy(uid) {
  const r = await sb.from('profiles').select('suggestable,photo_public,default_vis,contacts_sync').eq('id', uid).maybeSingle();
  return r.error || !r.data ? null : r.data;
}
export async function setPrivacy(uid, field, val) {
  const { error } = await sb.from('profiles').update({ [field]: val }).eq('id', uid);
  if (error) throw error;
}
export async function setSuggestable(uid, on) {
  const { error } = await sb.from('profiles').update({ suggestable: !!on }).eq('id', uid);
  if (error) throw error;
}

export async function setDigest(uid, on) {
  const { error } = await sb.from('profiles').update({ digest: on }).eq('id', uid);
  if (error) throw error;
}

export async function requestByCode(code, email) {
  const { error } = await sb.rpc('request_by_code', { code, email });
  if (error) throw error;
}

// people search and @usernames (need update-5-usernames.sql)
export async function searchPeople(q) {
  const { data, error } = await sb.rpc('search_people', { q });
  if (error) throw error;
  return data || [];
}
export async function requestUser(id) {
  const { data, error } = await sb.rpc('request_user', { other: id });
  if (error) throw error;
  return data;
}
// take back a friend request I sent (needs database update 31)
/* of these people, the ones you have already sent a friend request to */
export async function requestedIds(ids) {
  const { data, error } = await sb.rpc('requested_ids', { ids });
  return error ? [] : (data || []).map((x) => (typeof x === 'string' ? x : x.requested_ids));
}

export async function cancelRequest(id) {
  const { error } = await sb.rpc('cancel_request', { other: id });
  if (error) throw error;
}
export async function setUsername(uid, username) {
  const { error } = await sb.from('profiles').update({ username }).eq('id', uid);
  if (error) throw error;
}

export async function requestByEmail(email) {
  const { error } = await sb.rpc('request_by_email', { email });
  if (error) throw error;
}

/* invites I opened through a link (maybe in Safari) become friendships when I sign in (needs update 20) */
export async function claimInvites() {
  const { data, error } = await sb.rpc('claim_link_invites');
  return error ? 0 : data || 0;
}
/* a new invite link; the old one stops working (needs update 37) */
export async function newInviteCode() {
  const { data, error } = await sb.rpc('new_invite_code');
  if (error) throw error;
  return data;
}
export async function acceptCode(code) {
  const { error } = await sb.rpc('accept_code', { code });
  if (error) throw error;
}

export async function acceptRequest(id) {
  const { error } = await sb.rpc('accept_request', { req: id });
  if (error) throw error;
}

export async function ignoreRequest(id) {
  await sb.from('friend_requests').delete().eq('id', id);
}

export async function unfriend(id) {
  const { error } = await sb.rpc('unfriend', { other: id });
  if (error) throw error;
}

// Me, my friends, all trips we can see (from two months ago on), and requests waiting for me
export async function loadAll(uid) {
  const [p, t, r, ti, tg, mu, cf, hf, dg, wf, dr] = await Promise.all([
    /* every database update has been run, so ask for all columns; one retry if the network hiccups */
    sb.from('profiles').select('id, name, home, invite_code, phone, username, avatar_url').then((r) => (r.error ? sb.from('profiles').select('id, name, home, invite_code, phone, username, avatar_url') : r)),
    tripsQuery(uid),
    sb.rpc('my_requests'),
    sb.rpc('my_trip_invites'),
    sb.rpc('my_trip_guests'),
    sb.rpc('my_meetups'),
    sb.from('close_friends').select('friend'),
    sb.from('hidden_from').select('friend'),
    sb.from('profiles').select('digest').eq('id', uid).maybeSingle(),
    sb.from('work_friends').select('friend'),
    sb.from('trip_drafts').select('id, city, start_date, end_date').order('start_date'),
  ]);
  if (p.error) throw p.error;
  if (t.error) throw t.error;
  const profiles = p.data || [];
  const me = profiles.find((x) => x.id === uid) || { id: uid, name: '', home: '', invite_code: '' };
  const friends = profiles.filter((x) => x.id !== uid).sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  const stays = (id) =>
    (t.data || [])
      .filter((s) => s.user_id === id)
      .map((s) => ({ id: s.id, city: s.city, a: s.start_date, b: s.end_date, e: s.emoji || undefined, note: s.note || '', priv: !!s.private, close: !!s.close, nowork: !!s.nowork, maybe: !!s.maybe }));
  return {
    me: { ...me, stays: stays(uid) },
    friends: friends.map((f) => ({ ...f, stays: stays(f.id) })),
    requests: r.error ? [] : r.data || [],
    tripInvites: ti.error ? [] : ti.data || [],
    guests: tg.error ? [] : tg.data || [],
    invitesReady: !tg.error,
    meetups: mu.error ? [] : mu.data || [],
    drafts: dr.error ? [] : (dr.data || []).map((x) => ({ id: x.id, city: x.city, a: x.start_date, b: x.end_date })),
    close: cf.error ? [] : (cf.data || []).map((x) => x.friend),
    hidden: hf.error ? [] : (hf.data || []).map((x) => x.friend),
    work: wf.error ? [] : (wf.data || []).map((x) => x.friend),
    v24: !wf.error && noworkCol,
    hideReady: !hf.error,
    digest: dg.error ? null : !(dg.data && dg.data.digest === false),
    v10: !mu.error && !cf.error,
  };
}

/* trips found in emails you forwarded: gone once added or dismissed */
export async function dropDraft(id) {
  const { error } = await sb.from('trip_drafts').delete().eq('id', id);
  if (error) throw error;
}

export async function saveProfile(uid, fields) {
  if ('phone' in fields) {
    const r = await sb.from('profiles').update(fields).eq('id', uid);
    if (!r.error) return;
    delete fields.phone; // the phone column is not in the database yet
  }
  const { error } = await sb.from('profiles').update(fields).eq('id', uid);
  if (error) throw error;
}

// notes and private trips need update-4-trips.sql; until it has run, trips save without them
let tripExtras = true;
let closeCol = true; // trips for close friends need update-10
let maybeCol = true; // maybe trips need update 67
export const maybeReady = () => maybeCol && tripExtras;
let noworkCol = true; // trips for Friends (not Work) need update 24
const missingCol = (e) => e && (e.code === '42703' || e.code === 'PGRST204' || /column/i.test(e.message || ''));
function tripRow(s) {
  const r = { city: s.city, start_date: s.a, end_date: s.b, emoji: s.e || null };
  if (tripExtras) { r.note = s.note || null; r.private = !!s.priv; }
  if (tripExtras && closeCol) r.close = !!s.close;
  if (tripExtras && closeCol && noworkCol) r.nowork = !!s.nowork;
  if (tripExtras && maybeCol) r.maybe = !!s.maybe;
  return r;
}
async function tripsQuery(uid) {
  /* friends' trips from the last two months, all of your own, so you can look back at where you were */
  const q = (cols) => sb.from('trips').select(cols).or('end_date.gte.' + back(62) + (uid ? ',user_id.eq.' + uid : '')).order('start_date');
  let r = await q('id, user_id, city, start_date, end_date, emoji, note, private, close, nowork, maybe');
  if (r.error && missingCol(r.error)) { maybeCol = false; r = await q('id, user_id, city, start_date, end_date, emoji, note, private, close, nowork'); }
  if (r.error && missingCol(r.error)) { noworkCol = false; r = await q('id, user_id, city, start_date, end_date, emoji, note, private, close'); }
  if (r.error && missingCol(r.error)) { closeCol = false; r = await q('id, user_id, city, start_date, end_date, emoji, note, private'); }
  if (r.error && missingCol(r.error)) { tripExtras = false; return q('id, user_id, city, start_date, end_date, emoji'); }
  return r;
}

export async function addTrip(s) {
  let r = await sb.from('trips').insert(tripRow(s)).select('id').single();
  if (r.error && missingCol(r.error) && maybeCol) { maybeCol = false; r = await sb.from('trips').insert(tripRow(s)).select('id').single(); }
  if (r.error && missingCol(r.error) && closeCol) { closeCol = false; r = await sb.from('trips').insert(tripRow(s)).select('id').single(); }
  if (r.error && missingCol(r.error) && tripExtras) { tripExtras = false; r = await sb.from('trips').insert(tripRow(s)).select('id').single(); }
  if (r.error) throw r.error;
  return r.data.id;
}

// positions of my own places, so the server finds overlaps nearby and by country (database update 17)
export async function myPlaces(uid) {
  const t = await sb.from('trips').select('id, city, lat, cc, whole').eq('user_id', uid).gte('end_date', today());
  if (t.error) return null;
  const p = await sb.from('profiles').select('home, home_lat, home_cc').eq('id', uid).single();
  return { trips: t.data || [], me: p.error ? null : p.data };
}
export async function setTripPlace(id, f) {
  const { error } = await sb.from('trips').update(f).eq('id', id);
  if (error) throw error;
}
export async function setHomePlace(uid, f) {
  const { error } = await sb.from('profiles').update({ home_lat: f.lat, home_lon: f.lon, home_cc: f.cc }).eq('id', uid);
  if (error) throw error;
}
export async function updateTrip(id, s) {
  let r = await sb.from('trips').update(tripRow(s)).eq('id', id);
  if (r.error && missingCol(r.error) && maybeCol) { maybeCol = false; r = await sb.from('trips').update(tripRow(s)).eq('id', id); }
  if (r.error && missingCol(r.error) && closeCol) { closeCol = false; r = await sb.from('trips').update(tripRow(s)).eq('id', id); }
  if (r.error && missingCol(r.error) && tripExtras) { tripExtras = false; r = await sb.from('trips').update(tripRow(s)).eq('id', id); }
  if (r.error) throw r.error;
  // the city may have changed: forget its old position, the app sends the new one
  await sb.from('trips').update({ lat: null, lon: null, cc: null, whole: false }).eq('id', id).then(() => {}, () => {});
}


export async function deleteTrip(id) {
  const { error } = await sb.from('trips').delete().eq('id', id);
  if (error) throw error;
}

// Reload when anything I can see changes (the database only sends what my privacy rules allow)
export function watch(onChange) {
  let timer = null;
  const ping = () => {
    clearTimeout(timer);
    timer = setTimeout(onChange, 400);
  };
  const ch = sb
    .channel('overlap-live')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'trips' }, ping)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, ping)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'friendships' }, ping)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'friend_requests' }, ping)
    .subscribe();
  return () => sb.removeChannel(ch);
}

// ---------- notifications ----------

// inside the iPhone app the page talks to the phone through a small bridge; in a browser it uses web alerts
export const native = typeof window !== 'undefined' && !!window.OverlapNative && !!window.ReactNativeWebView;
if (native) document.documentElement.classList.add('native');

export const isIOS = native || /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const standalone = native || window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const pushSupported = native || ('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && !!VAPID);
/* where people download Overlap: the App Store, never TestFlight */
export const APPSTORE = 'https://apps.apple.com/app/id6836661604';

let seq = 0;
const waiting = {};
if (native) {
  window.__ovNative = (id, data) => {
    const f = waiting[id];
    if (f) { delete waiting[id]; f(data); }
  };
}
function ask(type, wait = 20000, k) {
  return new Promise((resolve) => {
    const id = ++seq;
    waiting[id] = resolve;
    window.ReactNativeWebView.postMessage(JSON.stringify(k ? { type, id, k } : { type, id }));
    setTimeout(() => { if (waiting[id]) { delete waiting[id]; resolve({ state: 'error' }); } }, wait);
  });
}
// the phone's contacts (iPhone app, contacts 1): only the numbers, sent once to find who is on Overlap
export const contactsSupported = native && !!(window.OverlapNative && window.OverlapNative.contacts);
export function contactNumbers() { return contactsSupported ? ask('contacts', 60000) : Promise.resolve({ state: 'unsupported' }); }
// contacts 2 (iPhone app from 1.3.0): names too, for the Invite sheet; asks for permission only when that sheet opens
export const contactNamesSupported = contactsSupported && !!(window.OverlapNative && window.OverlapNative.contactsv >= 2);
export function contactPeople() { return contactNamesSupported ? ask('contacts', 60000, 'names') : Promise.resolve({ state: 'unsupported' }); }
let nativeState = 'default', nativeToken = '';
async function saveToken(token) {
  const { error } = await sb.from('push_subscriptions').upsert({ endpoint: token, p256dh: '-', auth: '-' }, { onConflict: 'endpoint' });
  if (error) throw error;
}

export function openExternal(url) {
  if (native) window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'open-external', url }));
  else window.open(url, '_blank', 'noopener');
}

export function pushState() {
  // 'error' only happens once the phone already allows alerts (the token could not be refreshed): don't ask to turn them on again
  if (native) return nativeState === 'error' ? 'granted' : nativeState;
  if (!pushSupported) return isIOS && !standalone ? 'install' : 'unsupported';
  return Notification.permission; // 'default' | 'granted' | 'denied'
}

function keyBytes(b64) {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

export async function enablePush() {
  if (native) {
    const r = await ask('push-request');
    nativeState = r.state;
    if (r.token) { nativeToken = r.token; await saveToken(r.token); }
    return r.state === 'granted' ? 'granted' : r.state === 'denied' ? 'denied' : 'default';
  }
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') return perm;
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID) });
  const j = sub.toJSON();
  const { error } = await sb
    .from('push_subscriptions')
    .upsert({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth }, { onConflict: 'endpoint' });
  if (error) throw error;
  return 'granted';
}

// keep this device's alerts saved after a fresh sign-in, and learn the phone's alert setting
export async function syncPush() {
  if (native) {
    const r = await ask('push-state');
    nativeState = r.state;
    if (r.token) { nativeToken = r.token; try { await saveToken(r.token); } catch (e) {} }
    return;
  }
  if (!pushSupported || Notification.permission !== 'granted') return;
  try {
    await enablePush();
  } catch (e) {}
}

export async function disablePush() {
  if (native) {
    // the phone setting stays on; this phone just stops getting Overlap alerts until turned on again
    if (nativeToken) await sb.from('push_subscriptions').delete().eq('endpoint', nativeToken);
    nativeState = 'default';
    return;
  }
  if (!pushSupported) return;
  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.getSubscription();
  if (sub) {
    await sb.from('push_subscriptions').delete().eq('endpoint', sub.endpoint);
    await sub.unsubscribe();
  }
}

export async function deleteAccount() {
  await disablePush().catch(() => {});
  /* the photo file goes too, not only the link to it */
  try {
    const { data } = await sb.auth.getSession();
    const id = data && data.session && data.session.user.id;
    if (id) await dropFiles(sb, id);
  } catch (e) {}
  const { error } = await sb.rpc('delete_me');
  if (error) throw error;
  await sb.auth.signOut();
}

export { today };

// the phone's own share menu (iPhone app build 8 and later)
export const canShare = (native && !!window.OverlapNative.share) || (typeof navigator !== 'undefined' && !!navigator.share);
export function shareText(text) {
  if (native && window.OverlapNative.share) { window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'share', text })); return; }
  try { navigator.share({ text }).catch(() => {}); } catch (e) {}
}

// true when this account has the iPhone app (its alerts are registered from the app)
export async function hasPhoneApp() {
  const { data, error } = await sb.from('push_subscriptions').select('endpoint').eq('p256dh', '-').limit(1);
  return !error && !!(data && data.length);
}

/* profile photo: a small square jpeg with a random name, see photo.js */
export const uploadAvatar = (uid, blob) => savePhoto(sb, uid, blob);
export const removeAvatar = (uid) => dropPhoto(sb, uid);
export const moveAvatar = (uid, force) => movePhoto(sb, uid, force);

/* invite friends to one of my trips; they Join or say Not now */
export async function inviteToTrip(tripId, ids) {
  const { data, error } = await sb.rpc('invite_to_trip', { t: tripId, people: ids });
  if (error) throw error;
  return data;
}
export async function cancelTripInvite(tripId, who) {
  const { error } = await sb.rpc('cancel_trip_invite', { t: tripId, p: who });
  if (error) throw error;
}
export async function answerTripInvite(id, yes) {
  const { error } = await sb.rpc('answer_trip_invite', { i: id, yes });
  if (error) throw error;
}

/* "Let's meet?" proposals, and the close friends list (update-10) */
export async function proposeMeetup(other, day, city, note) {
  const { data, error } = await sb.rpc('propose_meetup', { other, d: day, place: city, msg: note || '' });
  if (error) throw error;
  return data;
}
export async function answerMeetup(id, yes) {
  const { error } = await sb.rpc('answer_meetup', { m: id, yes });
  if (error) throw error;
}
export async function cancelMeetup(id) {
  const { error } = await sb.rpc('cancel_meetup', { m: id });
  if (error) throw error;
}
// hide my plans from one friend (on) or show them again (off)
export async function setHidden(uid, friend, on) {
  const r = on ? await sb.from('hidden_from').insert({ owner: uid, friend }) : await sb.from('hidden_from').delete().eq('owner', uid).eq('friend', friend);
  if (r.error && r.error.code !== '23505') throw r.error;
}
/* three groups: 'best' (Besties), 'friends', 'work' (update 24) */
export async function setGroup(uid, friend, g) {
  const { error } = await sb.rpc('set_group', { f: friend, g });
  if (!error) return;
  if (g === 'work') throw error; // Work needs update 24
  await setClose(uid, friend, g === 'best');
}
/* returns 'friend', or 'sent' when it was an invite link: then the inviter still has to accept (update 37) */
export async function acceptInto(id, g) {
  const { data, error } = await sb.rpc('accept_into', { req: id, g: g || 'friends' });
  if (!error) return data || 'friend';
  if (g && g !== 'friends') throw error;
  await acceptRequest(id);
  return 'friend';
}

export async function setClose(uid, friend, on) {
  const r = on ? await sb.from('close_friends').insert({ owner: uid, friend }) : await sb.from('close_friends').delete().eq('owner', uid).eq('friend', friend);
  if (r.error && r.error.code !== '23505') throw r.error;
}

/* friends from the phone's contacts: who on Overlap saved one of these numbers (needs update 19) */
export async function findByPhones(nums) {
  const { data, error } = await sb.rpc('find_by_phones', { nums });
  if (error) throw error;
  return data || [];
}

/* which of these numbers belong to someone on Overlap (needs update 36); null if the database can't tell yet */
export async function numbersOnOverlap(nums) {
  const { data, error } = await sb.rpc('numbers_on_overlap', { nums });
  return error ? null : (data || []);
}

/* group plans: a link anyone can open and say "I'm in" (needs update 19) */
export async function makePlan(title, city, a, b, tripId) {
  const { data, error } = await sb.rpc('make_plan', { t: title, c: city, a, b, trip: tripId || null });
  if (error) throw error;
  return data;
}
export async function planInfo(code) {
  const { data, error } = await sb.rpc('plan_info', { c: code });
  if (error) return null;
  return (data && data[0]) || null;
}
export async function joinPlan(code) {
  const { error } = await sb.rpc('join_plan', { c: code });
  if (error) throw error;
}
export async function leavePlan(code) {
  const { error } = await sb.rpc('leave_plan', { c: code });
  if (error) throw error;
}

// the bell: the last alerts sent to me (friend requests, invites, plans...), newest first
export async function myNews() {
  // from_user (who the notice is about) exists after database update 30; before that, ask without it
  let { data, error } = await sb.from('notifications').select('id, title, body, url, created_at, from_user').order('id', { ascending: false }).limit(30);
  if (error) ({ data, error } = await sb.from('notifications').select('id, title, body, url, created_at').order('id', { ascending: false }).limit(30));
  if (error) return [];
  return data || [];
}

// delete lines from the bell (swipe left); needs database update 53, before that they are only hidden on this phone
export async function deleteNews(ids) {
  const { error } = await sb.from('notifications').delete().in('id', ids);
  if (error) throw error;
}

// which kinds of alerts I switched off (all on by default)
export async function getAlertsOff(uid) {
  const { data, error } = await sb.from('profiles').select('alerts_off').eq('id', uid).maybeSingle();
  if (error) throw error;
  return (data && data.alerts_off) || [];
}
export async function setAlertsOff(uid, list) {
  const { error } = await sb.from('profiles').update({ alerts_off: list }).eq('id', uid);
  if (error) throw error;
}

// friends hidden from my own calendar only (they still see me)
export async function getCalHidden() {
  const { data, error } = await sb.from('calendar_hidden').select('friend');
  if (error) throw error;
  return (data || []).map((x) => x.friend);
}
export async function setCalHidden(uid, friend, hide) {
  const q = hide
    ? sb.from('calendar_hidden').upsert({ owner: uid, friend }, { onConflict: 'owner,friend', ignoreDuplicates: true })
    : sb.from('calendar_hidden').delete().eq('owner', uid).eq('friend', friend);
  const { error } = await q;
  if (error) throw error;
}

// my own order of friends (ids, first = top)
export async function getFriendOrder(uid) {
  const { data, error } = await sb.from('profiles').select('friend_order').eq('id', uid).maybeSingle();
  if (error) throw error;
  return (data && data.friend_order) || [];
}
export async function setFriendOrder(uid, list) {
  const { error } = await sb.from('profiles').update({ friend_order: list }).eq('id', uid);
  if (error) throw error;
}

/* only the person who runs Overlap gets rows back; everyone else gets an empty list */
export async function adminUsage() {
  const { data, error } = await sb.rpc('admin_usage');
  return error ? [] : data || [];
}

// one trip hidden from chosen friends (database update 66); fails quietly until it has run
export async function tripHiddenAll() {
  const r = await sb.from('trip_hidden').select('trip_id, friend');
  if (r.error) return null;
  const m = {};
  (r.data || []).forEach((x) => { (m[x.trip_id] = m[x.trip_id] || []).push(x.friend); });
  return m;
}
export async function setTripHidden(tripId, ids) {
  const d = await sb.from('trip_hidden').delete().eq('trip_id', tripId);
  if (d.error) return false;
  if (ids && ids.length) {
    const r = await sb.from('trip_hidden').insert(ids.map((f) => ({ trip_id: tripId, friend: f })));
    if (r.error) return false;
  }
  return true;
}

// "I'm here": who is where I am today (go=false), or tell them (go=true). Needs update 68; null until it has run
export async function sayHere(go, today) {
  const { data, error } = await sb.rpc('say_here', { go, today });
  return error ? null : (data || []).map((x) => (typeof x === 'string' ? x : x.say_here));
}
