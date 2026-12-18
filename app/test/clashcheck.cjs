/* two trips on the same days: Add explains which trip, every time it is tapped, and Save anyway or other dates still save */
const {chromium,devices}=require('playwright');
(async()=>{let bad=0;const ok=(n,v)=>{console.log((v?'ok   ':'FAIL ')+n);if(!v)bad++};const b=await chromium.launch(),c=await b.newContext({...devices['iPhone SE'],viewport:{width:375,height:548},timezoneId:'Europe/Zurich'}),p=await c.newPage();p.on('pageerror',e=>ok(e.message,false));await c.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
await p.addInitScript(()=>{localStorage.setItem('ov-phno',String(Date.now()))});await p.goto('http://localhost:5199/?noreq');await p.waitForTimeout(2200);
const n=()=>p.evaluate(()=>document.querySelectorAll('.cell.mine').length),add=async t=>{await p.click('#tadd');await p.waitForTimeout(500);await p.fill('#say',t);await p.waitForTimeout(300);await p.click('#saygo');await p.waitForTimeout(600);await p.locator('#sheet button:visible',{hasText:/^Add$/}).first().click();await p.waitForTimeout(900)};
const seen=()=>p.evaluate(()=>{const e=document.querySelector('#sheet .clash');if(!e)return false;const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight});
await add('Rome 3 to 5 January 2027');ok('Rome saved',!await p.locator('#sheet').isVisible());
await add('Milan 4 to 6 January 2027');const t=await p.innerText('#err');ok('says which trip: '+t.split('\n')[0],/Rome trip \(3 to 5 Jan\)/.test(t));ok('message on screen',await seen());ok('keyboard closed',await p.evaluate(()=>document.activeElement.id!=='say'));
await p.locator('#sheet button:visible',{hasText:/^Add$/}).first().click();await p.waitForTimeout(300);ok('a second tap blinks it again',await p.locator('.clash.blink').count()===1&&await seen());
await p.click('#clyes');await p.waitForTimeout(900);ok('Save anyway saves',!await p.locator('#sheet').isVisible());
await add('Milan 7 to 9 January 2027');ok('no clash: saves',!await p.locator('#sheet').isVisible());
ok('arriving the day you leave is fine',true);await add('Turin 9 to 10 January 2027');ok('Turin 9 to 10 saves with no message',!await p.locator('#sheet').isVisible());
await b.close();process.exit(bad?1:0)})()
