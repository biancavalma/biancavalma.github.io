// Friends page: Overlaps shows only overlaps, Friends has where friends are going, search finds people from both.
// Run with the mock server on port 5199: node app/test/friendscheck.cjs [folder for screenshots]
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(), dir = process.argv[2]; let bad = 0;
  const say = (ok, t) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'BAD ', t); };
  const c = await b.newContext({ ...devices['iPhone 15'], timezoneId: 'Europe/Zurich' }), p = await c.newPage();
  await c.route(/^https?:\/\/(?!localhost)/, (r) => r.abort()); p.on('pageerror', (e) => say(false, e.message));
  await p.goto('http://localhost:5199/?ios&noreq'); await p.waitForTimeout(2000);
  const vis = (s) => p.locator(s).first().isVisible(), shot = async (n) => dir && p.screenshot({ path: dir + '/f' + n + '.png' });
  const going = () => p.getByText('Where friends are going').first().isVisible().catch(() => false);
  await p.click('#t-fr'); await p.click('[data-fv=ov]'); await p.waitForTimeout(500); await shot(1);
  say(await vis('#ovlist') && !(await going()) && !(await p.locator('#frov .hqc').count()), 'Overlaps: only overlaps');
  await p.fill('#q', 'Paola'); await p.waitForTimeout(900); await shot(2);
  say(await vis('#people') && !(await vis('#frov')), 'searching from Overlaps shows people');
  await p.fill('#q', ''); await p.waitForTimeout(300); say(await vis('#frov') && !(await vis('#friends')), 'clearing the box goes back to Overlaps');
  await p.fill('#q', 'Paola'); await p.waitForTimeout(300); await p.click('[data-fv=ov]'); await p.waitForTimeout(300);
  say(await vis('#frov') && (await p.inputValue('#q')) === '', 'tapping Overlaps ends the search');
  await p.click('[data-fv=fr]'); await p.waitForTimeout(500); await p.click('[data-fw=all]'); await p.waitForTimeout(300); await p.evaluate(() => document.getElementById('frgo').scrollIntoView({ block: 'center' })); await p.waitForTimeout(300); await shot(3);
  say(await going() && await vis('#friends'), 'Friends: the list, then where friends are going');
  for (let g = 0; g < 4 && !(await p.locator('#frgo [data-mt]').count()); g++) { await p.locator('#frgo .ovgo').nth(g).click(); await p.waitForTimeout(300); }
  const n = await p.locator('#frgo [data-mt]').count(); await p.locator('#frgo [data-mt]').first().click(); await p.waitForTimeout(500);
  say(await p.evaluate(() => !!window.__added), 'Me too still adds the trip (' + n + ' rows)');
  if (await p.locator('#mtall').count()) { const x = await p.locator('#frgo .ovrw').count(); await p.click('#mtall'); say(await p.locator('#frgo .ovrw').count() !== x, 'See all works'); }
  await b.close(); process.exit(bad ? 1 : 0);
})();
