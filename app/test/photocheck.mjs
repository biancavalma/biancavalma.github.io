// Photos: random address, the old one stops working, and no photo is ever lost. Run: node app/test/photocheck.mjs
import { savePhoto, dropPhoto, dropFiles, movePhoto } from '../src/photo.js';
let bad = 0; const say = (ok, t) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'BAD ', t); };
const blob = (t) => new Blob([t], { type: 'image/jpeg' });
const BASE = 'https://x.supabase.co/storage/v1/object/public/avatars/';
function fake(url, files, fail = {}) {
  const S = { url, files: new Map(Object.entries(files)) };
  const st = {
    upload: async (p, b, o) => { if (fail.upload) return { error: new Error('upload') }; if (S.files.has(p) && !o.upsert) return { error: new Error('exists') }; S.files.set(p, { b, at: Date.now() }); if (fail.race) S.url = BASE + 'u1/other.jpg'; return {}; },
    getPublicUrl: (p) => ({ data: { publicUrl: BASE + p } }),
    remove: async (l) => { if (fail.remove && !l.every((p) => fail.ok && fail.ok(p))) return { error: new Error('remove') }; l.forEach((p) => S.files.delete(p)); return {}; },
    list: async (d) => ({ data: [...S.files].filter(([p]) => p.startsWith(d + '/')).map(([p, f]) => ({ name: p.slice(d.length + 1), created_at: new Date(f.at).toISOString() })) }),
    download: async (p) => (fail.download || !S.files.has(p) ? { error: new Error('download') } : { data: S.files.get(p).b }),
  };
  S.sb = { storage: { from: () => st }, from: () => ({
    select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { avatar_url: S.url } }) }) }),
    update: (v) => { const c = {}; const run = () => { if (fail.update) return { error: new Error('update') }; if (c.avatar_url !== undefined && c.avatar_url !== S.url) return { data: [] }; S.url = v.avatar_url; return { data: [{ id: 'u1' }] }; };
      const q = { eq: (k, x) => { c[k] = x; return q; }, select: async () => run(), then: (a, b) => Promise.resolve(run()).then(a, b) }; return q; } }) };
  return S;
}
const OLD = BASE + 'u1/avatar.jpg?v=1', f = (t, at = 0) => ({ b: blob(t), at });
const shown = async (S) => { const p = S.url && S.url.split('/avatars/')[1].split('?')[0]; return p && S.files.has(p) ? S.files.get(p).b.text() : null; };
const tryit = (p) => p.then((v) => v, () => 'threw');
let S = fake(OLD, { 'u1/avatar.jpg': f('me'), 'u2/avatar.jpg': f('them') });
const u = await movePhoto(S.sb, 'u1');
say(/u1\/[0-9a-f]{32}\.jpg$/.test(u) && await shown(S) === 'me' && !S.files.has('u1/avatar.jpg'), 'old photo moves: same picture, random address, old one gone');
say(S.files.has('u2/avatar.jpg'), 'other people’s photos are not touched');
say(await movePhoto(S.sb, 'u1') === '' && S.url === u, 'done once, then nothing changes');
const u2 = await movePhoto(S.sb, 'u1', true); say(u2 !== u && await shown(S) === 'me' && S.files.size === 2, '"Only friends" gives a new address');
for (const k of ['upload', 'update', 'download']) { S = fake(OLD, { 'u1/avatar.jpg': f('me') }, { [k]: 1 }); await tryit(movePhoto(S.sb, 'u1')); say(await shown(S) === 'me' && S.files.size === 1, 'if ' + k + ' fails the old photo stays'); }
S = fake(OLD, { 'u1/avatar.jpg': f('me'), 'u1/other.jpg': f('new', Date.now()) }, { race: 1 }); await movePhoto(S.sb, 'u1'); say(await shown(S) === 'new', 'changed on another device meanwhile: that photo wins');
S = fake(BASE + 'u1/a.jpg', { 'u1/a.jpg': f('me'), 'u1/avatar.jpg': f('old'), 'u1/b.jpg': f('saving', Date.now()) }); await movePhoto(S.sb, 'u1'); say(!S.files.has('u1/avatar.jpg') && S.files.has('u1/b.jpg') && await shown(S) === 'me', 'a file left behind is cleaned up later, one being saved is not');
S = fake(null, {}); say(await movePhoto(S.sb, 'u1') === '', 'no photo: nothing happens');
S = fake(OLD, { 'u1/avatar.jpg': f('me') }); await savePhoto(S.sb, 'u1', blob('new')); say(await shown(S) === 'new' && S.files.size === 1, 'new photo replaces the old one');
await dropPhoto(S.sb, 'u1'); say(S.url === null && S.files.size === 0, 'remove photo removes the file');
S = fake(OLD, { 'u1/avatar.jpg': f('me'), 'u1/x.jpg': f('x') }); await dropFiles(S.sb, 'u1'); say(S.files.size === 0, 'delete account removes every file');
process.exit(bad ? 1 : 0);
