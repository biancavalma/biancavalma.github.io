/* the first minute of a new account: where and when only, then their own first overlap in words (vite --mode mock --port 5199, then node test/firstcheck.cjs [folder for screenshots]) */
const {chromium,devices}=require('playwright');
(async()=>{const S=process.argv[2];let bad=0;const ok=(n,v)=>{console.log((v?'ok   ':'FAIL ')+n);if(!v)bad++};
const b=await chromium.launch();
const run=async(tag,q,city,skip,vp)=>{const c=await b.newContext({...devices['iPhone 15'],viewport:vp||{width:393,height:852},deviceScaleFactor:2,timezoneId:'Europe/Zurich'}),p=await c.newPage();p.on('pageerror',e=>ok(tag+' error '+e.message,false));
 await c.route(/^https?:\/\/(?!localhost)/,r=>r.abort());const shot=n=>S?p.screenshot({path:S+'/'+tag+n+'.png'}):0;
 await p.goto('http://localhost:5199/?ios&noreq&new'+q);await p.waitForTimeout(2500);
 await p.fill('#fn','Lucia Rossi');await p.fill('#fw','Zurich');await p.fill('#fp','+41791234567');await p.click('#savew');await p.waitForTimeout(1500);await p.click('#wayes');await p.waitForTimeout(900);
 ok(tag+' only where and when',(await p.locator('#sheet .tcard:visible').count())===2);await shot('1');
 if(skip)await p.click('#onbskip');else{
  await p.fill('#fc',city);await p.waitForTimeout(300);
  if(!(await p.locator('.tcard.open[data-tc=d]').count()))await p.locator('.tcard[data-tc=d] .tch').click();await p.waitForTimeout(400);
  const day=n=>{const x=new Date(Date.now()+n*864e5);return x.toISOString().slice(0,10)};
  for(const n of [3,6]){const s='#pkg [data-d="'+day(n)+'"]';if(!(await p.locator(s).count()))await p.click('#pkn');await p.click(s);await p.waitForTimeout(250)}
  await shot('2');await p.click('#save')}
 await p.waitForTimeout(1300);await shot('3');
 return {p,c,shot}};
let r=await run('with','&inv','Florence');let t=await r.p.locator('#onby').innerText().catch(()=>'');console.log(t.replace(/\n+/g,' | '));
ok('first overlap by name',/You.* will both be in Florence/.test(t)&&/Florence with/.test(t));
await r.p.click('#onbyok');await r.p.waitForTimeout(1200);ok('then friends',await r.p.locator('#welfr, #sheet:visible').count()>0);await r.shot('4');
if(await r.p.locator('#onbno').count())await r.p.click('#onbno');await r.p.waitForTimeout(700);if(await r.p.locator('#x:visible').count())await r.p.click('#x');await r.p.waitForTimeout(1800);
ok('not twice, nothing on top',!(await r.p.locator('#onby').count())&&!(await r.p.locator('#hqpop .pop').count()));await r.shot('5');
for(const [tag,skip] of [['none',false],['skip',true]]){r=await run(tag,'','Lisbon',skip);if(await r.p.locator('#onbno').count())await r.p.click('#onbno');await r.p.waitForTimeout(700);if(await r.p.locator('#x:visible').count())await r.p.click('#x');await r.p.waitForTimeout(1500);
 t=await r.p.locator('#onby').innerText().catch(()=>'');console.log(t.replace(/\n+/g,' | '));ok(tag+' explains in words',/with a friend/.test(t));await r.shot('6');await r.p.click('#onbyok').catch(()=>{});
 /* a friend turns up later */
 await r.p.goto('http://localhost:5199/?ios&noreq');await r.p.waitForTimeout(3800);await r.shot('7');ok(tag+' later: the real one',await r.p.locator('#onby .ov1f').count()===1)}
const c=await b.newContext({...devices['iPhone 15'],timezoneId:'Europe/Zurich'}),p=await c.newPage();await c.route(/^https?:\/\/(?!localhost)/,r=>r.abort());await p.goto('http://localhost:5199/?ios&noreq');await p.waitForTimeout(3800);ok('people already on Overlap see no window',!(await p.locator('#onby').count()));
await b.close();process.exit(bad?1:0)})()
