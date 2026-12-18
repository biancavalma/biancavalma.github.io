// Days with no trip say the home city, from today on, in your own calendar only. Mock server on port 5199.
const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ ...devices['iPhone 15'], viewport: { width: 393, height: 852 }, timezoneId: 'Europe/Zurich' }), p = await c.newPage(); let bad = 0;
  const say = (ok, t) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'BAD ', t); };
  p.on('pageerror', (e) => say(false, e.message)); await c.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await p.goto('http://localhost:5199/?ios&noreq'); await p.waitForTimeout(2500);
  const n = () => p.locator('.cell.homed .blab').count();
  say(await n() > 0 && (await p.locator('.cell.homed .blab').first().textContent()) === 'Zurich', 'home city on days with no trip');
  say(!(await p.locator('.cell.homed.past, .cell.homed.mine').count()), 'not in the past, not on trips');
  await p.locator('.cell.homed').nth(1).click(); await p.waitForTimeout(500); say(await p.locator('#sheet').isVisible(), 'the day still opens'); if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/hd.png' });
  await p.reload(); await p.waitForTimeout(2000); if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/hr.png' }); if (await p.locator('#sheet').isVisible()) { console.log('open on reload:', (await p.locator('#sheet').innerText()).slice(0, 80).replace(/\n/g, ' | ')); await p.mouse.click(196, 60); await p.waitForTimeout(500); } if (await p.locator('[data-f=all].fov').count()) await p.click('[data-f=all].fov', { timeout: 4000 }); await p.waitForTimeout(600); if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/ho.png' });
  say(await p.locator('.cell.hit').count() > 0, 'overlaps still yellow');
  await p.goto('http://localhost:5199/?ios&noreq&notrips'); await p.waitForTimeout(2500); say(await n() === 0, 'no trips yet: nothing shown');
  await b.close(); process.exit(bad ? 1 : 0);
})();
