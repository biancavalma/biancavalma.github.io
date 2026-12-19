/* the map on Friends and Overlaps: pins, zoom, tap, and no outside request */
const {chromium,devices}=require('playwright');
const G={Florence:[43.77,11.25,'IT'],Lisbon:[38.72,-9.14,'PT'],Vienna:[48.21,16.37,'AT'],Madrid:[40.42,-3.7,'ES'],Zurich:[47.37,8.54,'CH'],Milan:[45.46,9.19,'IT'],Rome:[41.9,12.49,'IT'],Pistoia:[43.93,10.92,'IT'],Venice:[45.44,12.33,'IT'],London:[51.5,-.12,'GB'],Paris:[48.85,2.35,'FR'],Naples:[40.85,14.27,'IT'],Berlin:[52.52,13.4,'DE']};
(async()=>{const S=process.argv[2];let bad=0;const ok=(n,v)=>{console.log((v?'ok   ':'FAIL ')+n);if(!v)bad++};
const b=await chromium.launch(),c=await b.newContext({...devices['iPhone 15'],viewport:{width:393,height:852},timezoneId:'Europe/Zurich'}),p=await c.newPage();let err=0,out=[];p.on('pageerror',e=>{err++;console.log('ERR',e.message)});
await c.route(/^https?:\/\/(?!localhost)/,r=>{out.push(r.request().url());r.abort()});
await p.addInitScript(g=>{localStorage.setItem('ov-phno',String(Date.now()));localStorage.setItem('ovgeo',g)},JSON.stringify(G));await p.goto('http://localhost:5199/?ios&noreq&many');await p.waitForTimeout(2500);
const shot=async n=>{if(S)await p.screenshot({path:S+'/m_'+n+'.png'})};
await p.click('#t-fr');await p.waitForTimeout(600);out=[];
await p.click('[data-fv=fr]');await p.waitForTimeout(300);ok('no friends map on Friends',await p.locator('#frmapc:visible').count()===0);
for(const v of ['ov']){await p.click('[data-fv='+v+']');await p.waitForTimeout(400);await p.waitForTimeout(900);const M=v==='fr'?'#frmapc ':'#ovmap ';if(v==='ov'){ok('three overlaps first',await p.locator('#ovlist .ovtrip').count()===3)}
 ok(v+' pins',await p.locator(M+'.wmp').count()>0);ok(v+' no sideways scroll',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await shot(v+'1');
 const s0=await p.getAttribute(M+'.wmsvg','viewBox');await p.click(M+'.wmin');await p.waitForTimeout(200);ok(v+' closer',+(await p.getAttribute(M+'.wmsvg','viewBox')).split(' ')[2]<+s0.split(' ')[2]);await p.click(M+'.wmout');await p.waitForTimeout(200);
 const bx=await p.locator(M).boundingBox();const s1=await p.getAttribute(M+'.wmsvg','viewBox');await p.mouse.move(bx.x+30,bx.y+60);await p.mouse.down();await p.mouse.move(bx.x+60,bx.y+80,{steps:4});await p.mouse.up();await p.waitForTimeout(200);ok(v+' drag moves',s1!==await p.getAttribute(M+'.wmsvg','viewBox'));
 for(let i=0;i<9&&!await p.locator(M+'.wmc').count();i++){const q=p.locator(M+'.wmp').filter({hasNotText:'places'}),t=await q.count()?q.first():p.locator(M+'.wmp').first();const r=await t.locator('.wmf').boundingBox();await p.mouse.click(r.x+r.width/2,r.y+r.height/2);await p.waitForTimeout(300)}
 ok(v+' tap shows who',await p.locator(M+'.wml [data-mp]').count()>0);await shot(v+'2');
 if(v==='ov'){const y0=(await p.locator(M).boundingBox()).y;await p.click('#ovall');await p.waitForTimeout(300);ok('See all pushes the map down',(await p.locator(M).boundingBox()).y>y0);await shot('all');ok('the map stays as you left it',await p.locator(M+'.wmc').count()===1);await p.click('#ovall');await p.waitForTimeout(300);for(let i=0;i<9;i++){await p.click(M+'.wmout')}await p.waitForTimeout(300);await shot('world');
  await p.locator(M+'.wml [data-mp]').first().click();await p.waitForTimeout(700);ok('friend opens their calendar',/calendar/.test(await p.locator('#pills button').first().innerText()))}
 }
ok('map asks nobody outside',!out.length);if(out.length)console.log(out.slice(0,3));ok('no errors',!err);await b.close();process.exit(bad?1:0)})()
