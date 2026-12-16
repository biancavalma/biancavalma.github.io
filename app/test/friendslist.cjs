/* Friends, like a followers page: Besties, All friends, Map; ticks to choose Besties; the map on any day */
const {chromium,devices}=require('playwright');
const H={Venice:[45.44,12.33],Milan:[45.46,9.19],Palma:[39.57,2.65],Madrid:[40.42,-3.7],Zurich:[47.37,8.54],Pistoia:[43.93,10.92],Treviso:[45.67,12.24],Osimo:[43.48,13.48],London:[51.5,-.12],Florence:[43.77,11.25],Rome:[41.9,12.49],Paris:[48.85,2.35]};
(async()=>{const S=process.argv[2];let bad=0;const ok=(n,v)=>{console.log((v?'ok   ':'FAIL ')+n);if(!v)bad++};const b=await chromium.launch();
const open=async(u,w=393)=>{const c=await b.newContext({...devices['iPhone 15'],viewport:{width:w,height:852},timezoneId:'Europe/Zurich'}),p=await c.newPage();p.errs=[];p.on('pageerror',e=>{p.errs.push(e.message);console.log('ERR',e.message)});await c.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
await p.addInitScript(g=>{localStorage.setItem('ov-phno',String(Date.now()));localStorage.setItem('ovpal','neutro');localStorage.setItem('ov-frview','fr');localStorage.setItem('ovgeo',g)},JSON.stringify(H));await p.goto('http://localhost:5199/?ios&noreq'+u);await p.waitForTimeout(2300);await p.click('#t-fr');await p.waitForTimeout(600);return p};
let p=await open('&many&f37');const shot=async n=>{if(S)await p.screenshot({path:S+'/f_'+n+'.png'})},rows=()=>p.locator('#friends .fln').count(),wait=n=>p.waitForTimeout(n||300);
ok('order: Besties, All friends, Map',(await p.locator('.ftab').allInnerTexts()).join('|')==='Besties 15|All friends|Map');ok('opens on Besties',await rows()===15);await shot('1');
await p.click('[data-fw=all]');await wait();ok('All friends has all 37',await rows()===37);await shot('2');
await p.click('[data-fe="1"]');await wait();ok('15 ticks',await p.locator('.fck.on').count()===15);
for(const i of [1,3])await p.locator('[data-fb]').nth(i).click();await wait();const t=await p.locator('.fck.on').count();ok('two quick taps both count',Math.abs(t-15)===2||t===15);
await p.fill('#q','zeno');await wait();ok('search while choosing',await p.locator('[data-fb]').count()===1&&!await p.locator('#qfr button').count());await p.locator('[data-fb]').click();await wait();await p.fill('#q','');await wait();await shot('3');const t2=await p.locator('.fck.on').count();ok('tick from the search stays',t2!==t);
await p.click('[data-fe="0"]');await p.click('[data-fw=best]');await wait();ok('Besties list follows the ticks',await rows()===t2);
await p.locator('.fln').first().click();await wait(500);ok('a friend opens',await p.locator('.fhero').isVisible());await p.click('#sheet #x');await wait();
await p.click('[data-fw=map]');await wait(1200);ok('map, no list',await rows()===0&&await p.locator('#frmapc .wmp').count()>2);ok('starts today',/^Today/.test(await p.innerText('.mday b')));await shot('4');
const lab=async()=>(await p.locator('#frmapc .wmp').evaluateAll(l=>l.map(x=>x.getAttribute('aria-label')))).sort().join('|');const a=await lab(),vb=()=>p.getAttribute('#frmapc .wmsvg','viewBox'),v0=await vb();
for(let i=0;i<4;i++){await p.click('[data-md1="1"]');await wait(120)}await wait();ok('four days later friends have moved',a!==await lab());ok('the view stays put',v0===await vb());await shot('5');
await p.click('.mtod');await wait();ok('back to today',a===await lab());ok('no going before today',await p.locator('[data-md1="-1"]').isDisabled());
const far=await p.evaluate(()=>{const d=new Date();d.setDate(d.getDate()+13);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')});await p.fill('#mapdi',far);await wait();ok('any date can be picked',a!==await lab()&&!/^Today/.test(await p.innerText('.mday b')));
ok('Costa Rica shows',/Costa Rica/.test(await lab()+await p.innerText('#frmapc')));
await p.click('#t-cal');await wait();await p.click('#t-fr');await wait(500);ok('still the map when you come back',await p.locator('#frmapc').isVisible());await p.click('[data-fv=ov]');await wait();ok('Overlaps has its own map only',await p.locator('#ovmap').isVisible()&&!await p.locator('#frmapc').isVisible());
ok('no sideways scroll',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));ok('no errors',!p.errs.length);
p=await open('&many&f37',320);ok('small phone: tabs on one line',await p.evaluate(()=>{const l=[...document.querySelectorAll('.fbar>*')].map(x=>x.getBoundingClientRect());return l.every(r=>r.right<=innerWidth&&Math.abs(r.top-l[0].top)<6&&r.height<45)}));await shot('small');
p=await open('&many');ok('no Besties: opens on All friends',await rows()===11);await p.click('[data-fw=best]');await wait();ok('and says how to choose them',/Tap Edit/.test(await p.innerText('#friends')));ok('no errors',!p.errs.length);
p=await open('&nofr');await shot('none');ok('no friends, no errors',!p.errs.length);
await b.close();process.exit(bad?1:0)})()
