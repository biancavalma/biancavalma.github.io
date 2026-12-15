/* Profile photos. Each photo has a random file name inside its owner's folder, so its web address
   cannot be worked out from the account: only people Overlap gives the address to can open it.
   Photos saved before 15 Dec 2026 were all called "avatar.jpg": they move by themselves when their owner opens the app. */
const B = 'avatars';
const pathOf = (url) => { const m = String(url || '').match(/\/avatars\/([^?#]+)/); return m ? decodeURIComponent(m[1]) : ''; };
const rnd = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) => x.toString(16).padStart(2, '0')).join('');

/* saves the photo under a new name; the old file goes only once the new one is in use */
async function put(sb, uid, blob, onlyIf) {
  const path = uid + '/' + rnd() + '.jpg', st = sb.storage.from(B);
  const up = await st.upload(path, blob, { upsert: false, contentType: 'image/jpeg', cacheControl: '3600' });
  if (up.error) throw up.error;
  const url = st.getPublicUrl(path).data.publicUrl;
  let q = sb.from('profiles').update({ avatar_url: url }).eq('id', uid);
  if (onlyIf) q = q.eq('avatar_url', onlyIf);
  const { data, error } = await q.select('id');
  if (error || !data || !data.length) {
    await st.remove([path]);
    if (error) throw error;
    if (onlyIf) return null; // the photo was changed on another device meanwhile: keep that one
    throw new Error('photo not saved');
  }
  return url;
}
/* removes the person's photo files except the one in use; olderThan leaves alone a file another device is saving right now */
async function sweep(sb, uid, keep, olderThan) {
  const st = sb.storage.from(B), { data, error } = await st.list(uid, { limit: 100 });
  if (error) throw error;
  const old = (data || []).filter((f) => f.name && (!olderThan || !(Date.now() - new Date(f.created_at) < olderThan)))
    .map((f) => uid + '/' + f.name).filter((p) => p !== keep);
  if (old.length) { const r = await st.remove(old); if (r.error) throw r.error; }
}
export async function savePhoto(sb, uid, blob) {
  const url = await put(sb, uid, blob);
  await sweep(sb, uid, pathOf(url)).catch(() => {});
  return url;
}
export async function dropPhoto(sb, uid) {
  const { error } = await sb.from('profiles').update({ avatar_url: null }).eq('id', uid);
  if (error) throw error;
  await sweep(sb, uid, '');
}
export async function dropFiles(sb, uid) { await sweep(sb, uid, ''); }
/* gives the photo a new address when it still has the old, guessable one, or when asked (force).
   Returns the new address, or '' when there was nothing to do. */
export async function movePhoto(sb, uid, force) {
  const r = await sb.from('profiles').select('avatar_url').eq('id', uid).maybeSingle();
  if (r.error) throw r.error;
  const now = r.data && r.data.avatar_url, path = pathOf(now);
  if (!path || path.indexOf(uid + '/') !== 0) return '';
  if (!force && path !== uid + '/avatar.jpg') { await sweep(sb, uid, path, 6e5); return ''; }
  const f = await sb.storage.from(B).download(path);
  if (f.error) throw f.error;
  if (!f.data || !f.data.size) throw new Error('empty photo');
  const url = await put(sb, uid, f.data, now);
  if (url) await sweep(sb, uid, pathOf(url)).catch(() => {});
  return url || '';
}
