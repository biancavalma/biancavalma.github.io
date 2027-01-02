// Fake database for design checks. Not used by the real app.
const d = (n) => { const x = new Date(Date.now() + n * 864e5); return x.toISOString().slice(0, 10); };
const P = new URLSearchParams(location.search);
export const configured = true, VAPID = 'x';
export const isIOS = P.has('ios'), standalone = !P.has('browser');
export const pushSupported = true, native = typeof window !== 'undefined' && !!window.OverlapNative && !!window.ReactNativeWebView, APPSTORE = P.has('tf') ? 'https://apps.apple.com/app/id6836661604' : '';
export const openExternal = (url) => { if (native) window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'open-external', url })); }, deleteAccount = async () => { signedIn = false; };
let signedIn = !P.has('out');
const db = {
  me: { avatar_url: '', id: 'me', username: P.has('new') ? '' : P.has('nofr') ? 'coco' : 'bianca', name: P.has('new') ? '' : 'Bianca Valmarana', home: P.has('new') ? '' : 'Zurich', invite_code: 'abc123', stays: (P.has('new') || P.has('notrips')) ? [] : [
    { id: 't0', city: 'Bali', a: d(-40), b: d(-20) }, { id: 't1', city: 'Florence', a: d(3), b: d(7), e: '🌻' }, { id: 't1b', city: 'Milan', a: d(7), b: d(9) }, { id: 't2', city: 'London', a: d(18), b: d(20) } ] },
  friends: (P.has('new') || P.has('nofr')) ? [] : [
    { id: 'f1', name: 'Mariechen', home: 'Florence', stays: [{ id: 'x1', city: 'Zurich', a: d(11), b: d(13) }] },
    { id: 'f2', name: 'Paola', home: 'Zurich', avatar_url: 'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8EC5FF"/><stop offset="1" stop-color="#FFD1E3"/></linearGradient></defs><rect width="40" height="40" fill="url(#g)"/><circle cx="28" cy="12" r="5" fill="#FFE14D"/><path d="M0 32l12-12 10 9 6-5 12 10v6H0z" fill="#5BA36B"/></svg>'), stays: [{ id: 'x2', city: 'Florence', a: d(5), b: d(9) }, { id: 'x3', city: 'Bali', a: d(25), b: d(40) }] },
    { id: 'f3', name: 'Masha', home: 'London', stays: [] } ],
  tripInvites: P.has('noreq') ? [] : [{ id: 'ti1', from_user: 'f1', from_name: 'Mariechen', city: 'Lisbon', start_date: d(30), end_date: d(33), emoji: '', note: '' }],
  guests: P.has('ginv') ? [{ trip_id: 't2', to_user: 'f2', status: 'pending' }] : [], invitesReady: true, v10: true, v24: true, work: ['f3'], digest: true, close: ['f2'],
  meetups: P.has('noreq') ? [] : [{ id: 'm1', from_user: 'f1', to_user: 'me', day: d(4), city: 'Florence', note: 'Aperitivo?', status: 'pending' }],
  drafts: P.has('mail') ? [{ id: 'dr1', city: 'Lisbon', a: d(40), b: d(43) }, { id: 'dr2', city: 'Rome', a: d(60), b: null }] : [],
  requests: P.has('noreq') ? [] : [{ id: 'r1', from_name: 'Giulia' }],
};
// many friends in the same places (?many), to try the Overlaps page
if (P.has('many')) {
  db.me.stays = [{ id: 't1', city: 'Florence', a: d(2), b: d(8) }, { id: 't2', city: 'Venice', a: d(8), b: d(10) }, { id: 't3', city: 'Costa Rica', a: d(11), b: d(11) }, { id: 't3b', city: 'Costa Rica', a: d(12), b: d(21) }, { id: 't4', city: 'Florence', a: d(22), b: d(26) }, { id: 't5', city: 'Paris', a: d(50), b: d(53) }];
  const f = (n, name, home, ...st) => ({ id: 'm' + n, name, home, stays: st.map((x, i) => ({ id: 'm' + n + i, city: x[0], a: d(x[1]), b: d(x[2]) })) });
  db.friends = [f(1, 'Anna', 'Florence'), f(2, 'Luca', 'Florence', ['Costa Rica', 11, 21]), f(3, 'Giulia', 'Pistoia'), f(4, 'Paola', 'Zurich', ['Florence', 2, 5]), f(5, 'Marco', 'Milan', ['Florence', 3, 4], ['Zurich', 30, 32]),
    f(6, 'Sofia', 'Rome', ['Florence', 4, 8]), f(7, 'Tommaso', 'Florence', ['Milan', 3, 3]), f(8, 'Chiara', 'Venice', ['Costa Rica', 12, 22]), f(9, 'Elena', 'London', ['Costa Rica', 14, 18], ['Zurich', 31, 34]), f(10, 'Pietro', 'Paris', ['Zurich', 40, 41]), f(11, 'Nora', 'Florence', ['Rome', 2, 3])];
  db.close = []; db.work = [];
}
// App Store screenshots (?shots): generic names and plenty of overlaps
if (P.has('shots')) {
  db.me.stays = [{ id: 't1', city: 'Florence', a: d(3), b: d(6) }, { id: 't2', city: 'Paris', a: d(11), b: d(13) }, { id: 't3', city: 'Milan', a: d(18), b: d(20) }, { id: 't4', city: 'London', a: d(29), b: d(32) }, { id: 't5', city: 'Lisbon', a: d(44), b: d(46) }];
  db.friends = [
    { id: 'f1', name: 'Anna', home: 'Florence', stays: [] },
    { id: 'f2', name: 'Giulia', home: 'Milan', stays: [] },
    { id: 'f3', name: 'Luca', home: 'London', stays: [{ id: 'x3', city: 'Paris', a: d(12), b: d(14) }] },
    { id: 'f4', name: 'Marco', home: 'Rome', stays: [{ id: 'x5', city: 'Zurich', a: d(36), b: d(37) }] },
    { id: 'f5', name: 'Sofia', home: 'Zurich', stays: [{ id: 'x6', city: 'Lisbon', a: d(43), b: d(46) }] },
  ];
  db.close = ['f2', 'f5']; db.work = [];
}
// a friend who lives in my city, and I travel (?mi): her calendar is mostly days together
if (P.has('mi')) {
  db.me.stays = [{ id: 't1', city: 'Costa Rica', a: d(0), b: d(9) }, { id: 't2', city: 'Florence', a: d(20), b: d(23) }, { id: 't3', city: 'Florence', a: d(34), b: d(37) }];
  db.friends = [{ id: 'f1', name: 'Mi', home: 'Zurich', stays: [] }, { id: 'f2', name: 'Anna', home: 'Florence', stays: [] }, { id: 'f3', name: 'Luca', home: 'Milan', stays: [{ id: 'x1', city: 'Zurich', a: d(12), b: d(14) }, { id: 'x2', city: 'Florence', a: d(35), b: d(36) }] }];
  db.close = ['f1']; db.work = [];
}
if (P.has('mapnew')) {
  db.me.stays = [{ id: 't1', city: 'Florence', a: d(4), b: d(9) }, { id: 't2', city: 'Paris', a: d(21), b: d(24) }, { id: 't3', city: 'Lisbon', a: d(41), b: d(46) }, { id: 't4', city: 'Venice', a: d(60), b: d(63) }];
  const f = (n, name, home, ...st) => ({ id: 'm' + n, name, home, stays: st.map((x, i) => ({ id: 'm' + n + i, city: x[0], a: d(x[1]), b: d(x[2]) })) });
  db.friends = [f(1, 'Anna', 'Florence', ['Paris', 22, 25]), f(2, 'Luca', 'Milan', ['Florence', 6, 10], ['Zurich', 15, 18], ['Lisbon', 40, 45], ['London', 55, 58]), f(3, 'Giulia', 'Florence'), f(4, 'Paola', 'Zurich', ['Florence', 4, 7]), f(5, 'Marco', 'Milan', ['Lisbon', 42, 50]),
    f(6, 'Sofia', 'Rome', ['Barcelona', 12, 16]), f(7, 'Tommaso', 'London', ['Zurich', 30, 32]), f(8, 'Chiara', 'Venice', ['Vienna', 33, 37]), f(9, 'Elena', 'London', ['Lisbon', 60, 66]), f(10, 'Pietro', 'Paris'), f(11, 'Nora', 'New York', ['Venice', 61, 64]), f(12, 'Matteo', 'Florence', ['Costa Rica', 10, 24]), f(13, 'Emma', 'Berlin', ['Copenhagen', 20, 23]), f(14, 'Carlo', 'Zurich'), f(15, 'Irene', 'Madrid', ['Lisbon', 28, 31])];
  db.close = ['m2']; db.work = [];
}
// as crowded as a real account (?crowd)
if (P.has('crowd')) {
  db.me.stays = [{ id: 't0', city: 'Venice', a: d(0), b: d(0) }, { id: 't1', city: 'Costa Rica', a: d(1), b: d(11) }, { id: 't2', city: 'Florence', a: d(12), b: d(16) }, { id: 't3', city: 'Paris', a: d(48), b: d(51) }];
  const homes = ['Venice', 'Venice', 'Florence', 'Florence', 'Florence', 'Florence', 'Florence', 'Florence', 'Zurich', 'Zurich', 'Zurich', 'Zurich', 'Zurich', 'Milan', 'Turin', 'Geneva', 'Lausanne', 'Bern', 'Basel', 'Verona', 'Padua', 'Bologna', 'Cortina', 'Bolzano', 'Innsbruck', 'Munich', 'Salzburg', 'Vienna', 'Lugano', 'Verbier', 'Rome', 'Paris', 'London', 'New York'];
  const nm = ['Alice', 'Bruno', 'Elisa', 'Ghita', 'Marco', 'Nina', 'Oscar', 'Pia', 'Dora', 'Cristina', 'Fabio', 'Lena', 'Tom', 'Ugo', 'Vera', 'Zoe', 'Ida', 'Leo', 'Mia', 'Noa', 'Ada', 'Gino', 'Rita', 'Sara', 'Teo', 'Eva', 'Max', 'Olga', 'Ivo', 'Lia', 'Carla', 'Remi', 'Jack', 'Kate'];
  db.friends = homes.map((h, i) => ({ id: 'c' + i, name: nm[i], home: h, stays: i === 2 || i === 4 ? [{ id: 'cs' + i, city: 'Costa Rica', a: d(2), b: d(11) }] : i === 13 ? [{ id: 'cs13', city: 'Zurich', a: d(34), b: d(37) }] : [] }));
  db.close = []; db.work = [];
}
// past trips, and one stay saved as two back-to-back trips (?crowd&past)
if (P.has('past')) db.me.stays = [{ id: 'z0', city: 'Costa Rica', a: d(0), b: d(0) }, { id: 'z1', city: 'Costa Rica', a: d(1), b: d(10) }, ...db.me.stays.filter((x) => x.a > d(10)), { id: 'z2', city: 'Rome', a: d(-20), b: d(-18) }, { id: 'z3', city: 'Bali', a: d(-60), b: d(-40) }, ...(P.has('mb') ? [{ id: 'z4', city: 'Lugano', a: d(90), b: d(92), maybe: true }] : [])];
// a maybe trip and a trip only I see (?crowd&mb)
if (P.has('mb')) {
  db.me.stays.find((x) => x.city === 'Paris').maybe = true;
  db.me.stays.push({ id: 't8', city: 'Lisbon', a: d(19), b: d(23), maybe: true }, { id: 't9', city: 'Madrid', a: d(26), b: d(29), priv: true });
}
if (P.has('lots')) { const C = ['Costa Rica', 'Florence', 'Florence', 'Florence', 'Venice', 'Naples', 'Florence', 'Athens', 'Concamarise', 'Cavaion Veronese', 'Venice', 'Valencia', 'Lisbon', 'San Francisco'];
  const n = +P.get('lots') || 14; db.me.stays = Array.from({ length: n }, (_, i) => ({ id: 'L' + i, city: C[i % C.length], a: d(1 + i * 11), b: d(4 + i * 11) })); }
