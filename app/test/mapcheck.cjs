/* the Map: places first, then one person's trip along the bar (vite --mode mock --port 5199, then node test/mapcheck.cjs [folder for screenshots]) */
const {chromium,devices}=require('playwright');
const G={Florence:[43.77,11.25,'IT'],Lisbon:[38.72,-9.14,'PT'],Vienna:[48.21,16.37,'AT'],Madrid:[40.42,-3.7,'ES'],Zurich:[47.37,8.54,'CH'],Milan:[45.46,9.19,'IT'],Rome:[41.9,12.49,'IT'],Venice:[45.44,12.33,'IT'],London:[51.5,-.12,'GB'],Paris:[48.85,2.35,'FR'],Berlin:[52.52,13.4,'DE'],Barcelona:[41.39,2.17,'ES'],Copenhagen:[55.68,12.57,'DK'],'New York':[40.7,-74,'US']};
(async()=>{const S=process.argv[2];let bad=0,err=0,out=[];const ok=(n,v)=>{console.log((v?'ok   ':'FAIL ')+n);if(!v)bad++};
const b=await chromium.launch();
const open=async(q,vp,pal)=>{const c=await b.newContext({...devices['iPhone 15'],viewport:vp||{width:393,height:852},timezoneId:'Europe/Zurich'}),p=await c.newPage();p.on('pageerror',e=>{err++;console.log('ERR',e.message)});
 await c.route(/^https?:\/\/(?!localhost)/,r=>{out.push(r.request().url());r.abort()});
 await p.addInitScript(g=>{localStorage.setItem('ov-phno',String(Date.now()));localStorage.setItem('ovgeo',g)},JSON.stringify(G));
 await p.goto('http://localhost:5199/?ios&noreq&'+q);await p.waitForTimeout(2200);if(pal)await p.evaluate(x=>document.documentElement.setAttribute('data-pal',x),pal);
 await p.evaluate(()=>document.getElementById('frmapb').click());await p.waitForTimeout(600);await p.evaluate(()=>{const q=document.querySelector('.hqh button');if(q)q.click()});await p.waitForTimeout(700);return p};
const shot=async(p,n)=>{if(S)await p.screenshot({path:S+'/'+n+'.png'})};
const wide=p=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
let p=await open('mapnew',null,'neutro');out=[];
ok('places on the map',await p.locator('.mxf').count()>1);ok('list closed',await p.locator('.mxr').count()===0);{const h=await p.locator('.mxup').boundingBox();await p.mouse.move(190,h.y+20);await p.mouse.down();await p.mouse.move(190,h.y-90,{steps:6});await p.mouse.up();await p.waitForTimeout(500)}ok('pulled up',await p.locator('.mxr').count()>3);ok('no My trips on top',await p.locator('.mxme').count()===0);await shot(p,'open');await p.click('[data-mx=all]');ok('list below',await p.locator('.mxr').count()>8);ok('title',await p.locator('.mxt b').textContent()==='Next 3 months');ok('no old filter',await p.locator('text=With you').count()===0);ok('no sideways scroll',await wide(p));await shot(p,'places');
ok('map asks nobody outside',!out.length);await p.fill('#mxq','lis');ok('search',await p.locator('.mxr').count()===1);await p.fill('#mxq','Firenze');ok('Firenze finds Florence',await p.locator('.mxr').count()===1);await p.fill('#mxq','Oslo');ok('nobody there',await p.locator('.mxadd.wide').count()===1);await shot(p,'oslo');await p.click('.mxadd.wide');await p.waitForTimeout(500);await shot(p,'add');ok('new trip has the city',await p.locator('#fc').inputValue()==='Oslo');
await p.evaluate(()=>{const x=document.querySelector('#sheet [aria-label=Close],#sheet .x');if(x)x.click()});await p.waitForTimeout(500);
if(await p.locator('#sheet:visible').count())await p.keyboard.press('Escape');await p.waitForTimeout(300);
out=[];await p.fill('#mxq','');await p.click('.mxf[data-mxc=florence]');ok('city card',await p.locator('.mxone .mxr').count()>3);await p.click('.mxr:has-text("Luca")');await p.waitForTimeout(300);ok('friend trip',await p.locator('.mxrail>span').count()>4);
const slide=async(q,t)=>{const r=await q.locator('.mxrail').boundingBox(),n=await q.locator('.mxrail>span').count();await q.mouse.move(r.x+5,r.y+22);await q.mouse.down();await q.mouse.move(r.x+(t+.5)/n*r.width,r.y+22,{steps:8});await q.mouse.up();await q.waitForTimeout(450)};
await slide(p,1);ok('moves to Florence',/^Florence/.test(await p.locator('.mxnow b').textContent()));
await p.click('[data-mx=back]');await p.click('[data-mx=close]');await p.click('[data-mx=me]');await p.waitForTimeout(3000);ok('plays by itself',+await p.getAttribute('.mxrail','aria-valuenow')>0);await slide(p,5);await p.waitForTimeout(2200);ok('stops when touched',await p.getAttribute('.mxrail','aria-valuenow')==='5');await p.click('[data-mx=msg]');await p.waitForTimeout(200);ok('asks who to message',await p.locator('[data-mxm]').count()===2);await shot(p,'ask');
await p.click('[data-mxm] >> nth=1');await p.waitForTimeout(500);ok('message to the one chosen',/Marco/.test(await p.locator('#sheet').textContent()));
ok('trips ask nobody outside',!out.length);if(out.length)console.log(out);
p=await open('new');ok('new account',await wide(p));await shot(p,'new');
p=await open('nofr');await p.click('[data-mx=open]');ok('no friends',await p.locator('.mxno').count()===1);await shot(p,'nofr');
p=await open('notrips');ok('no trips yet',await p.locator('.mxup').count()===1);await shot(p,'notrips');
p=await open('mapnew',{width:320,height:568});ok('small phone fits',await wide(p));await shot(p,'small');
p=await open('mapnew',{width:1280,height:800});ok('computer fits',await wide(p));await shot(p,'desk');
ok('no errors',!err);await b.close();process.exit(bad?1:0)})()
