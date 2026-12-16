/* Whose calendar?: one friend, or one city, and a search that finds both */
const {chromium,devices}=require('playwright');
(async()=>{const S=process.argv[2];let bad=0;const ok=(n,v)=>{console.log((v?'ok   ':'FAIL ')+n);if(!v)bad++};
const b=await chromium.launch(),c=await b.newContext({...devices['iPhone 15'],viewport:{width:393,height:852},timezoneId:'Europe/Zurich'}),p=await c.newPage();let err=0;p.on('pageerror',e=>{err++;console.log('ERR',e.message)});await c.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
await p.addInitScript(()=>{localStorage.setItem('ov-phno',String(Date.now()))});await p.goto('http://localhost:5199/?ios&noreq&many');await p.waitForTimeout(2500);
const open=async()=>{await p.locator('#pills button').first().click();await p.waitForTimeout(800)},shot=async n=>{if(S)await p.screenshot({path:S+'/g_'+n+'.png'})},vis=s=>p.locator(s+':visible').count();
await open();ok('full page',await p.evaluate(()=>document.querySelector('#sheet').getBoundingClientRect().top<=0));ok('no All friends or Just me inside',await vis('#sheet [data-fo]')===0);ok('title',/Whose calendar\?/.test(await p.innerText('#sheet')));ok('no sideways scroll',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await shot('page');
const city=await p.locator('#fcty [data-c]').first().getAttribute('data-c'),name=await p.locator('#favs [data-p] b').nth(4).innerText();
await p.fill('#fq',city.toLowerCase());ok('search finds '+city,await vis('#fcty [data-c="'+city+'"]')===1);
await p.fill('#fq',name.toLowerCase());ok('search finds '+name,await vis('#favs [data-p]')>=1);
const n=await p.locator('#fcty [data-c]').count(),last=await p.locator('#fcty [data-c]').nth(n-1).getAttribute('data-c');await p.fill('#fq',last.toLowerCase());ok('search finds the last city '+last,await vis('#fcty [data-c="'+last+'"]')===1);
await p.fill('#fq','zzzz');ok('nothing found says so',await vis('#fnone')===1);await p.fill('#fq','');ok('clearing brings back both',await vis('#favs')===1&&await vis('#fcty')===1&&await vis('#fnone')===0);
if(await vis('#fallc')){await p.click('#fallc');ok('All cities shows every city',await vis('#fcty [data-c]')===n)}
await p.locator('#favs [data-p]').nth(4).click();await p.waitForTimeout(900);ok('friend calendar',(await p.locator('#pills button').first().innerText()).includes(name));await shot('friend');
await open();await p.locator('#fcty [data-c]').first().click();await p.waitForTimeout(900);ok('city calendar',(await p.locator('#pills button').first().innerText()).includes(city));await shot('city');
await open();ok('chosen city is marked',await vis('#fcty .on')===1);await p.click('#sheet #x');await p.waitForTimeout(500);await p.click('#pills .fclr');await p.waitForTimeout(500);ok('back to all',/All friends/.test(await p.locator('#pills button').first().innerText()));
ok('no errors',!err);await b.close();process.exit(bad?1:0)})()