export const dropDraft = async () => {};
export const maybeReady = () => !P.has('nomb');
export const sessionHint = () => (P.has('hint') ? { id: 'me' } : null);
export const session = async () => (signedIn ? { user: { id: 'me' } } : null);
export const sendCode = async () => {};
export const verifyCode = async () => { signedIn = true; return { user: { id: 'me', email: 'ghigo@example.com' } }; };
export const signOut = async () => { signedIn = false; };
export const inviteName = async () => 'Bianca';
export const inviteCard = async () => ({ initials: 'BV', friends: 4 });
export const requestByCode = async () => {}, requestByEmail = async () => {}, acceptCode = async () => {}, newInviteCode = async () => "newcode12345";
export const acceptRequest = async () => { db.requests = []; }, ignoreRequest = async () => {}, unfriend = async () => {};
export const loadAll = async () => JSON.parse(JSON.stringify(db));
export const saveProfile = async (u, f) => { db.me.name = f.name; db.me.home = f.home; if (typeof window !== 'undefined') window.__prof = f; };
export const addTrip = async (s) => { const id = 'n' + Math.random(); db.me.stays.push({ ...s, id }); if (typeof window !== 'undefined') window.__added = { ...s, id }; return id; };
export const updateTrip = async (id, s) => { const i = db.me.stays.findIndex((x) => x.id === id); if (i >= 0) db.me.stays[i] = { ...s, id }; }, deleteTrip = async () => {};
export const watch = () => () => {};
let perm = P.has('alerts') ? 'granted' : 'default';
export const pushState = () => (isIOS && !standalone ? 'install' : perm);
export const enablePush = async () => (perm = 'granted');
export const syncPush = async () => {}, disablePush = async () => { perm = 'default'; };
export const today = () => d(0);

