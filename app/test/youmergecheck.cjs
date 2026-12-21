/* You page: Florence 10 and 12 with Venice 11 in between stay three separate trips, never one Florence 10 to 12 (20 Dec 2026) */
const {chromium,devices}=require('playwright');
(async()=>{const S=process.argv[2];let bad=0;const ok=(n,v)=>{console.log((v?'ok   ':'FAIL ')+n);if(!v)bad++};const b=await chromium.launch();
const open=async u=>{const c=await b.newContext({...devices['iPhone SE'],viewport:{width:375,height:600},timezoneId:'Europe/Zurich'}),p=await c.newPage();p.on('pageerror',e=>ok(e.message,false));await c.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
 await p.addInitScript(()=>{localStorage.setItem('ov-phno',String(Date.now()));['xmas','ny','eas','aug'].forEach(k=>[2026,2027,2028].forEach(y=>localStorage.setItem('ov-hq-'+k+y,'1')));});await p.goto('http://localhost:5199/?noreq&nofr'+(u||''));await p.waitForTimeout(2200);return p};
let p=await open();
const mine=()=>p.evaluate(()=>window.__ovMine?window.__ovMine():null);
const trips=async()=>(await p.evaluate(()=>[...document.querySelectorAll('#v-me .trow b, #v-me [data-trip] b')].map(x=>x.textContent))).join();
const add=async t=>{await p.click('#tadd');await p.waitForTimeout(500);if(await p.locator('#saypill').isVisible())await p.click('#saypill');await p.fill('#say',t);await p.waitForTimeout(300);await p.click('#saygo');await p.waitForTimeout(600);await p.locator('#sheet button:visible',{hasText:/^Add$/}).first().click();await p.waitForTimeout(900)};
await add('Florence 10 to 12 March 2027');await add('Venice 11 March 2027');if(await p.locator('#clyes').isVisible()){await p.click('#clyes');await p.waitForTimeout(900)}
await p.click('#t-me');await p.waitForTimeout(800);
const t=await p.evaluate(()=>[...document.querySelectorAll('#v-me .meit')].map(x=>x.textContent).join(' | '));
ok('three trips: Florence 10, Venice 11, Florence 12',/Florence, 10[^|]*\| Venice, 11[^|]*\| Florence, 12/.test(t));
ok('no Same days warning',!/Same days/.test(t));
await b.close();process.exit(bad?1:0)})();
