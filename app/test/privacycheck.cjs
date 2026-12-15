// Privacy choices are followed everywhere. Run with the mock server on port 5199: node app/test/privacycheck.cjs
const { chromium } = require('playwright');
const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const say = (ok, t) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'BAD ', t); };
  const open = async (q) => { const c = await b.newContext({ viewport: { width: 393, height: 852 } }), p = await c.newPage();
    await c.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    await p.addInitScript((e) => { window.__evs = e; }, [{ title: 'Lisbon', location: '', start: day(100) + 'T00:00:00Z', end: day(104) + 'T00:00:00Z', allDay: true }]);
    p.on('pageerror', (e) => say(false, 'error ' + e.message));
    await p.goto('http://localhost:5199/?ios&noreq&' + q); await p.waitForTimeout(2000); return p; };
  for (const [v, priv, close] of [['all', false, false], ['close', false, true], ['me', true, false]]) {
    const p = await open('vis=' + v);
    await p.evaluate(() => document.getElementById('calsync').click()); await p.waitForTimeout(500);
    await p.evaluate(() => document.getElementById('caladd').click()); await p.waitForTimeout(400);
    const t = await p.evaluate(() => window.__added);
    say(t && t.city === 'Lisbon' && !!t.priv === priv && !!t.close === close, 'calendar trip with "' + v + '": ' + JSON.stringify(t && { city: t.city, priv: t.priv, close: t.close }));
  }
  for (const off of [false, true]) {
    const p = await open(off ? 'syncoff' : 'x');
    await p.evaluate(() => { const x = [...document.querySelectorAll('nav button,.tabs button,button')].find((e) => /^Friends/.test(e.textContent.trim())); x.click(); }); await p.waitForTimeout(500);
    await p.evaluate(() => { const x = [...document.querySelectorAll('button')].find((e) => /invite|add friend/i.test((e.getAttribute('aria-label') || '') + e.id)); x && x.click(); }); await p.waitForTimeout(900);
    const r = await p.evaluate(() => ({ list: !!document.getElementById('ivlist'), n: window.__numsSent || 0 }));
    say(r.list && (off ? r.n === 0 : r.n > 0), 'invite friends, contacts syncing ' + (off ? 'off' : 'on') + ': ' + r.n + ' numbers sent' + (r.list ? '' : ' (sheet not opened)'));
  }
  await b.close(); process.exit(bad ? 1 : 0);
})();