export const searchPeople = async (q) => [{ id: 'b0', name: 'Bianca Valmarana', username: 'bianca', status: 'none' }, { id: 'x1', name: 'Marta Rossi', username: 'marta.r', status: 'none' }, { id: 'x2', name: 'Martina', username: 'tina', status: 'sent' }].filter((p) => (p.name + p.username).toLowerCase().includes(q.toLowerCase().replace('@', '')));
export const requestUser = async () => 'sent';
export const setUsername = async () => {};

export const canShare = true, shareText = (t) => console.log('share', t);

export const hasPhoneApp = async () => false;

export const uploadAvatar = async (u, b) => URL.createObjectURL(b);
export const removeAvatar = async () => {};
export const inviteToTrip = async (t, ids) => { if (typeof window !== 'undefined') window.__inv = ids; return ids.length; };
export const answerTripInvite = async () => { db.tripInvites = []; };
export const REVIEW_EMAIL = 'review.overlap@example.com';
export const signInPassword = async () => ({});
export const blockUser = async () => {};
export const reportUser = async () => {};
export const myBlocks = async () => [{ id: 'x1', name: 'Ghigo' }];
export const unblockUser = async () => {};
export const proposeMeetup = async () => 'm' + Date.now();
export const cancelMeetup = async () => {};
export const answerMeetup = async () => { db.meetups = []; };
export const setClose = async () => {};
export const setGroup = async () => {};
export const acceptInto = async () => { db.requests = []; };
export const setHidden = async () => {};
export const myPlaces = async () => null, setTripPlace = async () => {}, setHomePlace = async () => {};
export const cancelTripInvite = async () => {};
export const getCalHidden = async () => [];
export const setCalHidden = async () => {};
export const requestedIds = async () => [];
export const invitePlanCount = async () => 2;
export const invitePlans = async () => [{ city: 'Zurich', a: d(9), b: d(12) }, { city: 'Lisbon', a: d(30), b: d(35) }];
export const logError = (m, w) => console.log('error-log', m, w);
export const logEvent = (k, n) => console.log('event', k, n || 1);
export const setDigest = async () => {};
export const friendsOfFriend = async (id) => id === 'f2' ? [{ id: 'q1', name: 'Giulia Neri', home: 'Milan', common: 2, status: 'none' }, { id: 'q2', name: 'Luca', home: 'London', common: 1, status: 'none' }, { id: 'q3', name: 'Marta', home: 'Rome', common: 1, status: 'sent' }, { id: 'q4', name: 'Sofia', home: 'Paris', common: 0, status: 'none' }, { id: 'q5', name: 'Teo', home: 'Turin', common: 0, status: 'none' }] : [];
export const getSuggestable = async () => true, setSuggestable = async () => {};
export const contactsSupported = P.has('ios');
export const contactNumbers = async () => P.has('cdeny') ? ({ state: 'denied' }) : ({ state: 'granted', numbers: ['+41 79 123 45 67', '+39 333 111 2222'] });
export const findByPhones = async () => [{ id: 'x1', name: 'Marta Rossi', username: 'marta.r', status: 'none' }, { id: 'f2', name: 'Paola', username: 'paola', status: 'friend' }];
let plan = { title: 'Biennale weekend', city: 'Venice', a: d(20), b: d(22), owner_name: 'Bianca', people: ['Bianca', 'Paola'], joined: false, mine: false };
export const makePlan = async (t, c, a, b) => { plan = { ...plan, title: t, city: c, a, b, mine: true, joined: true, people: ['Bianca'] }; return 'pl123'; };
export const planInfo = async () => plan;
export const joinPlan = async () => { plan.joined = true; plan.people = plan.people.concat('You'); };
export const leavePlan = async () => { plan.joined = false; };
export const claimInvites = async () => 0;

