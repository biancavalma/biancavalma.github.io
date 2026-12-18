/* one rule for add, edit and restore: a clash is said, and two trips on the same days both show in the calendar */
const {chromium,devices}=require('playwright');
(async()=>{const S=process.argv[2];let bad=0;const ok=(n,v)=>{console.log((v?'ok   ':'FAIL ')+n);if(!v)bad++};const b=await chromium.launch(),c=await b.newContext({...devices['iPhone SE'],viewport:{width:375,height:600},timezoneId:'Europe/Zurich'}),p=await c.newPage();p.on('pageerror',e=>ok(e.message,false));await c.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
await p.addInitScript(()=>{if(!sessionStorage.getItem('x')){sessionStorage.setItem('x',1);localStorage.clear()}localStorage.setItem('ov-phno',String(Date.now()))});await p.goto('http://localhost:5199/?noreq&nofr');await p.waitForTimeout(2200);
const add=async t=>{await p.click('#tadd');await p.waitForTimeout(500);await p.fill('#say',t);await p.waitForTimeout(300);await p.click('#saygo');await p.waitForTimeout(600);await p.locator('#sheet button:visible',{hasText:/^Add$/}).first().click();await p.waitForTimeout(900)};
const day=async d=>p.evaluate(d=>{const x=document.querySelector('[data-d="'+d+'"]');return x?x.getAttribute('aria-label'):''},d);
const seen=()=>p.evaluate(()=>{const e=document.querySelector('#sheet .clash');if(!e)return false;const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight});
const mine=()=>p.evaluate(()=>window.__ov?1:0);
await add('Genoa 15 to 17 February 2027');
/* delete Milan from its page */
await p.click('#t-me');await p.waitForTimeout(600);await p.screenshot({path:S+'/cl_me.png'});await p.locator('#v-me button,#v-me .row',{hasText:/Genoa/}).first().click();await p.waitForTimeout(700);await p.screenshot({path:S+'/cl_milan.png'});
if(await p.locator('#tmore,#more1,[aria-label="More"]').first().isVisible().catch(()=>false))await p.locator('#tmore,#more1,[aria-label="More"]').first().click();
await p.locator('#sheet button:visible',{hasText:/Delete trip/}).first().click();await p.waitForTimeout(600);if(await p.locator('#sheet button:visible',{hasText:/^Delete/}).count())await p.locator('#sheet button:visible',{hasText:/^Delete/}).first().click().catch(()=>{});await p.waitForTimeout(800);await p.keyboard.press('Escape');await p.waitForTimeout(400);
await p.click('#t-cal');await p.waitForTimeout(400);await add('Oslo 15 to 17 February 2027');ok('Oslo saved, Genoa was deleted',!await p.locator('#sheet').isVisible());
/* restore Milan */
await p.evaluate(()=>document.querySelector('#gear,[aria-label="Settings"]').click());await p.waitForTimeout(600);await p.click('#binb');await p.waitForTimeout(500);await p.locator('[data-rs]').first().click();await p.waitForTimeout(500);
const tt=await p.innerText('.binmsg').catch(()=>'');ok('restore says the clash: '+tt,/overlap with your Oslo trip/.test(tt));await p.keyboard.press('Escape');await p.waitForTimeout(500);await p.click('#t-cal');await p.waitForTimeout(600);
const l7=await day('2027-02-16'),l6=await day('2027-02-15');ok('a shared day shows both: '+l6,/Oslo/.test(l6)&&/Genoa/.test(l6));if(S)await p.screenshot({path:S+'/cl_cal.png'});await p.evaluate(()=>document.querySelector('[data-d="2027-02-16"]').scrollIntoView({block:'center'}));await p.click('[data-d="2027-02-16"]');await p.waitForTimeout(700);const dt=await p.innerText('#sheet');ok('day detail lists both',/Oslo/.test(dt)&&/Genoa/.test(dt));await p.locator('[data-myt]').first().click();await p.waitForTimeout(700);ok('the second one opens',await p.locator('#sheet button:visible',{hasText:/^Save$/}).count()===1);if(S)await p.screenshot({path:S+'/cl_open.png'});await p.locator('#sheet #x').first().click().catch(()=>p.keyboard.press('Escape'));await p.waitForTimeout(500);
/* edit London onto other overlapping days: Save says why */
await p.click('#t-me');await p.waitForTimeout(600);await p.locator('.trow,button',{hasText:/Oslo/}).first().click();await p.waitForTimeout(700);
const sv=p.locator('#sheet button:visible',{hasText:/^Save$/}).first();ok('edit page open',await sv.count()===1);await p.evaluate(()=>{document.querySelector('#sheet').scrollTop=0});
await sv.click();await p.waitForTimeout(500);const et=await p.locator('#err').innerText();ok('edit Save says the clash: '+et.split('\n')[0],/overlap with your Genoa trip/.test(et));ok('and it is on screen',await seen());if(S)await p.screenshot({path:S+'/cl_edit.png'});
await p.click('#clyes');await p.waitForTimeout(800);ok('Save anyway saves the edit',!await p.locator('#sheet').isVisible());
await b.close();process.exit(bad?1:0)})()
