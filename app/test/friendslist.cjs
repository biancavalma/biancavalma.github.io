/* Friends: Besties as faces, everyone else as a list, a tap opens the friend with their trips */
const {chromium,devices}=require('playwright');
(async()=>{const S=process.argv[2];let bad=0;const ok=(n,v)=>{console.log((v?'ok   ':'FAIL ')+n);if(!v)bad++};const b=await chromium.launch();
const open=async u=>{const c=await b.newContext({...devices['iPhone 15'],viewport:{width:393,height:852},timezoneId:'Europe/Zurich'}),p=await c.newPage();p.errs=[];p.on('pageerror',e=>{p.errs.push(e.message);console.log('ERR',e.message)});await c.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
await p.addInitScript(()=>{localStorage.setItem('ov-phno',String(Date.now()));localStorage.setItem('ovpal','neutro');localStorage.setItem('ov-frview','fr')});await p.goto('http://localhost:5199/?ios&noreq'+u);await p.waitForTimeout(2300);await p.click('#t-fr');await p.click('[data-fv=fr]').catch(()=>{});await p.waitForTimeout(600);return p};
let p=await open('&many&f37');const shot=async n=>{if(S)await p.screenshot({path:S+'/f_'+n+'.png'})};
const n=await p.locator('.fgi').count(),m=await p.locator('.fln').count();ok('besties '+n+' and others '+m,n>0&&m>0&&n+m===+(await p.innerText('[data-fv=fr] b')));
ok('no pills',!/All friends/.test(await p.innerText('#friends')));ok('no sideways scroll',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await shot('top');
ok('nobody is cut off the screen',await p.evaluate(()=>[...document.querySelectorAll('.fln,.fgi')].every(x=>{const r=x.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth})));
const who=await p.locator('.fgi b').first().innerText();await p.locator('.fgi').first().click();await p.waitForTimeout(500);ok('a bestie opens',(await p.innerText('.fhero b')).startsWith(who.split(' ')[0]));
await p.click('#sheet #x');await p.waitForTimeout(400);
await p.locator('.fln:has(.flo)').first().click();await p.waitForTimeout(500);await shot('sheet');const tr=await p.locator('[data-fft]').count();ok('their trips are there: '+tr,tr>0);await p.locator('[data-fft]').first().click();await p.waitForTimeout(400);ok('a trip opens',!await p.locator('.fhero').count()&&await p.locator('#sheet').isVisible());
await p.keyboard.press('Escape');await p.waitForTimeout(400);
/* move someone into Besties */
const x=p.locator('.fln').first(),nm=await x.locator('.flt b').innerText();await x.click();await p.waitForTimeout(400);await p.click('#fmore');await p.waitForTimeout(300);await p.click('#fgrp');await p.waitForTimeout(300);await p.click('[data-gset=best]');await p.waitForTimeout(600);
ok(nm+' moves to Besties',await p.locator('.fgi').count()===n+1&&await p.locator('.fln').count()===m-1);
await p.fill('#q','zur');await p.waitForTimeout(400);ok('search is one list',await p.locator('.fgi').count()===0&&await p.locator('#friends .fln').count()>0);await shot('search');await p.fill('#q','');await p.waitForTimeout(300);ok('clearing brings Besties back',await p.locator('.fgi').count()===n+1);ok('no errors',!p.errs.length);
p=await open('&many');ok('no besties: just the list',await p.locator('.fgi').count()===0&&await p.locator('.flh').count()===0&&await p.locator('.fln').count()===11);await shot('nob');
p=await open('');ok('few friends',await p.locator('.fln,.fgi').count()>0);await shot('few');ok('no errors',!p.errs.length);
p=await open('&nofr');await shot('none');ok('no friends, no errors',!p.errs.length);
await b.close();process.exit(bad?1:0)})()