export const deleteNews = async () => {};
const ago = (n) => new Date(Date.now() - n * 864e5).toISOString();
/* a busy week, like a real account: most of this must not show up in Activity */
const BUSY = [
  { id: 99, title: 'Bianca joined Overlap', body: 'New on Overlap', from_user: 'zz1', created_at: ago(0.5) },
  { id: 98, title: 'Paola joined your London trip', body: '', created_at: ago(2) },
  { id: 97, title: 'You overlap with Mariechen', body: 'You and Mariechen will both be in Florence, 5 to 9 Jan.', created_at: ago(3) },
  { id: 96, title: 'Overlap this week', body: '5 people added 9 trips.', created_at: ago(5) },
  { id: 95, title: 'Your friends this week', body: 'You overlap with 2 friends this week. Lore in Verbier, Jorge in Klosters, Marta in Cortina, Julia in Chamonix, Costanza in Bologna.', created_at: ago(6) },
  { id: 94, title: 'You overlap with Masha', body: 'You and Masha will both be in London, 20 to 22 Jan.', created_at: ago(8) },
  { id: 93, title: 'Masha accepted', body: '', created_at: ago(9) },
  { id: 92, title: 'You overlap with Paola', body: 'You and Paola will both be in Venice, 20 to 22 Dec.', created_at: ago(18) },
];
export const myNews = async () => P.has('busy') ? BUSY : [
  ...(P.has('here') ? [{ id: 10, title: 'Alice is in Venice', body: 'You are there too. Say hi!', url: '/', kind: 'overlaps', from_user: 'c0', created_at: new Date().toISOString() }] : []),
  { id: 9, title: 'You overlap with Ghigo', body: 'You and Ghigo will both be in Costa Rica, 27 Dec to 5 Jan.', url: '/', created_at: new Date(Date.now() - 19 * 6e4).toISOString() },
  { id: 8, title: 'You overlap with Ghigo', body: 'You and Ghigo will both be in Munich, 5 to 6 Dec.', url: '/', created_at: new Date(Date.now() - 39 * 6e4).toISOString() },
  { id: 7, title: 'You overlap with Ghigo', body: 'You and Ghigo will both be in Venice, 24 to 25 Dec.', url: '/', created_at: new Date(Date.now() - 39 * 6e4).toISOString() },
  { id: 6, title: 'You overlap with Ghigo', body: 'You and Ghigo will both be in Florence, 17 to 23 Dec.', url: '/', created_at: new Date(Date.now() - 39 * 6e4).toISOString() },
  { id: 5, title: 'You overlap with Ghigo', body: 'You and Ghigo will both be in Florence, 4 to 7 Feb.', url: '/', created_at: new Date(Date.now() - 39 * 6e4).toISOString() },
  { id: 4, title: 'You overlap with Alessandra', body: 'You and Alessandra will both be in Venice, 25 Dec.', url: '/', created_at: new Date(Date.now() - 18 * 36e5).toISOString() },
  { id: 3, title: 'Ghigo wants to share plans', body: 'Open Overlap and tap Accept to see each other\'s trips.', url: '/', created_at: new Date(Date.now() - 36e5).toISOString() },
  { id: 3.6, title: 'Alessandra: let\'s meet in Venice?', body: 'Thu 24 Dec. Open Overlap to answer.', url: '/', created_at: new Date(Date.now() - 2 * 864e5).toISOString() },
  { id: 3.5, title: 'Alessandra invites you to Valencia', body: 'Open Overlap and tap Join to add it to your calendar.', url: '/', created_at: new Date(Date.now() - 2.5 * 864e5).toISOString() },
  { id: 2, title: 'Paola will be in Florence', body: '17 to 20 Dec, when you are there too.', url: '/', created_at: new Date(Date.now() - 864e5).toISOString() },
  { id: 1, title: 'Masha accepted', body: 'You now see each other\'s trips on Overlap.', url: '/', created_at: new Date(Date.now() - 3 * 864e5).toISOString() },
];

