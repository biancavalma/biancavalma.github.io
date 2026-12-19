/* the map, hard cases: pull to refresh, places too close, unknown places, a home city, the same view after a reload, two fingers */
const {chromium,devices}=require('playwright');
const base={Florence:[43.77,11.25,'IT'],Lisbon:[38.72,-9.14,'PT'],Zurich:[47.37,8.54,'CH']};
(async()=>{let bad=0;const ok=(n,v)=>{console.log((v?'ok   ':'FAIL ')+n);if(!v)bad++};const b=await chromium.launch();
const open=async(geo,opt={})=>{const c=await b.newContext({...devices['iPhone 15'],viewport:{width:393,height:852},timezoneId:'Europe/Zurich',colorScheme:opt.dark?'dark':'light'}),p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await c.route(/^https?:\/\/(?!localhost)/,r=>r.abort());if(opt.noworld)await c.route(/world/,r=>r.abort());
 await p.addInitScript(g=>{localStorage.setItem('ov-phno',String(Date.now()));localStorage.setItem('ovgeo',g)},JSON.stringify(geo));await p.goto('http://localhost:5199/?ios&noreq&many');await p.waitForTimeout(2300);return p};
const fr=async p=>{await p.click('#t-fr');await p.click('[data-fv=ov]');await p.waitForTimeout(900)};
let p=await open(base);await fr(p);
// pull to refresh: synthetic touch going down on the map
const cdp=await p.context().newCDPSession(p),bx=await p.locator('#ovmap').boundingBox(),t=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts});
let nav=0;p.on('framenavigated',()=>nav++);await p.evaluate(()=>{window.__spin=0;new MutationObserver(m=>m.forEach(x=>{if(x.target.classList&&x.target.classList.contains('spin'))window.__spin++})).observe(document.body,{attributes:true,subtree:true,attributeFilter:['class']})});
const X=bx.x+190,Y=bx.y+60,vb=()=>p.getAttribute('#ovmap .wmsvg','viewBox');let v0=await vb();
await t('touchStart',[{x:X,y:Y,id:1}]);for(let i=1;i<9;i++)await t('touchMove',[{x:X,y:Y+i*18,id:1}]);await t('touchEnd',[]);await p.waitForTimeout(400);
ok('dragging down moves the map',v0!==await vb());ok('and does not refresh the page',!nav&&!await p.evaluate(()=>window.__spin));
v0=await vb();await t('touchStart',[{x:X-20,y:Y+90,id:1}]);await t('touchStart',[{x:X-20,y:Y+90,id:1},{x:X+20,y:Y+90,id:2}]);for(let i=1;i<7;i++)await t('touchMove',[{x:X-20-i*10,y:Y+90,id:1},{x:X+20+i*10,y:Y+90,id:2}]);await t('touchEnd',[]);await p.waitForTimeout(300);
const w0=+v0.split(' ')[2],w1=+(await vb()).split(' ')[2];ok('two fingers zoom in',w1<w0*.6);
const v1=await vb();await p.click('#t-cal');await p.waitForTimeout(300);await p.click('#t-fr');await p.waitForTimeout(400);ok('same view when you come back',v1===await vb());
await p.setViewportSize({width:852,height:393});await p.waitForTimeout(500);ok('turning the phone redraws it',Math.abs(+(await vb()).split(' ')[2]/(await p.locator('#ovmap').boundingBox()).width-w1/bx.width)<1||v1!==await vb());ok('no errors',!p.errs.length);if(p.errs.length)console.log(p.errs);
// list and map show the same places, also after looking at a friend who lives in your city
p=await open(base);const cities=async()=>(await p.locator('#ovmap .wmp').evaluateAll(l=>l.map(x=>x.getAttribute('aria-label')))).sort().join('|');await fr(p);const c0=await cities();
for(let i=0;i<11;i++){await p.click('[data-fv=fr]');await p.waitForTimeout(80);await p.click('#t-cal');await p.locator('#pills button').first().click();await p.waitForTimeout(250);await p.locator('#favs [data-p]').nth(i).click();await p.waitForTimeout(250);await fr(p);if(await cities()!==c0){ok('map unchanged after friend '+i,false);console.log(c0,'=>',await cities())}}ok('looking at a friend does not change the map',c0===await cities());
// two places 2 km apart: at full zoom the card has everyone
p=await open({Florence:[43.77,11.25,'IT'],Zurich:[43.78,11.26,'IT'],Lisbon:[43.765,11.245,'PT']});await fr(p);let n=0;while(n++<14&&!await p.locator('#ovmap .wmc').count()){const q=p.locator('#ovmap .wmp').filter({hasText:'places'}).first();if(!await q.count())break;const f=await q.locator('.wmf').boundingBox();await p.mouse.click(f.x+f.width/2,f.y+f.height/2);await p.waitForTimeout(250)}
const title=await p.locator('#ovmap .wmc b').innerText().catch(()=>'');ok('places on top of each other share one card: '+title,/,/.test(title));
// nothing known: names below, still usable
p=await open({});await fr(p);const off=await p.locator('#ovmap [data-mk]').count();ok('unknown places are listed',off>0);await p.locator('#ovmap [data-mk]').first().click();await p.waitForTimeout(200);ok('and open their card',await p.locator('#ovmap [data-mp]').count()>0);ok('no errors',!p.errs.length);
// outline cannot load
p=await open(base,{noworld:1});await fr(p);ok('no outline: no empty box',!await p.locator('#ovmap').isVisible());ok('list still there',await p.locator('#ovlist .ovtrip').count()===3);
p=await open(base,{dark:1});await fr(p);if(process.argv[2])await p.screenshot({path:process.argv[2]+'/m_dark.png'});
await b.close();process.exit(bad?1:0)})()
