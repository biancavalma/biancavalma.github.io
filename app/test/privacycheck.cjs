// Privacy choices are followed everywhere. Run with the mock server on port 5199: node app/test/privacycheck.cjs
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const say = (ok, t) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'BAD ', t); };
  const open = async (q) => { const c = await b.newContext({ viewport: { width: 393, height: 852 } }), p = await c.newPage();
    await c.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
    /* what an older version kept about the phone's calendar must be erased */
    await p.addInitScript(() => { if (!sessionStorage.x) { sessionStorage.x = 1; localStorage.setItem('ov-cal-hid', '[{"src":"Clinic"}]'); localStorage.setItem('ov-cal-ids', '["1"]'); } });
    p.on('pageerror', (e) => say(false, 'error ' + e.message));
    await p.goto('http://localhost:5199/?ios&noreq&' + q); await p.waitForTimeout(2000); return p; };
  for (const [v, priv, close] of [['all', false, false], ['close', false, true], ['me', true, false]]) {
    const p = await open('vis=' + v);
    /* Me too adds a trip without the New trip page: it must follow the choice too */
    await p.click('#t-fr'); await p.click('[data-fv=fr]'); await p.waitForTimeout(400);
    for (let g = 0; g < 4 && !(await p.locator('#frgo [data-mt]').count()); g++) { await p.locator('#frgo .ovgo').nth(g).click(); await p.waitForTimeout(300); }
    const city = await p.locator('#frgo .ovtrip.on .tog').first().textContent();
    await p.locator('#frgo [data-mt]').first().click(); await p.waitForTimeout(400);
    const t = await p.evaluate(() => window.__added);
    say(t && t.city === city && !!t.priv === priv && !!t.close === close, 'Me too trip with "' + v + '": ' + JSON.stringify(t && { city: t.city, priv: t.priv, close: t.close }));
  }
  for (const off of [false, true]) {
    const p = await open(off ? 'syncoff' : 'x');
    await p.evaluate(() => { const x = [...document.querySelectorAll('nav button,.tabs button,button')].find((e) => /^Friends/.test(e.textContent.trim())); x.click(); }); await p.waitForTimeout(500);
    await p.evaluate(() => { const x = [...document.querySelectorAll('button')].find((e) => /invite|add friend/i.test((e.getAttribute('aria-label') || '') + e.id)); x && x.click(); }); await p.waitForTimeout(900);
    const r = await p.evaluate(() => ({ list: !!document.getElementById('ivlist'), n: window.__numsSent || 0 }));
    say(r.list && (off ? r.n === 0 : r.n > 0), 'invite friends, contacts syncing ' + (off ? 'off' : 'on') + ': ' + r.n + ' numbers sent' + (r.list ? '' : ' (sheet not opened)'));
  }
  { const p = await open('x'); const k = await p.evaluate(() => Object.keys(localStorage).filter((x) => /^ov-cal(-|$)/.test(x)));
    say(!k.length && !(await p.getByText(/from your calendar|iPhone calendar/i).count()), 'calendar import is gone, and so is what it kept: ' + (k.join() || 'nothing left')); }
  await b.close(); process.exit(bad ? 1 : 0);
})();
