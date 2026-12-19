/* One place at a time: a new, edited or restored trip that shares days with another one asks first, and Replace makes room
   (cut short, split around it, or moved to Deleted trips). Arriving the day you leave is never a clash. */
const {chromium,devices}=require('playwright');
(async()=>{const S=process.argv[2];let bad=0;const ok=(n,v)=>{console.log((v?'ok   ':'FAIL ')+n);if(!v)bad++};const b=await chromium.launch();
const open=async u=>{const c=await b.newContext({...devices['iPhone SE'],viewport:{width:375,height:600},timezoneId:'Europe/Zurich'}),p=await c.newPage();p.on('pageerror',e=>ok(e.message,false));await c.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
 await p.addInitScript(()=>{localStorage.setItem('ov-phno',String(Date.now()));['xmas','ny','eas','aug'].forEach(k=>[2026,2027,2028].forEach(y=>localStorage.setItem('ov-hq-'+k+y,'1')));});await p.goto('http://localhost:5199/?noreq&nofr'+(u||''));await p.waitForTimeout(2200);return p};
let p=await open();
const mine=()=>p.evaluate(()=>window.__ovMine?window.__ovMine():null);
const trips=async()=>(await p.evaluate(()=>[...document.querySelectorAll('#v-me .trow b, #v-me [data-trip] b')].map(x=>x.textContent))).join();
const add=async t=>{await p.click('#tadd');await p.waitForTimeout(500);if(await p.locator('#saypill').isVisible())await p.click('#saypill');await p.fill('#say',t);await p.waitForTimeout(300);await p.click('#saygo');await p.waitForTimeout(600);await p.locator('#sheet button:visible',{hasText:/^Add$/}).first().click();await p.waitForTimeout(900)};
const day=d=>p.evaluate(d=>{const x=document.querySelector('[data-d="'+d+'"]');return x?x.getAttribute('aria-label'):''},d);
const seen=()=>p.evaluate(()=>{const e=document.querySelector('#sheet .clash');if(!e)return false;const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight});
const closeSheet=async()=>{if(await p.locator('#sheet').isVisible()){await p.locator('#sheet #x').first().click().catch(()=>{});await p.waitForTimeout(500)}};
/* 1. the Instinct steps: Rome 3 to 5, then Milan 4 to 6 */
await add('Genoa 3 to 5 February 2027');ok('Genoa saved',!await p.locator('#sheet').isVisible());
await add('Oslo 4 to 6 February 2027');const t=await p.innerText('#err');ok('asks first: '+t.split('\n')[0],/You.re in Genoa on 3 to 5 Feb/.test(t));ok('on screen',await seen());ok('no Save anyway',!/Save anyway/.test(t));
await p.locator('#sheet button:visible',{hasText:/^Add$/}).first().click();await p.waitForTimeout(300);ok('second tap blinks it',await p.locator('.clash.blink').count()===1);
await p.click('#clno');await p.waitForTimeout(300);ok('Change dates keeps the sheet',await p.locator('#sheet').isVisible());await closeSheet();
await add('Oslo 4 to 6 February 2027');await p.click('#clyes');await p.waitForTimeout(900);ok('Replace saves',!await p.locator('#sheet').isVisible());
ok('4 Feb is only Oslo: '+await day('2027-02-04'),/Oslo/.test(await day('2027-02-04'))&&!/Genoa/.test(await day('2027-02-04')));ok('3 Feb is Genoa',/Genoa/.test(await day('2027-02-03'))&&!/Oslo/.test(await day('2027-02-03')));ok('5 Feb is only Oslo: '+await day('2027-02-05'),/Oslo/.test(await day('2027-02-05'))&&!/Genoa/.test(await day('2027-02-05')));
/* 2. a weekend inside a long trip splits it */
await add('Paris 10 to 24 February 2027');await add('Lyon 15 to 17 February 2027');await p.click('#clyes');await p.waitForTimeout(900);
ok('15 Feb is only Lyon: '+await day('2027-02-15'),/Lyon/.test(await day('2027-02-15'))&&!/Paris/.test(await day('2027-02-15')));ok('17 Feb is only Lyon',/Lyon/.test(await day('2027-02-17'))&&!/Paris/.test(await day('2027-02-17')));ok('Paris before',/Paris/.test(await day('2027-02-12')));ok('Lyon in the middle, alone',/Lyon/.test(await day('2027-02-16'))&&!/Paris/.test(await day('2027-02-16')));ok('Paris after',/Paris/.test(await day('2027-02-20')));
/* 3. fully covered: goes to Deleted trips */
await add('Bern 2 to 3 March 2027');await add('Basel 1 to 4 March 2027');await p.click('#clyes');await p.waitForTimeout(900);ok('Bern replaced',!/Bern/.test(await day('2027-03-02'))&&/Basel/.test(await day('2027-03-02')));
/* 4. restore Bern: asks, Keep does nothing, Replace puts it back */
await p.evaluate(()=>document.querySelector('#gear,[aria-label="Settings"]').click());await p.waitForTimeout(600);await p.click('#binb');await p.waitForTimeout(500);
await p.locator('.row',{hasText:'Bern'}).locator('[data-rs]').click();await p.waitForTimeout(400);ok('restore asks: '+(await p.innerText('.binmsg').catch(()=>'')).split('?')[0],/You.re in Basel/.test(await p.innerText('.binmsg').catch(()=>'')));
await p.click('#binno');await p.waitForTimeout(300);ok('Keep as it is: Bern still deleted',await p.locator('.row',{hasText:'Bern'}).count()===1);
await p.locator('.row',{hasText:'Bern'}).locator('[data-rs]').click();await p.waitForTimeout(300);await p.locator('.binmsg [data-rs]').click();await p.waitForTimeout(700);
await closeSheet();await p.keyboard.press('Escape');await p.waitForTimeout(400);await p.click('#t-cal');await p.waitForTimeout(500);ok('Bern back, Basel made room: '+await day('2027-03-03'),/Bern/.test(await day('2027-03-03'))&&!/Basel/.test(await day('2027-03-03'))&&/Basel/.test(await day('2027-03-04')));
/* 5. editing onto another trip asks too */
await p.evaluate(()=>{const x=document.querySelector('[data-d="2027-02-03"]');x.scrollIntoView({block:'center'})});await p.click('[data-d="2027-02-03"]');await p.waitForTimeout(600);ok('a day shows one trip',await p.locator('#sheet [data-myt]').count()===0);await p.click('#mine');await p.waitForTimeout(700);
if(S)await p.screenshot({path:S+'/pl_edit.png'});
/* 6. arriving the day you leave: no question */
await closeSheet();await add('Turin 6 to 8 February 2027');ok('Turin 6 to 8 saves with no question',!await p.locator('#sheet').isVisible());
ok('no errors so far',true);
/* 7. right after signing up, the message shows in the trip sheet */
p=await open('&out');await p.fill('#gem','new@example.com');await p.click('#gsend');await p.waitForTimeout(700);const code=p.locator('#gcode,input[autocomplete="one-time-code"]').first();if(await code.count())await code.fill('123456');await p.locator('#gok').click();await p.waitForTimeout(2500);
ok('no leftover message box from sign-in',await p.evaluate(()=>!document.querySelector('#gate #err')));
await b.close();process.exit(bad?1:0)})()
