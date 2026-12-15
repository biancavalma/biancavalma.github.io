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
  requests: P.has('noreq') ? [] : [{ id: 'r1', from_name: 'Giulia' }],
};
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

export const calendarSupported = new URLSearchParams(location.search).has('ios');
const dt = (n, h) => d(n) + 'T' + (h || '08') + ':00:00Z';
export const calendarEvents = async () => ({ state: 'granted', events: (typeof window !== 'undefined' && window.__evs) || [
  { title: 'Flight LX 318 ZRH to LHR', location: '', start: dt(6), end: dt(6, '10'), allDay: false },
  { title: 'Flight LX 325 LHR to ZRH', location: '', start: dt(9, '17'), end: dt(9, '19'), allDay: false },
  { title: 'Hotel', location: 'Hotel Arts Barcelona', start: dt(20, '00'), end: dt(24, '00'), allDay: true },
  { title: 'Lisbon', location: '', start: dt(40, '00'), end: dt(44, '00'), allDay: true },
  { title: 'Dentist', location: 'Zurich', start: dt(5), end: dt(5, '09'), allDay: false },
  // a trip with connections both ways: only Costa Rica must come out, Paris is just a stop
  { title: 'Flight AF 1615 ZRH to CDG', location: '', start: dt(60, '07'), end: dt(60, '08'), allDay: false },
  { title: 'Flight AF 430 CDG to SJO', location: '', start: dt(60, '12'), end: dt(60, '18'), allDay: false },
  { title: 'Flight AF 431 SJO to CDG', location: '', start: dt(70, '18'), end: dt(71, '09'), allDay: false },
  { title: 'Flight AF 1514 CDG to ZRH', location: '', start: dt(71, '12'), end: dt(71, '13'), allDay: false },
  // a one-way flight with no way back: never a trip
  { title: 'Flight U2 123 ZRH to NAP', location: '', start: dt(90, '09'), end: dt(90, '11'), allDay: false } ] });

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
export const myNews = async () => [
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
