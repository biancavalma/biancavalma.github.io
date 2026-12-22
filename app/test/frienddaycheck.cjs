// In a friend's calendar, a day opens only that friend: Meet on overlap days, a plain message on the others. Mock on port 5199.
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ ...devices['iPhone 15'], viewport: { width: 393, height: 852 }, timezoneId: 'Europe/Zurich' }), p = await c.newPage(), dir = process.argv[2]; let bad = 0;
  const say = (ok, t) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'BAD ', t); };
  p.on('pageerror', (e) => say(false, e.message)); await c.route(/^https?:\/\/(?!localhost)/, (r) => r.abort()); await c.addInitScript(()=>{['xmas','ny','eas','aug'].forEach(k=>[2026,2027,2028].forEach(y=>localStorage.setItem('ov-hq-'+k+y,'1')));});
  const go = async (who = 'Mariechen') => { await p.goto('http://localhost:5199/?ios&noreq'); await p.waitForTimeout(2000); if (await p.locator('#sheet #x').isVisible()) { await p.click('#sheet #x'); await p.waitForTimeout(400); }
    await p.evaluate(()=>document.getElementById('t-fr').click()); await p.fill('#q', who); await p.waitForTimeout(400); await p.locator('[data-qcal]').first().click(); await p.waitForTimeout(900); };
  const txt = () => p.locator('#sheet').innerText();
  await go(); const hits = p.locator('.cell.hit'); say(await hits.count() > 0, 'overlap days in her calendar: ' + await hits.count());
  const d = await hits.last().getAttribute('data-d'); await hits.last().click(); await p.waitForTimeout(600); if (dir) await p.screenshot({ path: dir + '/fd1.png' });
  let t = await txt(); say(/Meet Mariechen\?/.test(t) && !/Where the others|Paola|Masha/.test(t), 'overlap day: Meet, only her');
  say((await p.locator('#mdays .on').getAttribute('data-md').catch(() => '')) === d, 'the day tapped is already chosen');
  for (const [sel, name, f, who = 'Mariechen'] of [['.cell.mine:not(.hit):not(.past)', 'a trip of hers, you are elsewhere', 2, 'Paola'], ['.cell:not(.hit):not(.mine):not(.past):not(.today)', 'a day at her home', 3]]) {
    await go(who); const x = p.locator(sel); if (!await x.count()) { console.log('--   none:', name); continue; }
    await x.nth(1).click().catch(() => x.first().click()); await p.waitForTimeout(600); if (dir) await p.screenshot({ path: dir + '/fd' + f + '.png' }); t = await txt();
    say(t.includes('Message ' + who) && !(await p.locator('#mdays').count()) && !/Where the others/.test(t) && (await p.inputValue('#mbub')).includes(who), name + ': plain message, only her'); }
  await p.goto('http://localhost:5199/?ios&noreq'); await p.waitForTimeout(2000); if (await p.locator('#sheet #x').isVisible()) { await p.click('#sheet #x'); await p.waitForTimeout(400); }
  await p.locator('.cell.mine:not(.past):visible').first().click(); await p.waitForTimeout(500); say(/Where the others are|You/.test(await txt()) && !(await p.locator('#mbub').count()), 'your own calendar opens the day as before');
  await b.close(); process.exit(bad ? 1 : 0);
})();