let alOff = [];
export const getAlertsOff = async () => alOff;
export const setAlertsOff = async (u, l) => { alOff = l; };

let fo = [];
export const getFriendOrder = async () => fo;
export const setFriendOrder = async (u, l) => { fo = l; };

export const contactNamesSupported = P.has('ios');
export const contactPeople = async () => ({ state: 'granted', numbers: [], people: [{ n: 'Anna Rossi', p: ['+39 333 111 2222'] }, { n: 'Luca Marini', p: ['079 555 12 34'] }, { n: 'Paola Neri', p: ['+41 79 000 00 00'] }, { n: 'Sophie Keller', p: ['+41 78 222 33 44'] }, { n: 'Tom Becker', p: ['+49 151 2345678'] }] });
export const numbersOnOverlap = async (n) => (window.__numsSent = (window.__numsSent || 0) + n.length) && ['+41 79 000 00 00'];
export const adminUsage = async () => [{name:'Bianca',days_ago:0,trips:13,upcoming:11,friends:17},{name:'Niccolo',days_ago:1,trips:0,upcoming:0,friends:1},{name:'Flora',days_ago:1,trips:2,upcoming:1,friends:3},{name:'Alex Review',days_ago:18,trips:1,upcoming:0,friends:1}];

export const getPrivacy = async () => ({suggestable:true,searchable:true,contact_findable:true,photo_public:!/photooff/.test(location.search),default_vis:P.get('vis')||'all',contacts_sync:!P.has('syncoff')}), setPrivacy = async () => {};
export const PP_SEEN = true; /* tests skip the one-time privacy notice */

export const sayHere = async (go) => { if (!P.has('here')) return null; if (go && typeof window !== 'undefined') window.__here = true; return db.friends.slice(0, 2).map((f) => f.id); };
