// Trips from the phone's calendar: the right places come out, and nothing is looked up on the internet.
// Run with: npx vite --mode mock --port 5199   then: node app/test/calcheck.cjs
const { chromium } = require('playwright');
const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const ev = (title, location, a, b) => ({ title, location, start: day(a) + 'T00:00:00Z', end: day(b) + 'T00:00:00Z', allDay: true });
const fl = (title, n, loc) => ({ title, location: loc || '', start: day(n) + 'T08:00:00Z', end: day(n) + 'T10:00:00Z', allDay: false });
// [events, places expected]
const CASES = [
  ['round trip by flight', [fl('Flight ZRH to ATH', 100), fl('Flight ATH to ZRH', 104)], 'Athens'],
  ['italian address', [ev('Hotel', 'Via Roma 12, 50123 Firenze FI, Italy', 100, 103)], 'Florence'],
  ['german address', [ev('Hotel', 'Bahnhofstrasse 1, 80335 München, Deutschland', 100, 103)], 'Munich'],
  ['london postcode', [ev('Hotel', 'The Savoy, Strand, London WC2R 0EZ, UK', 100, 103)], 'London'],
  ['new york', [ev('Airbnb', '20 W 34th St, New York, NY 10001, USA', 100, 103)], 'New York'],
  ['hotel name with city', [ev('Hotel', 'Hotel Arts Barcelona', 100, 103)], 'Barcelona'],
  ['title in italian', [ev('Viaggio a Parigi', '', 100, 103)], 'Paris'],
  ['country', [ev('Costa Rica', '', 100, 110)], 'Costa Rica'],
  ['unknown small town is not the whole country', [ev('Workshop', 'Seestrasse 9, 8708 Xyzdorf, Switzerland', 100, 103)], ''],
  ['street named after a city', [ev('Workshop', 'Via Milano 3, 99999 Xyzdorf', 100, 103)], ''],
  ['home', [ev('Course', 'Limmatquai 1, 8001 Zürich', 100, 103)], ''],
  ['private event', [ev('Clinic stay', 'Klinik Secret, Geheimweg 5', 100, 103)], ''],
  ['dinner', [fl('Dinner', 100, 'Paris')], ''],
];
(async () => {
  const b = await chromium.launch(); let bad = 0;
  for (const [name, evs, want] of CASES) {
    const c = await b.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true }), p = await c.newPage(), out = [];
    await c.route(/^https?:\/\/(?!localhost)/, (r) => { out.push(decodeURIComponent(r.request().url())); r.abort(); });
    await p.addInitScript((e) => { window.__evs = e; }, evs);
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto('http://localhost:5199/?ios&noreq&nofr&notrips'); await p.waitForTimeout(2500);
    const before = out.length;
    await p.evaluate(() => document.getElementById('calsync').click()); await p.waitForTimeout(700);
    const got = (await p.$$eval('[data-ci] .tx b', (l) => l.map((x) => x.textContent))).join(', ');
    const sent = out.slice(before).filter((u) => /photon|komoot/.test(u));
    const ok = got === want && !sent.length && !errs.length; if (!ok) bad++;
    console.log(ok ? 'ok  ' : 'BAD ', name, '|', got || '(none)', '|', sent.length ? 'SENT ' + sent.join(' ') : 'nothing sent', errs.join(' '));
    await c.close();
  }
  await b.close(); process.exit(bad ? 1 : 0);
})();
