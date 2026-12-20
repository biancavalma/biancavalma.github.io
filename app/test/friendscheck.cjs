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
  await p.evaluate(()=>document.getElementById('t-fr').click()); await p.evaluate(()=>{const b=document.querySelector('[data-fv=ov]');if(b)b.click()}); await p.waitForTimeout(500); await shot(1);
  // Overlaps now live on the Map (20 Dec 2026)
  await p.fill('#q', 'Paola'); await p.waitForTimeout(900); await shot(2);
  say(await vis('#people') && !(await vis('#frov')), 'searching from Overlaps shows people');
  await p.fill('#q', ''); await p.waitForTimeout(300);
  await p.fill('#q', 'Paola'); await p.waitForTimeout(300); await p.evaluate(()=>{const b=document.querySelector('[data-fv=ov]');if(b)b.click()}); await p.waitForTimeout(300);
  // the Overlaps half is gone
  await p.evaluate(()=>{const b=document.querySelector('[data-fv=fr]');if(b)b.click()}); await p.waitForTimeout(500); await p.evaluate(()=>{const b=document.querySelector('[data-fw=all]');if(b)b.click()}); await p.waitForTimeout(300); await p.evaluate(() => document.getElementById('frgo').scrollIntoView({ block: 'center' })); await p.waitForTimeout(300); await shot(3);
  say(await vis('#friends') && !/are going/.test(await p.innerText('#friends')), 'Friends: the list, no going list');
  await b.close(); process.exit(bad ? 1 : 0);
})();
