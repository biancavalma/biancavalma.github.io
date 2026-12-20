// Overlaps: one row per trip of yours, touching pieces joined, days always shown. Mock on port 5199.
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ ...devices['iPhone 15'], viewport: { width: 393, height: 852 }, timezoneId: 'Europe/Zurich' }), p = await c.newPage(), D = process.argv[2]; let bad = 0;
  const say = (ok, t) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'BAD ', t); };
  p.on('pageerror', (e) => say(false, e.message)); await c.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  // places near Florence, so a friend in Pistoia counts
  await c.route(/photon\.komoot\.io\/api/, (r) => { const q = decodeURIComponent(new URL(r.request().url()).searchParams.get('q')), G = { Florence: [11.25, 43.77, 'IT'], Pistoia: [10.92, 43.93, 'IT'], Zurich: [8.54, 47.37, 'CH'], Venice: [12.33, 45.44, 'IT'], Milan: [9.19, 45.46, 'IT'], Rome: [12.5, 41.9, 'IT'], London: [-0.13, 51.5, 'GB'], Paris: [2.35, 48.86, 'FR'] }[q];
    r.fulfill({ json: { features: G ? [{ geometry: { coordinates: [G[0], G[1]] }, properties: { name: q, osm_key: 'place', osm_value: 'city', type: 'city', country: G[2], countrycode: G[2] } }] : [] } }); });
  await p.goto('http://localhost:5199/?ios&noreq&many'); await p.waitForTimeout(6000); await p.evaluate(()=>document.getElementById('t-fr').click()); await p.evaluate(()=>{const b=document.querySelector('[data-fv=ov]');if(b)b.click()}); await p.waitForTimeout(500); if (D) await p.screenshot({ path: D + '/j1.png' });
  if (await p.locator('#ovall').count()) { await p.click('#ovall'); await p.waitForTimeout(300); }
  const rows = await p.$$eval('.ovtrip', (l) => l.map((x) => x.querySelector('.ovtl').innerText.replace(/\n/g, ' ') + ' ' + x.querySelector('.tog').innerText.trim() + ', ' + x.querySelector('.ovcnt').innerText)); console.log(rows.join('\n'));
  say(rows.filter((x) => /Costa Rica/.test(x)).length === 1, 'Costa Rica added in two pieces is one row'); say(rows.filter((x) => /Zurich/.test(x)).length === 2, 'visits to your city: one row per period, with days'); say(!(await p.locator('#ovhome').count()), 'no In Zurich chip');
  await p.locator('.ovtrip', { hasText: 'Costa Rica' }).locator('.ovgo').click(); await p.waitForTimeout(400); const w = await p.locator('.ovwht').innerText(); console.log(w.replace(/\n/g, ' ')); say(/Luca/.test(w) && /Chiara/.test(w) && /Elena/.test(w), 'everyone in Costa Rica together'); if (D) await p.screenshot({ path: D + '/j2.png' });
  await p.locator('.ovtrip', { hasText: 'Florence' }).first().locator('.ovgo').click(); await p.waitForTimeout(400); say(/Giulia\s*in Pistoia, /.test(await p.locator('.ovwht').innerText()), 'a friend nearby says where'); if (D) await p.screenshot({ path: D + '/j3.png' });
  await b.close(); process.exit(bad ? 1 : 0);
})();
