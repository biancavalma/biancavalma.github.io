/* look: glass (a) */
document.documentElement.setAttribute('data-look','a');
import { nameFromEmail } from './guessname.js';
import './style.css';
import './night.css';
import './night-fix.css';
import * as api from './api.js';
import { saintOf } from './saints.js';
import { parsePhoneNumberFromString, getCountryCallingCode } from 'libphonenumber-js/min';
import { norm, guess } from './places.js';
import { sayParse } from './say.js';
import { readBooking } from './booking.js';
import { readShot, warmShot } from './shot.js';
/* updates arrive at once: phones keep the old page for a few minutes, so compare with the newest build number and reload when it changed */
/* returns true when a newer version is loading, so nothing old is ever shown */
/* a newer version is fetched quietly and goes in when the app is put away, so it never reloads under your eyes */
var newV='';
function goNew(){var u=new URL(location.href);if(u.searchParams.get('v')===newV)return;u.searchParams.set('v',newV);newV='';location.replace(u.toString())}
function checkUpdate(){
  try{fetch(import.meta.env.BASE_URL+'version.json?t='+Date.now(),{cache:'no-store'}).then(function(r){return r.ok?r.json():null}).then(function(d){
    if(!d||!d.v||d.v===__BUILD__||d.v===newV)return;newV=d.v;
    /* nothing on screen yet but the logo: take it now, nobody sees a jump */
    if(!window.__ovUp){goNew();return}
    fetch(import.meta.env.BASE_URL,{cache:'reload'}).then(function(r){return r.text()}).then(function(h){(h.match(/\/assets\/index-[\w-]+\.(?:js|css)/g)||[]).forEach(function(a){fetch(a).catch(function(){})})}).catch(function(){});
  }).catch(function(){})}catch(e){}
}
/* anything that breaks is noted for Bianca, at most 5 different notes each time the app opens */
(function(){var sent={},n=0;function note(m,w){m=String(m||'');if(!m||sent[m]||n>=5||/Script error|ResizeObserver/.test(m))return;sent[m]=1;n++;try{api.logError&&api.logError(m,w,__BUILD__)}catch(e){}}
  window.addEventListener('error',function(e){note(e.message,(e.filename||'').split('/').pop()+':'+e.lineno+':'+e.colno)});
  window.addEventListener('unhandledrejection',function(e){var r=e.reason;note(r&&(r.message||r.error_description)||r,'promise'+(r&&r.code?' '+r.code:''))});})();
if(import.meta.env.PROD)document.addEventListener('visibilitychange',function(){if(!document.hidden){checkUpdate();return}if(!newV)return;var sh=document.getElementById('sheet'),ae=document.activeElement;if((sh&&!sh.hidden)||(ae&&/^(INPUT|TEXTAREA)$/.test(ae.tagName)))return;goNew()});

  var COL=['#9fe3c9','#ffc59e','#cbb8ff','#a6d4ff','#ffb0d0','#d3e98a','#ffd98a','#b5ead7'];
  var MN=['January','February','March','April','May','June','July','August','September','October','November','December'];
  var M3=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  var DW=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
  /* on a computer nothing says "phone" */
  var DEV=api.native||/iPhone|Android.*Mobile/i.test(navigator.userAgent)?'phone':'device';
  function $(id){return document.getElementById(id)}
  function pad(x){return x<10?'0'+x:''+x}
  function iso(y,m,d){return y+'-'+pad(m+1)+'-'+pad(d)}
  function parts(s){var a=s.split('-');return {y:+a[0],m:+a[1]-1,d:+a[2]}}
  function next(s){var p=parts(s),d=new Date(p.y,p.m,p.d+1,12);return iso(d.getFullYear(),d.getMonth(),d.getDate())}
  function day(s){var x=parts(s);return x.d+' '+M3[x.m]}
  function range(a,b){
    var x=parts(a),y=parts(b);
    /* a year shows only when it is not the coming one, so a trip put in the wrong year stands out */
    var yr=b>addDays(T,300)?' '+y.y:'';
    if(a===b)return day(a)+yr;
    var TO=' to ';
    if(x.m===y.m&&x.y===y.y)return x.d+TO+y.d+' '+M3[x.m]+yr;
    return day(a)+(x.y!==y.y&&yr?' '+x.y:'')+' to '+day(b)+yr;
  }
  /* the trip summary before saving: the year shows whenever it is not this year ("1 to 31 Jan 2027") */
  function rangeY(a,b){var x=parts(a),y=parts(b),Y=n0.getFullYear();if(x.y===Y&&y.y===Y)return range(a,b);
    if(a===b)return day(a)+' '+x.y;if(x.y!==y.y)return day(a)+' '+x.y+' to '+day(b)+' '+y.y;
    return (x.m===y.m?x.d:day(a))+' to '+day(b)+' '+y.y}
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function byStart(x,y){return x.a<y.a?-1:x.a>y.a?1:x.p-y.p}
  function cap(s){s=String(s||'').trim().slice(0,30);return s?s.charAt(0).toUpperCase()+s.slice(1):''}
  var ISO=/^\d{4}-\d{2}-\d{2}$/;
  /* every place gets a picture: the one you chose for that city before, else a suggestion, else a pin */
  /* Overlap picks the picture for each place itself: a big list of cities, regions and countries, then a few word clues, then a pin */
  function emoFor(p,city){
    var k=norm(city), st=people[p]?people[p].stays:[], i;
    if(!k)return '📍';
    for(i=st.length-1;i>=0;i--)if(st[i].e&&norm(st[i].city)===k)return st[i].e;
    return guess(city);
  }
  function ec(p,city,s){return esc(city)+(s&&s.maybe?', maybe':'')}

  /* people[0] is always the person looking at the page */
  var people=[{id:null,n:'You',home:'',stays:[]}];
  /* friends are a letter, two letters when two friends share an initial; the viewer is a pink face, with the city written under it on every day away */
  function lab(i){
    var n=String(people[i].n||'?').trim(), c=n.charAt(0).toUpperCase(), k, j, same=[];
    for(k=1;k<people.length;k++)if(k!==i){var o=String(people[k].n||'').trim().toLowerCase();if(o.charAt(0).toUpperCase()===c)same.push(o)}
    if(!same.length)return c;
    /* two friends share an initial: add the first letter where this name differs from theirs, Mariechen Mr and Masha Ms */
    var low=n.toLowerCase();
    for(j=1;j<low.length;j++)if(same.every(function(o){return o.charAt(j)!==low.charAt(j)}))return c+low.charAt(j);
    return c+(low.charAt(1)||'');
  }
  var ICOPY='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>';
  var ISHARE='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3"/><path d="M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>';
  /* invite to a trip: the person-plus icon in the grey pill next to edit and delete (design A, chosen Dec 2026) */
  var DINV='a';
  function dinvLine(){var fs=[];for(var k=1;k<people.length&&fs.length<3;k++)if(people[k]&&people[k].id)fs.push(face(k,22,false));
    return '<button type="button" class="dinvl" data-dinv="1"><span class="dinvf">'+fs.join('')+'<span class="dinvp">+</span></span>Invite a friend to this trip</button>'}
  function face(i,size,ring){
    var av=people[i]&&people[i].av;
    if(av)return '<img class="avimg'+(ring?' ring':'')+'" src="'+esc(av)+'" alt="'+esc(i===0?'You':people[i].n)+'" width="'+size+'" height="'+size+'" style="width:'+size+'px;height:'+size+'px">';
    if(i===0)return '<svg role="img" aria-label="You" width="'+size+'" height="'+size+'" viewBox="0 0 40 40" style="flex:none;display:block">'
      +'<circle cx="20" cy="20" r="'+(ring?18.5:20)+'" style="fill:var(--brand)"'+(ring?' stroke="var(--ring)" stroke-width="3"':'')+'/>'
      +'<circle cx="14" cy="18" r="2.6" style="fill:var(--face)"/><circle cx="26" cy="18" r="2.6" style="fill:var(--face)"/>'
      +'<path d="M14 24.5c2 3 10 3 12 0" fill="none" style="stroke:var(--face)" stroke-width="2.6" stroke-linecap="round"/>'
      +'<circle cx="9.5" cy="23" r="2.6" style="fill:var(--brand2)" opacity=".6"/><circle cx="30.5" cy="23" r="2.6" style="fill:var(--brand2)" opacity=".6"/></svg>';
    var t=lab(i);
    return '<svg role="img" aria-label="'+esc(people[i].n)+'" width="'+size+'" height="'+size+'" viewBox="0 0 40 40" style="flex:none;display:block">'
      +'<circle cx="20" cy="20" r="'+(ring?18.5:20)+'" fill="'+COL[i%COL.length]+'" style="fill:color-mix(in srgb,'+COL[i%COL.length]+' 50%,#EDEDF0)"'+(ring?' stroke="var(--ring)" stroke-width="3"':'')+'/>'
      +'<text x="20" y="'+(t.length>1?26.5:27.5)+'" text-anchor="middle" font-family="Figtree,sans-serif" font-weight="600" font-size="'+(t.length>1?18:22)+'" style="fill:var(--face)">'+esc(t)+'</text></svg>';
  }
  var HEART='<svg width="12" height="12" viewBox="0 0 24 24" style="fill:var(--face)" aria-hidden="true"><path d="M12 21s-8-5.2-8-11.2A4.8 4.8 0 0 1 12 7a4.8 4.8 0 0 1 8 2.8C20 15.8 12 21 12 21z"/></svg>';

  var n0=new Date(), T=iso(n0.getFullYear(),n0.getMonth(),n0.getDate());
  /* the app opens on the overlaps view (friends and yellow days); Just my calendar is one tap away */
  var setEdit=false, onlyMe=false, tab='cal', selC=null, selP=null, selD=null, q='', vy=n0.getFullYear(), vm=n0.getMonth(), sheet=null, trip=null;
  var MWHAT=[['\u2615','Coffee'],['\ud83e\udd50','Breakfast'],['\ud83c\udf5d','Lunch'],['\ud83c\udf79','Aperitivo'],['\ud83c\udf7d\ufe0f','Dinner'],['\ud83c\udf78','Drinks'],['\ud83d\udeb6\u200d\u2640\ufe0f','A walk'],['\ud83e\uddd8\u200d\u2640\ufe0f','Yoga'],['\u2728','Anything']], meetW=-1, mSorry=null, selM=null, selT=null, UP=[], uid=null, myCode='', requests=[], booted=false, tripInv=[], guests=[], invOk=false, wfSel=[], meetups=[], closeIds=[], digestOn=null, v10=false, visSel='all', meetF=0, meetD='', meetC='', meetA='', meetB='';

  function index(){
    UP=[];
    people.forEach(function(p,pi){p.stays.forEach(function(s,si){if(s.b>=T)UP.push({p:pi,i:si,city:s.city,a:s.a,b:s.b})})});
    UP.sort(byStart);
    if(selP!==null&&!people[selP])selP=null;
  }
  /* when trips overlap (a weekend in Florence inside a month in New York), the shorter one wins that day */
  /* a travel day is drawn split in two: the trip you leave on the left, the next one on the right (chosen Dec 2026) */
  function chgMode(){return 'B'}
  function stayAt(p,d){var st=people[p].stays,best=null;for(var i=0;i<st.length;i++){var x=st[i];if(x.a<=d&&x.b>=d&&(!best||(x.b>x.a?Date.parse(x.b)-Date.parse(x.a):0)<(Date.parse(best.b)-Date.parse(best.a))))best=x}
    /* a travel day (one trip ends, the next starts): the day still belongs to the trip you are leaving,
       so "20 to 22" shows the 20th, 21st and 22nd; the next trip is marked on that day and starts the day after */
    if(best&&best.a===d&&chgMode()!=='C'){for(var j=0;j<st.length;j++){var y=st[j];if(y!==best&&y.b===d&&y.a<d)return y}}
    return best}
  function tripAt(p,d){var s=stayAt(p,d);return s?s.city:null}
  function where(p,d){return tripAt(p,d)||people[p].home||null}
  function shows(p,d){
    if(selP!==null&&selP!==p)return false;
    if(selC)return where(p,d)===selC;
    return !!tripAt(p,d)||(selP!==null&&p>0&&!!area(where(0,d),where(p,d)));
  }
  /* a day counts as an overlap when you and a friend are in the same city, also when you both live there */
  function hitKind(d){
    var L=where(0,d);if(onlyMe||!L||(selC&&L!==selC))return false;var c=false;
    for(var f=1;f<people.length;f++){
      if(selP&&selP!==f)continue;
      var tr=tripAt(0,d)||tripAt(f,d), r=meets(L,where(f,d),tr||selP===f);
      if(r&&(tr||selP===f)){if(r.k!=='country')return 'h';c='c'}
    }
    return c;
  }
  function hit(d){return hitKind(d)==='h'}
  function shared(s){
    if(s.p===0)return false;
    var d=s.a<T?T:s.a,k=0;
    while(d<=s.b&&k++<200){if(area(where(0,d),s.city))return true;d=next(d)}
    return false;
  }
  function match(s){return (!selC||s.city===selC)&&(selP===null||s.p===selP)}
  /* city chips: your home first, then the cities you go to most, then the ones only friends use */
  function cities(){
    var seen={},l=[],mine={},all={};
    people.forEach(function(p,pi){
      if(p.home&&!seen[p.home]){seen[p.home]=1;l.push(p.home)}
      p.stays.forEach(function(s){all[s.city]=(all[s.city]||0)+1;if(pi===0)mine[s.city]=(mine[s.city]||0)+1});
    });
    UP.forEach(function(s){if(!seen[s.city]){seen[s.city]=1;l.push(s.city)}});
    var home=people[0].home, pos={};
    l.forEach(function(c,i){pos[c]=i});
    return l.sort(function(x,y){
      if((x===home)!==(y===home))return x===home?-1:1;
      return (mine[y]||0)-(mine[x]||0)||(all[y]||0)-(all[x]||0)||pos[x]-pos[y];
    });
  }
  function jump(){var f=UP.filter(match)[0];if(f){var p=parts(f.a>T?f.a:T);vy=p.y;vm=p.m}}


  /* pick the part of the photo you want: drag to move, pinch or slide to zoom, inside a round frame */
  function cropPhoto(file){return new Promise(function(done){
    var u=URL.createObjectURL(file),im=new Image();
    im.onerror=function(){URL.revokeObjectURL(u);toast('Could not open that photo.');done(null)};
    im.onload=function(){
      var ov=document.createElement('div');ov.className='crop';
      ov.innerHTML='<div class="crb"><div class="crt hd">Move and zoom</div><div class="crf" id="crf"><img alt="" draggable="false"></div>'
        +'<input type="range" id="crz" min="1" max="4" step="0.01" value="1" aria-label="Zoom">'
        +'<div class="crk"><button type="button" class="ghost" id="crno">Cancel</button><button type="button" class="add hd" id="cryes">Use photo</button></div></div>';
      document.body.appendChild(ov);
      var fr=ov.querySelector('#crf'),pic=fr.querySelector('img'),zr=ov.querySelector('#crz');pic.src=u;
      var F=fr.clientWidth||260,base=F/Math.min(im.width,im.height),z=1,x=0,y=0;
      function clamp(){var w=im.width*base*z,h=im.height*base*z,mx=(w-F)/2,my=(h-F)/2;x=Math.max(-mx,Math.min(mx,x));y=Math.max(-my,Math.min(my,y))}
      function draw(){clamp();var w=im.width*base*z,h=im.height*base*z;pic.style.width=w+'px';pic.style.height=h+'px';pic.style.transform='translate('+(x-(w-F)/2)+'px,'+(y-(h-F)/2)+'px)';zr.value=z}
      draw();
      var pts={},sx=0,sy=0,sd=0,sz=1,ox=0,oy=0;
      function snap(){var k=Object.keys(pts);ox=x;oy=y;sz=z;if(k.length===1){sx=pts[k[0]].x;sy=pts[k[0]].y}else if(k.length>=2){var a=pts[k[0]],b=pts[k[1]];sd=Math.hypot(a.x-b.x,a.y-b.y);sx=(a.x+b.x)/2;sy=(a.y+b.y)/2}}
      fr.addEventListener('pointerdown',function(ev){fr.setPointerCapture(ev.pointerId);pts[ev.pointerId]={x:ev.clientX,y:ev.clientY};snap()});
      fr.addEventListener('pointermove',function(ev){if(!pts[ev.pointerId])return;pts[ev.pointerId]={x:ev.clientX,y:ev.clientY};var k=Object.keys(pts);
        if(k.length===1){x=ox+ev.clientX-sx;y=oy+ev.clientY-sy}
        else{var a=pts[k[0]],b=pts[k[1]],d=Math.hypot(a.x-b.x,a.y-b.y);z=Math.max(1,Math.min(4,sz*d/(sd||d)));x=ox*z/sz+((a.x+b.x)/2-sx);y=oy*z/sz+((a.y+b.y)/2-sy)}
        draw()});
      function up(ev){delete pts[ev.pointerId];snap()}
      fr.addEventListener('pointerup',up);fr.addEventListener('pointercancel',up);
      fr.addEventListener('wheel',function(ev){ev.preventDefault();var nz=Math.max(1,Math.min(4,z*(ev.deltaY<0?1.08:0.92)));x=x*nz/z;y=y*nz/z;z=nz;draw()},{passive:false});
      zr.oninput=function(){var nz=+zr.value;x=x*nz/z;y=y*nz/z;z=nz;draw()};
      function close(b){ov.remove();URL.revokeObjectURL(u);done(b)}
      ov.querySelector('#crno').onclick=function(){close(null)};
      ov.querySelector('#cryes').onclick=function(){
        var S=320,c=document.createElement('canvas');c.width=c.height=S;
        var sc=base*z,w=im.width*sc,h=im.height*sc,left=(w-F)/2-x,top=(h-F)/2-y;
        c.getContext('2d').drawImage(im,left/sc,top/sc,F/sc,F/sc,0,0,S,S);
        c.toBlob(function(b){close(b||null)},'image/jpeg',.88);
      };
    };
    im.src=u;
  })}
  /* older iPhone app versions close if you pick the camera: ask to update first */
  document.addEventListener('click',function(e){
    if(!e.target.closest('.avpick'))return;
    if(api.native&&!(window.OverlapNative&&window.OverlapNative.photo)){e.preventDefault();e.stopPropagation();toast('To add a photo, first update Overlap in the App Store.')}
  },true);
  document.addEventListener('change',function(e){
    if((e.target.id!=='avin'&&!(e.target.classList&&e.target.classList.contains('avin')))||!e.target.files||!e.target.files[0])return;
    if(people[0].avCol===false){toast('Not available yet. Try again later.');return}
    var f0=e.target.files[0];e.target.value='';
    cropPhoto(f0).then(function(b){if(!b)return;toast('Uploading photo…');
    return Promise.resolve(b).then(function(b){return api.uploadAvatar(people[0].id,b)}).then(function(url){people[0].av=url;var wa=sheet==='hello'&&document.querySelector('#sheet .welav');if(wa){var t=document.querySelector('#sheet .welavt');wa.outerHTML=welAv().replace(/<span class="welavt">.*<\/span>$/,'');if(t)t.textContent='Looking good'}else renderAll();toast('Photo saved')},function(err){var m=String(err&&(err.message||err.error||err.statusCode)||'').slice(0,90);toast('Could not save the photo'+(m?': '+m:'. Try again.'));try{console.error(err)}catch(e){}})});
  });
  document.addEventListener('click',function(e){
    if(!e.target.closest('#avrm'))return;
    api.removeAvatar(people[0].id).then(function(){people[0].av='';renderAll();toast('Photo removed')},function(){toast('Could not remove it, try again.')});
  });
  /* a photo saved with the old, guessable address gets a new one by itself; it also changes when you choose "Only friends",
     so people who saw it before lose the old address. The photo stays the same, and the old file goes only after the new one works */
  function moveAv(force){if(!api.moveAvatar||!people[0].id)return;
    api.moveAvatar(people[0].id,force===true).then(function(u){if(u){people[0].av=u;renderAll()}},function(e){try{if(api.logError)api.logError('photo move: '+String(e&&(e.message||e)||'').slice(0,120),'moveAv')}catch(x){}})}
  /* the logo always takes you home: the calendar, at today */
  /* on the calendar the title is the month: a tap opens the full calendar (31 Dec 2026, simpler top); the logo goes to today */
  function calTitle(){var bt=$('brandt');if(!bt||tab!=='cal')return;var h=MN[vm]+(vy!==n0.getFullYear()?' <i>'+vy+'</i>':'')+'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';if(bt._h!==h){bt._h=h;bt.innerHTML=h}}
  document.querySelector('#app .brand').onclick=function(e){if(tab==='cal'&&!sheet&&e&&e.target&&e.target.closest&&e.target.closest('#brandt')){tap();$('yearb').onclick();return}sheet=null;selD=null;renderSheet();if(tab!=='cal')$('t-cal').click();vy=n0.getFullYear();vm=n0.getMonth();lastKey=vy+'-'+vm;top0(true)};
  $('yearb').onclick=function(){yv=vy;sheet='year';selD=null;renderSheet()};
  document.addEventListener('click',function(e){if(e.target.closest('#aboutb')){sheet='about';selD=null;renderSheet()}});
  function renderTop(){
    $('me').innerHTML='<span class="tbi">'+face(0,40,false)+'</span><b>You</b>';
    $('note').textContent='Only friends you accept see your plans.';
  }
  $('addf').onclick=function(){sheet=null;selD=null;tab='fr';renderAll();setTimeout(function(){var i=$('q');if(i){i.focus();i.scrollIntoView({block:'nearest'})}},50)};
  $('me').onclick=function(){setEdit=false;sheet='home';selD=null;renderSheet()};

  /* on an iPhone browser, suggest the app (until it is dismissed for a week) */
  (function(){
    if(api.native||!api.isIOS||!api.APPSTORE)return;
    var t=0;try{t=+localStorage.getItem('ov-getapp-x')||0}catch(e){}
    if(Date.now()-t<7*864e5)return;
    $('getappgo').href=api.APPSTORE;
    /* people who already use the iPhone app don't see it */
    var tries=0;(function check(){if(!uid){if(++tries<20)setTimeout(check,500);return}api.hasPhoneApp().then(function(has){$('getapp').hidden=has})})();
    $('getappx').onclick=function(){$('getapp').hidden=true;try{localStorage.setItem('ov-getapp-x',String(Date.now()))}catch(e){}};
  })();
  var TI={"map": "<svg width=\"26\" height=\"26\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M9 4.5 3.5 6.5v13L9 17.5l6 2 5.5-2v-13L15 6.5l-6-2z\"/><path d=\"M9 4.5v13M15 6.5v13\"/></svg>", "ov": "<svg viewBox=\"0 0 24 24\"><circle cx=\"9\" cy=\"12\" r=\"6.5\" style=\"fill:color-mix(in srgb,var(--brand) 40%,#fff)\"/><circle cx=\"15\" cy=\"12\" r=\"6.5\" style=\"fill:#FFE36E\"/><path d=\"M12 6.23a6.5 6.5 0 0 1 0 11.54a6.5 6.5 0 0 1 0-11.54z\" style=\"fill:var(--brand)\"/></svg>", "cal": "<svg width=\"26\" height=\"26\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><rect x=\"3.5\" y=\"5\" width=\"17\" height=\"15.5\" rx=\"3.5\"/><path d=\"M8 3v4M16 3v4M3.5 10h17\"/></svg>", "fr": "<svg width=\"26\" height=\"26\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><circle cx=\"9\" cy=\"8.5\" r=\"3.3\"/><path d=\"M2.8 19.5c.9-3.3 3.3-5.1 6.2-5.1s5.3 1.8 6.2 5.1\"/><path d=\"M15.2 5.4a3.2 3.2 0 0 1 0 6.2M17.6 14.7c1.9.6 3.1 2.3 3.6 4.8\"/></svg>"};
  function renderTabs(){
    if(tab==='ov')tab='fr';
    /* the page's name at the top left, like other social apps, with the smiling pins before it */
    var bt=$('brandt');if(bt){bt._h='';if(tab==='cal')calTitle();else bt.textContent=tab==='me'?'You':tab==='map'?'Map':tab==='act'?'Activity':'Friends'}
    $('v-act').hidden=tab!=='act';$('bell').classList.toggle('on',tab==='act');$('app').classList.toggle('onyou',tab==='me');['ov','cal','fr','map','me'].forEach(function(t){$('t-'+t).className='tab'+(tab===t?' on':'');$('v-'+t).hidden=tab!==t});$('mapbk').hidden=tab!=='map';$('frtop').classList.toggle('on',tab==='fr');$('frdot').hidden=!requests.length||tab==='fr';setHdr();$('app').classList.toggle('oncal',tab==='cal');document.body.classList.toggle('oncal',tab==='cal');
    /* Friends badge: only overlaps not seen yet; opening Friends marks them all as seen, so the number goes away */
    var ovk=overlaps().map(function(r){return ((people[r.p]||{}).id||r.p)+'|'+r.city+'|'+r.a}),seen=null;
    try{seen=JSON.parse(localStorage.getItem('ov-ovseen')||'null')}catch(e){}
    if(!seen||tab==='map'||!people.length||people.length<2&&!ovk.length){if(people.length>1||ovk.length||tab==='map'){seen=ovk.slice();try{localStorage.setItem('ov-ovseen',JSON.stringify(seen))}catch(e){}}else seen=seen||[]}
    var nov=ovk.filter(function(k){return seen.indexOf(k)<0}).length;
    /* no badge before you add a trip of your own: it only adds noise on day one */
    if(!people[0]||!people[0].stays.length){if(ovk.length)try{localStorage.setItem('ov-ovseen',JSON.stringify(ovk))}catch(e){}nov=0}
    
    $('t-cal').innerHTML='<span class="ti">'+TI.cal+'</span><span class="tl">Calendar</span>';
    $('t-map').innerHTML='<span class="ti">'+TI.map+(nov?'<b class="badge">'+nov+'</b>':'')+'</span><span class="tl">Map</span>';
    $('t-fr').innerHTML='<span class="ti">'+TI.fr+'</span><span class="tl">Friends</span>';
    var m0=people[0],phd=!!(ready&&m0&&m0.id&&!m0.av&&m0.avCol!==false);
    $('t-me').innerHTML='<span class="ti tme">'+face(0,28,false)+(phd?'<b class="medot" aria-label="Add your photo"></b>':'')+'</span><span class="tl">You</span>';
  }
  $('t-ov').onclick=function(){tab='ov';renderAll();top0()};
  $('t-me').onclick=function(){tab='me';renderAll();top0()};
  /* friends open from You; the arrow at the top goes back */
  document.addEventListener('click',function(e){var b=e.target.closest('#mefrb,#mebsb');if(b){tap();tab='fr';frView='fr';fView=b.id==='mebsb'?'best':'all';renderAll();top0()}});
  $('frback').onclick=function(){tap();tab='me';renderAll();top0()};$('frback').hidden=true;
  var mapOv=false,mapOvAll=true;
  /* Map: places where you could see someone in the next 3 months (see mxShow) */
  /* the map opens from You and from Friends: first where you overlap, then Play for your own trips; the arrow goes back */
  var mapFrom='me';
  function openMap(from){tap();mapFrom=from;tab='map';if(typeof MX!=='undefined'){MX.mode='pl';MX.open=0;MX.city='';MX.q='';$('mxh').innerHTML=''}renderAll();top0()}
  $('frtop').onclick=function(){tap();$('t-fr').click()};
  $('mapbk').onclick=function(){tap();tab=mapFrom;renderAll();top0()};
  function renderMap(){document.body.classList.toggle('onmap',tab==='map');if(tab!=='map')return;mapFit();mxShow()}
  /* the map ends exactly where the menu starts, so its card is never under the menu */
  function mapFit(){var m=$('mapc');if(!m||tab!=='map')return;var tb=document.querySelector('.tabs'),mt=m.getBoundingClientRect().top,bt=tb?tb.getBoundingClientRect().top:window.innerHeight-80;
    var h=Math.max(260,Math.floor(bt-mt));if(!mapFit.raf){mapFit.raf=requestAnimationFrame(function(){mapFit.raf=0;var m2=$('mapc'),t2=document.querySelector('.tabs');if(!m2||tab!=='map'||!t2)return;var h2=Math.max(260,Math.floor(t2.getBoundingClientRect().top-m2.getBoundingClientRect().top));if(m2.style.height!==h2+'px'){m2.style.height=h2+'px';try{window.dispatchEvent(new Event('ovmapresize'))}catch(e){}mapShow()}})}if(m.style.height!==h+'px'){m.style.height=h+'px';try{window.dispatchEvent(new Event('ovmapresize'))}catch(e){}}}
  window.addEventListener('resize',function(){if(tab==='map'){mapFit();mapShow()}});
  /* your own page: who you are and your plans in words, like a friend's card */
  /* one small line: this year's trips, countries and overlaps */
  /* no overlaps yet: your next trips and your year, so the app is useful on your own */
  function soloHome(){var me=people[0],nx=me.stays.filter(function(s){return s.b>=T}).sort(function(x,y){return x.a<y.a?-1:x.a>y.a?1:0});
    if(!nx.length)return '<div class="solo'+(lsGet('ov-solox')?'':' pop')+'"><button type="button" class="popx" id="soxx" aria-label="Close">\u00d7</button><div class="soh"><span>No trips yet</span><b class="hd">Where are you going next?</b></div><button type="button" class="add hd" id="soadd">Add a trip</button></div>';
    var f=nx[0],dd=Math.round((new Date(f.a)-new Date(T))/864e5),when=f.a<=T?'Now, until '+day(f.b):dd===1?'Next trip tomorrow':'Next trip in '+dd+' days';
    var y=String(n0.getFullYear()),yr=me.stays.filter(function(s){return s.a.slice(0,4)===y||s.b.slice(0,4)===y}),cc={},days=0;
    yr.forEach(function(s){var c=ctryOf(s.city)||(GEO[fold(s.city)]&&GEO[fold(s.city)][2])||fold(s.city);cc[c]=1;var a=s.a.slice(0,4)<y?y+'-01-01':s.a,b=s.b.slice(0,4)>y?y+'-12-31':s.b;days+=Math.round((new Date(b)-new Date(a))/864e5)+1});
    return '<div class="solo"><div class="soh"><span>'+when+'</span><b class="hd">'+esc(f.city)+'</b></div>'
      +'<div class="sotl">'+nx.slice(0,4).map(function(s,i){return '<button type="button" class="soit" data-ed="'+me.stays.indexOf(s)+'"><b>'+esc(s.city)+'</b><i>'+range(s.a,s.b)+'</i></button>'}).join('')+'</div>'
      +(yr.length?'<div class="sost"><div><b class="hd">'+yr.length+'</b><i>'+(yr.length===1?'trip':'trips')+' in '+y+'</i></div><div><b class="hd">'+Object.keys(cc).length+'</b><i>'+(Object.keys(cc).length===1?'country':'countries')+'</i></div><div><b class="hd">'+days+'</b><i>days away</i></div></div>':'')
      +'<p class="hint sohint">When a friend will be where you are, it shows up here in yellow.</p></div>'}
  function meStats(){var y=String(n0.getFullYear()), st=people[0].stays.filter(function(s){return s.a.slice(0,4)===y||s.b.slice(0,4)===y});
    if(!st.length)return '';var cc={};st.forEach(function(s){var c=ctryOf(s.city)||(GEO[fold(s.city)]&&GEO[fold(s.city)][2])||fold(s.city);cc[c]=1});
    var ov=overlaps(true).filter(function(r){return r.a.slice(0,4)===y||r.b.slice(0,4)===y}).length;
    return '<p class="mestat"><b>'+y+'</b> \u00b7 '+st.length+(st.length===1?' trip':' trips')+' \u00b7 '+Object.keys(cc).length+(Object.keys(cc).length===1?' country':' countries')+(ov?' \u00b7 '+ov+(ov===1?' trip with friends':' trips with friends'):'')+'</p>'}
  var meOpen={}, mePast=false;
  var TOGS='<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="12" r="6" fill="#ff8fc0"/><circle cx="15" cy="12" r="6" fill="#ffd23f" fill-opacity=".9"/></svg>';
  var CALIC='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/></svg>';
  /* on You, one line that answers "what is next": the next trip where a friend will be too (31 Dec 2026) */
  function nextTog(){var os=overlaps(),st=people[0].stays.filter(function(x){return x.a>T}).sort(function(a,b){return a.a<b.a?-1:1});
    for(var i=0;i<st.length;i++){var x=st[i],ps=[];os.forEach(function(o){if(o.a<=x.b&&o.b>=x.a&&!o.home&&(!o.city||area(o.city,x.city))&&ps.indexOf(o.p)<0)ps.push(o.p)});
      if(ps.length){var n=Math.round((Date.parse(x.a)-Date.parse(T))/864e5),f=String(people[ps[0]].n).split(' ')[0],w=ps.length===1?f:ps.length===2?f+' and '+String(people[ps[1]].n).split(' ')[0]:ps.length+' friends';
        return '<p class="menx"><i></i><span><b>'+esc(x.city)+' with '+esc(w)+'</b> '+(n===1?'tomorrow':'in '+n+' days')+'</span></p>'}}
    return ''}
  /* You: all coming trips on one screen; the rows get tighter, then go in two columns */
  function meFit(){var c=document.querySelector('#v-me .mechips'),bar=$('t-cal').parentNode;if(!c||tab!=='me'||mePast||!c.children.length||!c.offsetHeight)return;
    var n=c.children.length,card=c.parentNode;
    for(var l=0;l<=3;l++){c.classList.remove('fit1','fit2','fit3');c.style.gridTemplateRows='';if(l)c.classList.add('fit'+l);if(l===3)c.style.gridTemplateRows='repeat('+Math.ceil(n/2)+',auto)';
      if(card.lastElementChild.getBoundingClientRect().bottom+window.scrollY<=bar.getBoundingClientRect().top-6)return}}
  window.addEventListener('resize',function(){if(tab==='me')meFit()});
  function renderMe(){
    var me=people[0], el=$('v-me');if(!el||!me)return;var meOv=lsGet('ov-meov')==='1';
    /* Upcoming or Past, like the tabs on Friends; past trips newest first */
    var all=me.stays.map(function(s,i){return {s:s,i:i}}),nUp=all.filter(function(o){return o.s.b>=T}).length,nPast=all.length-nUp;
    if(mePast&&!nPast)mePast=false;
    /* back-to-back trips to the same place show as one (e.g. Costa Rica 26 Dec + 27 Dec to 5 Jan) */
    var joined=function(l0){var asc=l0.sort(function(x,y){return x.s.a<y.s.a?-1:x.s.a>y.s.a?1:x.s.b<y.s.b?-1:1}),out=[];
      /* never join two trips when another place sits between them (Florence 10, Venice 11, Florence 12 stay three) */
      var between=function(l,o){return asc.some(function(q){return q.s!==o.s&&l.grp.indexOf(q.s)<0&&q.s.a<=o.s.a&&q.s.b>=l.s.b&&String(q.s.city||'').trim().toLowerCase()!==String(o.s.city||'').trim().toLowerCase()})};
      asc.forEach(function(o){var l=out[out.length-1];if(l&&!between(l,o)&&String(l.s.city||'').trim().toLowerCase()===String(o.s.city||'').trim().toLowerCase()&&o.s.a<=addDays(l.s.b,1)&&!!l.s.priv===!!o.s.priv&&!!l.s.close===!!o.s.close&&!l.s.maybe===!o.s.maybe){l.grp.push(o.s);if(o.s.b>l.s.b)l.s.b=o.s.b}else out.push({s:Object.assign({},o.s),i:o.i,grp:[o.s]})});
      return out};
    var ups=joined(all.filter(function(o){return o.s.b>=T})),pas=joined(all.filter(function(o){return o.s.b<T})),mine=mePast?pas.slice().reverse():ups;nUp=ups.length;nPast=pas.length;
    /* no photo yet: a grey silhouette with + like Instagram, and one line saying why; both open the photo picker */
    var noPh=!me.av&&me.avCol!==false;
    var h='<div class="card mecard"><div class="merow">'+(noPh?'<label class="avpick mesil" aria-label="Add a photo"><svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="#E7E1E4"/><circle cx="32" cy="25" r="11" fill="#fff"/><path d="M12 54c3-10 11-15 20-15s17 5 20 15" fill="#fff"/></svg><b>+</b><input class="avin" type="file" accept="image/*" hidden></label>':face(0,64,false))+'<div class="meinfo"><span class="hd">'+esc(me.full||me.n||'You')+'</span><i>'+(me.user?'@'+esc(me.user)+' \u00b7 ':'')+esc(me.home||'Where you live')+'</i></div>'+(people[0].stays.length?'<button type="button" class="memap" id="mecal" aria-label="My calendar"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3.5"/><path d="M8 3v4M16 3v4M3.5 10h17"/></svg></button>':'')+'<button type="button" class="meshr2" id="meshare" aria-label="Share my plans">'+ISHARE+'</button>'
+'</div>'
      /* friends and besties in grey under the photo; a tap opens the list */
      /* friends and besties live in the Friends tab now (Dec 2026) */
      
      +(tripAt(0,T)?'<p class="mest">'+esc(status(0,true))+'</p>':'')+(mePast?'':nextTog())+'<div class="metop">'+(nPast?'<div class="gtabs metabs">'+[[0,'Upcoming',nUp],[1,'Past',nPast]].map(function(o){return '<button type="button" data-mpast="'+o[0]+'"'+(!!o[0]===mePast?' class="on"':'')+'>'+o[1]+' <i>'+o[2]+'</i></button>'}).join('')+'</div>':'<span></span>')
        /* like on Calendar: just your plans, or See overlaps for the yellow with friends */
        +(mePast||!people[0].stays.length?'':meOv?'<button type="button" class="pillb meovb" id="meovb">Just my plans</button>':'<button type="button" class="pillb meovb on" id="meovb"><i class="fovd"></i>With friends</button>')+'</div><div class="mechips">';
    if(!mine.length)h+=nPast?'<p class="hint" style="margin:4px 0 0">No upcoming trips. Tap + to add one.</p>':emptyTrips();
    var ovs=mePast||!meOv?[]:overlaps();
    /* each trip one line; an overlap is the yellow line with the overlap symbol and +N, tap it to see who */
    /* trips grouped by month like an agenda: the days on the left, the city next to them (20 Dec 2026) */
    var lastMon='',y0=parts(T).y;
    mine.forEach(function(o){var s=o.s,pa=parts(s.a),pb=parts(s.b),mk=pa.y+'-'+pa.m;
      var M3=function(q){return MN[q.m].slice(0,3)+(q.y!==y0&&(mePast||s.a>addDays(T,300))?' '+q.y:'')};
      var dd=s.a===s.b?pa.d+' '+M3(pa):pa.m===pb.m&&pa.y===pb.y?pa.d+'\u2013'+pb.d+' '+M3(pb):pa.d+' '+MN[pa.m].slice(0,3)+' \u2013 '+pb.d+' '+M3(pb);
      var w=ovs.filter(function(r){return r.a<=s.b&&r.b>=s.a&&!r.home&&(!r.city||area(r.city,s.city))}),lab=(s.priv?LOCK:'')+esc(s.city)+', '+range(s.a,s.b)+(s.maybe?'<span class="vh">, maybe</span>':''),mb=s.maybe?' maybe':'',grp=o.grp,dup=people[0].stays.filter(function(m){return grp.indexOf(m)<0&&m.a<=s.b&&m.b>=s.a&&m.a!==s.b&&m.b!==s.a})[0],vis=(dup?'<span class="mevis dup">Same days as '+esc(dup.city)+'</span>':'')+(s.close&&!s.priv?'<span class="mevis">Only Besties</span>':'');
      if(!w.length){h+='<div class="meit"><span class="metr"><button type="button" class="mechip'+(s.b<T?' gone':'')+mb+'" data-ed="'+o.i+'">'+lab+'</button>'+vis+'</span></div>';return}
      var who=[];w.forEach(function(r){if(who.indexOf(r.p)<0)who.push(r.p)});var op=!!meOpen[o.i];
      h+='<div class="meit"><span class="mehit"><button type="button" class="mechip hit metog'+mb+'" data-mo="'+o.i+'">'+TOGS+lab+'</button><button type="button" class="mecnt'+(op?' on':'')+'" data-mo="'+o.i+'" aria-label="Who is there">+'+who.length+'</button>'+vis+'</span>';
      if(op){h+='<div class="meppl">';
        w.forEach(function(r){var fs=UP.filter(function(u){return u.p===r.p&&u.a<=r.b&&u.b>=r.a&&u.city===r.fc})[0]||UP.filter(function(u){return u.p===r.p&&u.a<=r.b&&u.b>=r.a})[0];h+='<span class="meov"'+(fs?' data-ft="'+UP.indexOf(fs)+'" role="button"':'')+'>'+face(r.p,24,false)+'<b>'+esc(people[r.p].n)+'</b> in '+esc(r.fc)+', '+range(r.a<s.a?s.a:r.a,r.b>s.b?s.b:r.b)+(r.km?' \u00b7 '+r.km+' km':'')+'</span>'});
        h+='<span class="fmorel" data-ed="'+o.i+'" role="button">Edit trip \u203a</span></div>'}
      h+='</div>'});
    var mm=meetups.filter(function(m){return m.status!=='no'&&m.day>=T&&pidx(m.from_user===me.id?m.to_user:m.from_user)>0});
    if(mm.length){h+='</div><p class="mest" style="margin-top:16px">Meetings</p><div class="mechips">';
      mm.forEach(function(m){var o=m.from_user===me.id?m.to_user:m.from_user,k=pidx(o);if(k<1)return;
        h+='<button type="button" class="mechip mtg'+(m.status==='yes'?' ok':'')+'" data-mtg="'+esc(m.id)+'">'+face(k,22,false)+' '+esc(people[k].n)+' \u00b7 '+day(m.day)+(m.note?' \u00b7 '+esc(m.note):'')+'<i>'+(m.status==='yes'?'Confirmed':m.from_user===me.id?'Waiting':'To answer')+'</i></button>'});}
    h+='</div></div>';
    el.innerHTML=h;meFit();
    /* no photo yet: a small window with X, like the other questions (20 Dec 2026) */
    qPop('photo',noPh&&tab==='me'&&people[0].stays.length&&!lsGet('ov-phx')?'<div class="homeq pop"><button type="button" class="popx" data-popx="ov-phx" aria-label="Close">\u00d7</button><div class="hd">Add your photo</div><p class="hint">So friends know it\u2019s you.</p><label class="add hd">Choose a photo<input class="avin" type="file" accept="image/*" hidden></label></div>':'');
    $('meshare').onclick=function(){pgrp='all';shoOpen=null;sheet='share';selD=null;renderSheet()};
    if($('meovb'))$('meovb').onclick=function(){tap();lsSet('ov-meov',lsGet('ov-meov')==='1'?'':'1');renderMe()};
    el.querySelectorAll('[data-ed]').forEach(function(b){b.onclick=function(){openEdit(+b.getAttribute('data-ed'))}});
    el.querySelectorAll('[data-mpast]').forEach(function(b){b.onclick=function(){tap();mePast=b.getAttribute('data-mpast')==='1';renderMe()}});
    el.querySelectorAll('[data-mo]').forEach(function(b){b.onclick=function(){tap();var k=b.getAttribute('data-mo');meOpen[k]=!meOpen[k];renderMe()}});
    el.querySelectorAll('[data-ft]').forEach(function(b){b.onclick=function(){selT=UP[+b.getAttribute('data-ft')];if(selT){sheet='ftrip';selD=null;renderSheet()}}});
    el.querySelectorAll('[data-mtg]').forEach(function(b){b.onclick=function(){selM=b.getAttribute('data-mtg');sheet='mtg';selD=null;renderSheet()}});
  }


  /* the overlap feed: every run of days in the next 6 months where a friend and you are in the same city and one of you travels */
  /* the official WhatsApp logo (Meta brand resources, Digital_Glyph_Green/White_RGB_2026.svg): never change its shape or colour */
  var WA='<svg class="walogo" width="16" height="16" viewBox="0 0 720 720" aria-hidden="true"><path fill="#25d366" d="M360,0C161.18,0,0,161.18,0,360c0,65.41,17.45,126.75,47.94,179.61L0,720l187.02-44.21c51.34,28.18,110.28,44.21,172.98,44.21,198.82,0,360-161.18,360-360S558.82,0,360,0ZM360,655.52c-60.17,0-116.13-17.98-162.82-48.87l-110.49,28.14,30.99-105.61c-33.53-47.93-53.2-106.26-53.2-169.19,0-163.21,132.31-295.52,295.52-295.52s295.52,132.31,295.52,295.52-132.31,295.52-295.52,295.52Z"/><path fill="#25d366" d="M444.35,407.52l87.1,41.06c4,1.88,6.56,5.94,6.2,10.34-.94,11.46-5.54,34.43-26.13,55.02-58.12,58.12-162.49-7.64-166.74-10.18-25.67-13.79-50.06-32.24-73.19-55.36-23.12-23.12-41.58-47.52-55.37-73.19-2.55-4.24-68.31-108.61-10.18-166.74,20.59-20.59,43.56-25.19,55.02-26.13,4.41-.36,8.46,2.2,10.34,6.2l41.07,87.1c1.94,4.12,1.09,9.02-2.13,12.24l-30.61,30.61c-6.62,6.62-8.56,16.93-4,25.11,11.17,20.03,26.19,39.32,43.59,57.07,17.75,17.4,37.04,32.43,57.07,43.59,8.18,4.56,18.48,2.62,25.11-4l30.61-30.61c3.22-3.22,8.12-4.08,12.24-2.13Z"/></svg>', WAW='<svg class="walogo" width="16" height="16" viewBox="0 0 720 720" aria-hidden="true"><path fill="#fff" d="M360,0C161.18,0,0,161.18,0,360c0,65.41,17.45,126.75,47.94,179.61L0,720l187.02-44.21c51.34,28.18,110.28,44.21,172.98,44.21,198.82,0,360-161.18,360-360S558.82,0,360,0ZM360,655.52c-60.17,0-116.13-17.98-162.82-48.87l-110.49,28.14,30.99-105.61c-33.53-47.93-53.2-106.26-53.2-169.19,0-163.21,132.31-295.52,295.52-295.52s295.52,132.31,295.52,295.52-132.31,295.52-295.52,295.52Z"/><path fill="#fff" d="M444.35,407.52l87.1,41.06c4,1.88,6.56,5.94,6.2,10.34-.94,11.46-5.54,34.43-26.13,55.02-58.12,58.12-162.49-7.64-166.74-10.18-25.67-13.79-50.06-32.24-73.19-55.36-23.12-23.12-41.58-47.52-55.37-73.19-2.55-4.24-68.31-108.61-10.18-166.74,20.59-20.59,43.56-25.19,55.02-26.13,4.41-.36,8.46,2.2,10.34,6.2l41.07,87.1c1.94,4.12,1.09,9.02-2.13,12.24l-30.61,30.61c-6.62,6.62-8.56,16.93-4,25.11,11.17,20.03,26.19,39.32,43.59,57.07,17.75,17.4,37.04,32.43,57.07,43.59,8.18,4.56,18.48,2.62,25.11-4l30.61-30.61c3.22-3.22,8.12-4.08,12.24-2.13Z"/></svg>';
  /* looks 6 months ahead; a day sheet further out passes its day so it finds the same friends the calendar shows */
  var ovDay=null;
  function overlaps(all,upto){
    var runs=[], open={}, d=T, e6=new Date(n0.getFullYear(),n0.getMonth()+6,n0.getDate(),12), end=iso(e6.getFullYear(),e6.getMonth(),e6.getDate());if(upto&&upto>end)end=upto;
    while(d<=end){
      var L=where(0,d);
      for(var f=1;f<people.length;f++){
        var W=where(f,d), trav=tripAt(0,d)||tripAt(f,d), k=f+'|'+L+'|'+W, ar=L&&W?meets(L,W,trav):null;
        if(ar){ if(open[k]&&open[k].b===prev(d))open[k].b=d; else {open[k]={p:f,city:L,fc:W,km:ar.km||0,ctry:ar.k==='country'?ar.cc:null,a:d,b:d,home:!tripAt(0,d),both:!trav};runs.push(open[k])} }
      }
      d=next(d);
    }
    /* with more than 10, a friend who lives in your own city and is there with you is not an overlap: you both just live there */
    var mh=people[0].home;if(mh&&runs.filter(function(r){return !r.both}).length>10)runs.forEach(function(r){var fh=people[r.p].home;if(!r.both&&fh&&area(mh,fh)&&area(r.city,mh)&&area(r.fc,fh))r.both=true});
    return runs.filter(function(r){return all||!r.both||selP==r.p}).sort(function(x,y){return x.a<y.a?-1:x.a>y.a?1:0});
  }
  /* first guesses for the welcome screen: the name from the sign-in email, the city from the phone's time zone */
  function guessName(){return nameFromEmail(myEmail||gEmail)}
  /* a number typed without +39 or +41 gets the country of the phone's time zone, so WhatsApp links and contacts work */
  var TZCC={'Europe/Rome':'39','Europe/Zurich':'41','Europe/Berlin':'49','Europe/Paris':'33','Europe/London':'44','Europe/Madrid':'34','Europe/Vienna':'43','Europe/Amsterdam':'31','Europe/Brussels':'32','Europe/Lisbon':'351','Europe/Monaco':'377','Europe/San_Marino':'378','Europe/Vatican':'39','Europe/Busingen':'49','America/New_York':'1','America/Chicago':'1','America/Denver':'1','America/Los_Angeles':'1','Asia/Makassar':'62','Asia/Jakarta':'62'};
  function ccGuess(){try{return TZCC[Intl.DateTimeFormat().resolvedOptions().timeZone]||''}catch(e){return ''}}
  function cleanPhone(v){v=String(v||'').trim();var plus=v.charAt(0)==='+';v=v.replace(/\D/g,'');if(!v)return '';
    if(!plus&&v.indexOf('00')===0)v=v.slice(2);
    else if(!plus){var cc=ccGuess();if(!cc)return v.length>=7?'?'+v:'';if(cc!=='39'&&v.charAt(0)==='0')v=v.slice(1);v=cc+v}
    return '+'+v.slice(0,15)}
  function ccTyped(raw){var r=String(raw||'').replace(/^[^\d+]+/,'');return r.charAt(0)==='+'||/^0\s*0/.test(r)}
  function bestPhone(raw){var r=String(raw||'').replace(/^[^\d+]+/,''),d=r.replace(/\D/g,''),c=[];if(!d)return null;
    var ok=function(x){try{var pn=parsePhoneNumberFromString(x);return pn&&pn.isValid()?pn.number:null}catch(e){return null}};
    /* a country code typed by the person (+ or 00) is never changed: that number or nothing */
    if(ccTyped(r)){var own='+'+(r.charAt(0)==='+'?d:d.slice(2));try{var po=parsePhoneNumberFromString(own);return po&&po.isPossible()?po.number:null}catch(e){return null}}
    var cc=ccGuess();if(cc)c.push('+'+cc+(cc!=='39'&&d.charAt(0)==='0'?d.slice(1):d));
    if(d.charAt(0)==='0'&&d.charAt(1)!=='0')c.push('+'+d.slice(1));
    ['41','39','44','49','33','34','43','1'].forEach(function(k){if(!k)return;c.push('+'+k+(k!=='39'&&d.charAt(0)==='0'?d.slice(1):d))});
    if(d.length>=10)c.push('+'+d);
    for(var i=0;i<c.length;i++){var v=ok(c[i]);if(v)return v}return null}
  /* "+41 +39 347..." (our prefix left in front of a full number): the one the person typed wins */
  function ownPrefix(v){v=String(v||'');var m=v.match(/^\s*\+[\d\s]*?\s*(\+.*)$/);if(m)return m[1];m=v.match(/^\s*\+\d{1,3}\s+00\s*(\d.*)$/);return m?'+'+m[1]:v}
  /* your own number: the country code as typed, or the one of your city; never any other guess */
  function myPhone(raw,cc){raw=ownPrefix(raw);if(ccTyped(raw))return bestPhone(raw);var d=raw.replace(/\D/g,'');cc=cc||ccGuess();if(!cc||!d)return null;
    try{var pn=parsePhoneNumberFromString('+'+cc+(cc!=='39'&&d.charAt(0)==='0'?d.slice(1):d));return pn&&pn.isValid()?pn.number:null}catch(e){return null}}
  /* a city -> the country code of its phone numbers ("Boston" -> "1"); '' when not known */
  var cityCC={};
  function dialOf(c){if(!c)return Promise.resolve('');var k=fold(c),dial=function(x){try{return x?String(getCountryCallingCode(String(x).toUpperCase())):''}catch(e){return ''}};
    if(cityCC[k])return Promise.resolve(cityCC[k]);
    var x=dial(ctryOf(c)||(GEO[c]&&GEO[c][2]));if(!x&&k===fold(tzCity()))x=ccGuess();
    if(x){cityCC[k]=x;return Promise.resolve(x)}
    return photon(c,1).then(function(l){var g=l[0]&&GEO[l[0].c],y=dial(g&&g[2]);if(y)cityCC[k]=y;return y},function(){return ''})}
  /* the country code appears in the number field from the city, until the person types there */
  function prefixFrom(city,tel){var last='',n=0,t=null;
    var run=function(){var my=++n,c=String(city.value||'').trim();if(c.length<2)return;dialOf(c).then(function(cc){if(my!==n||!cc||!tel.isConnected)return;var v=String(tel.value||'').trim();if(v&&v!==last)return;last='+'+cc;tel.value=last+' '})};
    city.addEventListener('input',function(){clearTimeout(t);t=setTimeout(run,500)});
    tel.addEventListener('input',function(){var v=ownPrefix(tel.value);if(v!==tel.value)tel.value=v});
    run();return run}
  /* an error the person can't miss: red under the field, the field scrolled into view, and a short message on top */
  function fieldErr(id,msg){var e=$('err');if(e)e.textContent=msg;var f=$(id);if(f){f.classList.add('bad');try{f.scrollIntoView({block:'center',behavior:'smooth'})}catch(x){}f.addEventListener('input',function o(){f.classList.remove('bad');if(e)e.textContent='';f.removeEventListener('input',o)})}else if(e){try{e.scrollIntoView({block:'center'})}catch(x){}}toast(msg)}
  function prev(s){var p=parts(s),x=new Date(p.y,p.m,p.d-1,12);return iso(x.getFullYear(),x.getMonth(),x.getDate())}
var CLINK='<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="19" cy="12" r="2" fill="currentColor"/></svg>';
var CHAT='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.6A8 8 0 1 1 21 12z"/></svg>';
  var COPYI='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="3"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/></svg>';
  var MOREI='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5M5 14v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/></svg>';
  var ovRs=[], dayOv={}, msgR=null;
  /* counts only (which action, how many), so we can see if overlaps turn into messages */
  function log(k,n){try{if(api.logEvent)api.logEvent(k,n)}catch(e){}}
  /* Message and Let's meet are one sheet: pick a day and what if you like, the text follows, send it where you want */
  /* Messages (iMessage) gets the same text as WhatsApp */
  function viaSms(u){var m=String(u).match(/^https:\/\/wa\.me\/(\d*)\?text=([\s\S]*)$/);api.openExternal(m?'sms:'+(m[1]?'+'+m[1]:'')+'&body='+m[2]:u)}
  function openMsg(r){if(!r)return;msgR=r;meetF=r.p;meetC=r.km?(r.fc||r.city):r.city;meetA=r.a<T?T:r.a;meetB=r.b;meetD=null;meetW=-1;meetPlain=false;sheet='meet';renderSheet();log('ov_open')}
  var dayOth=false,meetK='',mEdited=false;
  function langSel(id){return '<label class="mlang"><span>Language</span><select id="'+id+'" aria-label="Language">'+PLO.map(function(o){return '<option value="'+o+'"'+(o===plang?' selected':'')+'>'+PL[o].n+'</option>'}).join('')+'</select></label>'}
  /* in a friend's calendar a tap on a day is about that friend only: Meet when you are in the same place, otherwise a plain message */
  var meetPlain=false;
  function friendDay(k,d){tap();gs=null;showBar();selD=null;
    var r=d>=T?overlaps(true,d).filter(function(x){return x.p===k&&x.a<=d&&d<=x.b})[0]:null,hit=d>=T&&(r||hitKind(d));
    var s=stayAt(k,d);
    if(r){openMsg(r);meetD=d}
    else{meetF=k;meetC=where(k,d)||'';meetA=s?(s.a<T?T:s.a):d;meetB=s?s.b:d;meetD=hit?d:null;meetW=-1;sheet='meet';meetPlain=!hit;log('friend_day')}
    meetK='';renderSheet()}
  function meetR(){return overlaps(true).filter(function(r){return r.p===meetF&&r.a<=meetB&&r.b>=meetA})[0]||null}
  function dayLong(d,lg){var p=parts(d);try{return new Date(p.y,p.m,p.d).toLocaleDateString({en:'en-GB',it:'it-IT',de:'de-DE',fr:'fr-FR',es:'es-ES'}[lg]||'en-GB',{weekday:'long',day:'numeric',month:'long'})}catch(e){return DW[(new Date(p.y,p.m,p.d).getDay()+6)%7]+' '+day(d)}}
  function meetText(){var lg=PL[plang]?plang:'en',fm=people[meetF],mr=meetR();
    if(meetPlain)return fillT({en:'Hi {w}!',it:'Ciao {w}!',de:'Hallo {w}!',fr:'Salut {w} !',es:'\u00a1Hola {w}!'}[lg]||'Hi {w}!',{w:fm.n.split(' ')[0]});
    var base=mr?waText(mr,lg):fillT(({en:'Hi {w}! Shall we meet in {c}?',it:'Ciao {w}! Ci vediamo a {c}?',de:'Hi {w}! Treffen wir uns in {c}?',fr:'Salut {w} ! On se voit \u00e0 {c} ?',es:'\u00a1Hola {w}! \u00bfNos vemos en {c}?'})[lg],{w:fm.n,c:cityL(meetC,lg)});
    var WN={it:{Coffee:'Un caff\u00e8',Lunch:'Pranzo',Dinner:'Cena',Drinks:'Un drink'},de:{Coffee:'Kaffee',Lunch:'Mittagessen',Dinner:'Abendessen',Drinks:'Drinks'},fr:{Coffee:'Un caf\u00e9',Lunch:'D\u00e9jeuner',Dinner:'D\u00eener',Drinks:'Un verre'},es:{Coffee:'Un caf\u00e9',Lunch:'Comida',Dinner:'Cena',Drinks:'Unas copas'}};
    var x=meetW>=0?((WN[lg]||{})[MWHAT[meetW][1]]||MWHAT[meetW][1]):'',d=meetD?dayLong(meetD,lg):'';if(!x&&!d)return base;
    var L=({en:['{x} on {d}?','How about {d}?','{x}?'],it:['{x} {d}?','Che ne dici di {d}?','{x}?'],de:['{x} am {d}?','Wie w\u00e4re es am {d}?','{x}?'],fr:['{x} {d} ?','Que dis-tu de {d} ?','{x} ?'],es:['\u00bf{x} el {d}?','\u00bfQu\u00e9 tal el {d}?','\u00bf{x}?']})[lg];
    var ln=fillT(x&&d?L[0]:d?L[1]:L[2],{x:x,d:d}),pm=base.match(/^([\s\S]*?)(\s*\([^()]*Overlap\))$/);
    return pm?pm[1]+' '+ln+pm[2]:base+' '+ln}
  /* deleted trips stay here for 60 days so they can be put back */
  function binList(){try{var l=JSON.parse(localStorage.getItem('ovbin')||'[]'),lim=Date.now()-60*864e5;return l.filter(function(x){return x&&x.del>lim})}catch(e){return []}}
  function binSave(l){try{localStorage.setItem('ovbin',JSON.stringify(l.slice(0,40)))}catch(e){}}
  function binUndo(s){var l=binList();for(var k=0;k<l.length;k++)if(l[k].city===s.city&&l[k].a===s.a&&l[k].b===s.b){l.splice(k,1);break}binSave(l)}
  function binAdd(s){var l=binList();l.unshift({city:s.city,a:s.a,b:s.b,e:s.e,note:s.note,priv:s.priv,close:s.close,nowork:s.nowork,maybe:s.maybe,del:Date.now()});binSave(l)}
  /* a sentence -> a trip to confirm, in Italian, English, German, French and Spanish:
     "New York from 7 to 15 August", "sarò a Firenze dal 3 al 6 marzo per un matrimonio", "Paris du 6 au 10 janvier" */
  /* the iPhone listens in one language at a time: the small button by the mic picks it (remembered), first guess from the phone */
  var SAYL={en:['en-US','English'],it:['it-IT','Italiano'],de:['de-DE','Deutsch'],fr:['fr-FR','Fran\u00e7ais'],es:['es-ES','Espa\u00f1ol']};
  function sayLang(){var v=lsGet('ov-saylang');if(SAYL[v])return v;var L=(navigator.languages||[navigator.language||'en']);for(var i=0;i<L.length;i++){var k=String(L[i]).slice(0,2).toLowerCase();if(k!=='en'&&SAYL[k])return k}
    var tz='';try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone}catch(e){}return tz==='Europe/Rome'?'it':String(L[0]||'en').slice(0,2).toLowerCase()in SAYL?String(L[0]).slice(0,2).toLowerCase():'en'}
  var SAY_ALIAS={firenze:'Florence',florenz:'Florence',venezia:'Venice',venedig:'Venice',roma:'Rome',rom:'Rome',milano:'Milan',mailand:'Milan',napoli:'Naples',neapel:'Naples',torino:'Turin',genova:'Genoa',zurigo:'Zurich','zürich':'Zurich',ginevra:'Geneva',genf:'Geneva',wien:'Vienna',londra:'London',parigi:'Paris',berlino:'Berlin',lisbona:'Lisbon',lissabon:'Lisbon',barcellona:'Barcelona',atene:'Athens',praga:'Prague',prag:'Prague','münchen':'Munich',monaco:'Munich','monaco di baviera':'Munich',mosca:'Moscow',bruxelles:'Brussels','nuova york':'New York','new york city':'New York',nyc:'New York',ny:'New York','köln':'Cologne',colonia:'Cologne',copenaghen:'Copenhagen',stoccolma:'Stockholm',varsavia:'Warsaw',edimburgo:'Edinburgh',siviglia:'Seville',basilea:'Basel'};
  /* a city you already used keeps your spelling; common Italian and German names become the English ones friends use */
  function sayCity(c){var k=c.toLowerCase();if(SAY_ALIAS[k])return SAY_ALIAS[k];var cc=ctryOf(c);if(cc&&CTRYN[cc])return CTRYN[cc];var all=[];try{all=tripCities()}catch(e){}for(var i=0;i<all.length;i++)if(String(all[i]).toLowerCase()===k)return all[i];
    /* dictation often mishears a place ("questa ricca" for Costa Rica): compare by sound with countries and known cities */
    var sk=sound(c);if(sk.length<4)return c;var best=null,bd=99,pool=all.concat(COMMON,KNOWN,Object.keys(CTRYN).map(function(x){return CTRYN[x]}));
    pool.forEach(function(x){var d=lev(sound(x),sk);if(d<bd){bd=d;best=x}});
    return best&&(bd===0||(bd===1&&sk.length>=7)||(bd===2&&sk.length>=12))?best:c}
  function sound(x){return fold(x).replace(/(.)\1+/g,'$1').replace(/qu/g,'k').replace(/ch(?=[ei])/g,'k').replace(/c(?=[aouk ]|$)/g,'k').replace(/ph/g,'f').replace(/y/g,'i').replace(/h/g,'').replace(/(.)\1+/g,'$1').replace(/ /g,'')}
  /* give the server each of my places' position and country, so phone alerts find the same overlaps the app shows */
  function placeInfo(c){var cc=ctryOf(c);if(cc)return {lat:null,lon:null,cc:cc,whole:true};var g=GEO[c];if(g&&g[2])return {lat:g[0],lon:g[1],cc:g[2],whole:false};
    if(g)ccOf(c);else geo(c);return null}
  function syncPlaces(tries){tries=tries||0;if(!people[0]||!people[0].id||!api.myPlaces)return;
    api.myPlaces(people[0].id).then(function(d){if(!d)return;var missing=0;
      d.trips.forEach(function(t){if(t.lat!=null||t.whole)return;var i=placeInfo(t.city);if(i)api.setTripPlace(t.id,i).catch(function(){});else missing++});
      if(d.me&&d.me.home&&d.me.home_lat==null&&!d.me.home_cc){var h=placeInfo(d.me.home);if(h&&!h.whole)api.setHomePlace(people[0].id,h).catch(function(){});else missing++}
      if(missing&&tries<3)setTimeout(function(){syncPlaces(tries+1)},5000);
    },function(){})}
  function waHref(r){return 'https://wa.me/'+(people[r.p].phone||'').replace(/\D/g,'')+'?text='+encodeURIComponent(waText(r))}
  /* every message you send can go out in English, Italian, German, French or Spanish (one choice, kept on this phone) */
  function rangeL(a,b,lg){if(lg==='en'||!PL[lg])return range(a,b);var x=parts(a),y=parts(b),mf=new Intl.DateTimeFormat(lg,{month:'short'}),mo=function(p){return mf.format(new Date(p.y,p.m,1)).replace('.','')},dd=lg==='de'?'.':'';
    var F={it:['il ','dal ',' al '],de:['am ','vom ',' bis '],fr:['le ','du ',' au '],es:['el ','del ',' al ']}[lg];
    if(a===b)return F[0]+x.d+dd+' '+mo(x);if(x.m===y.m&&x.y===y.y)return F[1]+x.d+dd+F[2]+y.d+dd+' '+mo(y);return F[1]+x.d+dd+' '+mo(x)+F[2]+y.d+dd+' '+mo(y)}
  var WT={
    it:{c:'Ciao {w}! Ho visto su Overlap che sarai a {fc} {r}. Anch\u2019io sarò in {c}. Ci vediamo?',k:'Ciao {w}! Ho visto su Overlap che sarai a {fc} {r}. Io sarò a {c}, a circa {km} km. Ci vediamo?',b:'Ciao {w}! Siamo entrambi a {c} {r}. Ci vediamo?',h:'Ciao {w}! Ho visto su Overlap che sarai a {c} {r}. Io sono a casa, ci vediamo?',t:'Ciao {w}! Anch\u2019io sarò a {c} {r}. Ci vediamo?'},
    de:{c:'Hallo {w}! Ich habe auf Overlap gesehen, dass du {r} in {fc} bist. Ich bin dann auch in {c}. Wollen wir uns treffen?',k:'Hallo {w}! Ich habe auf Overlap gesehen, dass du {r} in {fc} bist. Ich bin in {c}, nur etwa {km} km entfernt. Wollen wir uns treffen?',b:'Hallo {w}! Wir sind beide {r} in {c}. Wollen wir uns treffen?',h:'Hallo {w}! Ich habe auf Overlap gesehen, dass du {r} in {c} bist. Ich bin dann zu Hause, treffen wir uns?',t:'Hallo {w}! Ich bin {r} auch in {c}. Wollen wir uns treffen?'},
    fr:{c:'Coucou {w} ! J\u2019ai vu sur Overlap que tu seras à {fc} {r}. Je serai aussi en {c}. On se voit ?',k:'Coucou {w} ! J\u2019ai vu sur Overlap que tu seras à {fc} {r}. Je serai à {c}, à environ {km} km. On se voit ?',b:'Coucou {w} ! On est tous les deux à {c} {r}. On se voit ?',h:'Coucou {w} ! J\u2019ai vu sur Overlap que tu seras à {c} {r}. Je serai chez moi, on se voit ?',t:'Coucou {w} ! Je serai aussi à {c} {r}. On se voit ?'},
    es:{c:'¡Hola {w}! He visto en Overlap que estarás en {fc} {r}. Yo también estaré en {c}. ¿Nos vemos?',k:'¡Hola {w}! He visto en Overlap que estarás en {fc} {r}. Yo estaré en {c}, a unos {km} km. ¿Nos vemos?',b:'¡Hola {w}! Estamos los dos en {c} {r}. ¿Nos vemos?',h:'¡Hola {w}! He visto en Overlap que estarás en {c} {r}. Yo estoy en casa, ¿nos vemos?',t:'¡Hola {w}! Yo también estaré en {c} {r}. ¿Nos vemos?'}};
  var CN={it:{Florence:'Firenze',Venice:'Venezia',Rome:'Roma',Milan:'Milano',Naples:'Napoli',Turin:'Torino',Genoa:'Genova',Zurich:'Zurigo',Geneva:'Ginevra',Basel:'Basilea',London:'Londra',Paris:'Parigi',Lisbon:'Lisbona',Munich:'Monaco di Baviera',Vienna:'Vienna',Berlin:'Berlino',Barcelona:'Barcellona',Athens:'Atene',Prague:'Praga',Brussels:'Bruxelles',Seville:'Siviglia',Copenhagen:'Copenaghen',Stockholm:'Stoccolma',Warsaw:'Varsavia',Edinburgh:'Edimburgo',Cologne:'Colonia',Moscow:'Mosca'},
    de:{Florence:'Florenz',Venice:'Venedig',Rome:'Rom',Milan:'Mailand',Naples:'Neapel',Turin:'Turin',Zurich:'Zürich',Geneva:'Genf',Munich:'München',Vienna:'Wien',Lisbon:'Lissabon',Prague:'Prag',Brussels:'Brüssel',Cologne:'Köln',Athens:'Athen',Copenhagen:'Kopenhagen',Warsaw:'Warschau',Moscow:'Moskau'},
    fr:{Venice:'Venise',Geneva:'Genève',London:'Londres',Vienna:'Vienne',Lisbon:'Lisbonne',Barcelona:'Barcelone',Athens:'Athènes',Brussels:'Bruxelles',Seville:'Séville',Copenhagen:'Copenhague',Warsaw:'Varsovie',Edinburgh:'Édimbourg',Cologne:'Cologne',Moscow:'Moscou',Berlin:'Berlin'},
    es:{Florence:'Florencia',Venice:'Venecia',Rome:'Roma',Milan:'Milán',Naples:'Nápoles',Turin:'Turín',Genoa:'Génova',Zurich:'Zúrich',Geneva:'Ginebra',London:'Londres',Paris:'París',Munich:'Múnich',Vienna:'Viena',Lisbon:'Lisboa',Berlin:'Berlín',Athens:'Atenas',Prague:'Praga',Brussels:'Bruselas',Seville:'Sevilla',Copenhagen:'Copenhague',Warsaw:'Varsovia',Edinburgh:'Edimburgo',Cologne:'Colonia',Moscow:'Moscú'}};
  function cityL(c,lg){var m=CN[lg];return m&&m[c]||c}
  function fillT(t,o){return t.replace(/\{(\w+)\}/g,function(m,k){return o[k]!=null?o[k]:m})}
  function waText(r,lg){
    var who=people[r.p].n;lg=lg||plang;
    if(WT[lg]){var T=WT[lg],o={w:who,fc:cityL(r.fc,lg),c:cityL(r.ctry&&r.city===r.fc?(CTRYN[r.ctry]||r.city):r.city,lg),r:rangeL(r.a,r.b,lg),km:r.km};return fillT(r.ctry?T.c:r.km?T.k:r.both?T.b:r.home?T.h:T.t,o)}
    if(r.ctry)return 'Hi '+who+'! I saw on Overlap you\u2019ll be in '+r.fc+' '+range(r.a,r.b)+'. I\u2019ll be in '+(r.city===r.fc?(CTRYN[r.ctry]||r.city):r.city)+' too. Shall we meet?';
    if(r.km)return 'Hi '+who+'! I saw on Overlap you\u2019ll be in '+r.fc+' '+range(r.a,r.b)+'. I\u2019ll be in '+r.city+', only about '+r.km+' km away. Shall we meet?';
    if(r.both)return 'Hi '+who+'! We\u2019re both in '+r.city+' '+range(r.a,r.b)+'. Shall we meet?';
    return r.home?'Hi '+who+'! I saw on Overlap you\u2019ll be in '+r.city+' '+range(r.a,r.b)+'. I\u2019m home then, let\u2019s meet?'
      :'Hi '+who+'! I\u2019ll be in '+r.city+' too, '+range(r.a,r.b)+'. Shall we meet?';
  }
  /* adding a trip in two taps. 1: "Where are you for Christmas?" with your usual cities as buttons, for the next holidays */
  function easterSun(Y){var a=Y%19,b=Math.floor(Y/100),c=Y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),dy=((h+l-7*m+114)%31)+1;return iso(Y,mo-1,dy)}
  /* only once there is a first trip: before that nothing stands between a new person and New trip */
  function holWins(){if(!people[0].stays.length)return [];var Y0=n0.getFullYear(),L=[],lim=addDays(T,45);
    [Y0,Y0+1].forEach(function(Y){var e=easterSun(Y);L.push({k:'xmas'+Y,t:'Christmas',a:iso(Y,11,24),b:iso(Y,11,26)},{k:'ny'+Y,t:'New Year’s Eve',a:iso(Y,11,31),b:iso(Y+1,0,1)},{k:'eas'+Y,t:'Easter',a:addDays(e,-2),b:addDays(e,1)},{k:'aug'+Y,t:'mid August',a:iso(Y,7,10),b:iso(Y,7,20)})});
    return L.filter(function(w){return w.b>=T&&w.a<=lim&&!lsGet('ov-hq-'+w.k)&&!people[0].stays.some(function(s){return s.a<=w.b&&s.b>=w.a})}).sort(function(x,y){return x.a<y.a?-1:1}).slice(0,1)}
  /* your own cities: the ones you went to most recently, then where your friends live */
  function myCities(){var me=people[0],seen={},out=[],add=function(c){var k=fold(c||'');if(!c||seen[k]||area(c,me.home))return;seen[k]=1;out.push(c)};
    me.stays.slice().sort(function(x,y){return x.a<y.a?1:-1}).forEach(function(s){add(s.city)});
    var cnt={};for(var i=1;i<people.length;i++){var h=people[i].home;if(h)cnt[h]=(cnt[h]||0)+1}
    Object.keys(cnt).sort(function(x,y){return cnt[y]-cnt[x]}).forEach(add);return out.slice(0,3)}
  function qkHtml(){var W=holWins();if(!W.length)return '';var me=people[0],cs=myCities();
    return W.map(function(w){return '<div class="hqc pop"><div class="hqh"><span><b>Where are you for '+esc(w.t)+'?</b><i>'+range(w.a,w.b)+'</i></span><button type="button" class="hqx" data-hqx="'+w.k+'" aria-label="Not now">×</button></div>'
      +'<div class="hqch"><button type="button" class="hqhome" data-hq="'+w.k+'" data-hc="">At home in '+esc(me.home)+'</button>'+cs.map(function(c){return '<button type="button" data-hq="'+w.k+'" data-hc="'+esc(c)+'">'+esc(c)+'</button>'}).join('')+'<button type="button" class="hqo" data-hqo="'+w.k+'">Somewhere else</button></div></div>'}).join('')}
  /* 2: where friends are going, with Me too: one tap copies their city and days into your plans */
  var mtAll=false;
  function mtList(){var me=people[0],L=[],lim=addDays(T,180),bs=frV()==='best';
    for(var f=1;f<people.length;f++)if(!bs||grpOf(people[f].id)==='best')(people[f].stays||[]).forEach(function(s){
      if(!s.city||s.b<T||s.a>lim||s.priv||area(s.city,people[f].home)||area(s.city,me.home))return;
      /* where you will be together is on Overlaps; on days you have another trip the row shows, without Me too */
      var mine=me.stays.filter(function(m){return m.a<=s.b&&m.b>=s.a});if(mine.some(function(m){return area(m.city,s.city)}))return;
      if(lsGet('ov-mt-'+fold(s.city)+s.a))return;L.push({p:f,city:s.city,a:s.a<T?T:s.a,b:s.b,busy:mine.length>0})});
    L.sort(function(x,y){return x.a<y.a?-1:x.a>y.a?1:0});
    /* same friend, same city, days that touch or overlap: one row */
    L=L.filter(function(r,i){for(var j=0;j<i;j++){var q=L[j];if(q.p===r.p&&fold(q.city)===fold(r.city)&&r.a<=addDays(q.b,1)){if(r.b>q.b)q.b=r.b;q.busy=q.busy||r.busy;return false}}return true});
    var by={},out=[];L.forEach(function(r){var k=fold(r.city)+'|'+r.a+'|'+r.b;if(!by[k]){by[k]={city:r.city,a:r.a,b:r.b,ps:[],busy:r.busy};out.push(by[k])}if(by[k].ps.indexOf(r.p)<0)by[k].ps.push(r.p)});return out}
  function mtHtml(){var L=mtList();if(!L.length)return '';var MS=function(m){return MN[m].slice(0,3)};
    var tile=function(a,b){var x=parts(a),y=parts(b);return '<span class="ovtl"><b>'+(a===b?x.d:x.d+'–'+y.d)+'</b><i>'+(x.m===y.m?MS(x.m):MS(x.m)+'–'+MS(y.m))+'</i></span>'};
    /* the same rows as Overlaps: dates, city, up to three faces, how many, and a chevron that opens who is going (See all on the right of the title) */
    var h='<div class="ovhd"><p class="ovh">Where '+(frV()==='best'?'besties':'friends')+' are going</p>'+(L.length>3?'<button type="button" class="ovall ovallt" id="mtall">'+(mtAll?'Show less':'See all')+'</button>':'')+'</div><div class="ovls">';
    (mtAll?L:L.slice(0,3)).forEach(function(r){var k=L.indexOf(r),gk='mt|'+fold(r.city)+'|'+r.a+'|'+r.b,op=ovOpen===gk,n=r.ps.length;
      h+='<div class="ovrw ovmany ovtrip'+(op?' on':'')+'">'+tile(r.a,r.b)
        +'<span class="ovmid"><button type="button" class="tog" data-ogx="'+esc(gk)+'">'+esc(r.city)+'</button><span class="ovstk">'+r.ps.slice(0,3).map(function(p){return face(p,24,false)}).join('')+'</span><span class="ovcnt">'+(n===1?esc(people[r.ps[0]].n.split(' ')[0]):n+' friends')+'</span></span>'
        +'<button type="button" class="ovgo" data-ogx="'+esc(gk)+'" aria-expanded="'+op+'" aria-label="Who is going to '+esc(r.city)+'">\u203a</button></div>'
        +(op?'<div class="ovwho ovwht">'+r.ps.map(function(p){return '<button type="button" class="ovw1" data-cal="'+p+'">'+face(p,32,false)+'<span class="ovwt">'+esc(people[p].n)+'<i>'+range(r.a,r.b)+'</i></span><b>\u203a</b></button>'}).join('')+(r.busy?'':'<button type="button" class="padd mtb" data-mt="'+k+'" style="margin:6px 0 4px 12px">Me too</button>')+'</div>':'')});
    return h+'</div>'}
  function quickTrip(c,a,b,msg){/* never two trips on the same days: say which one is already there */
    var cl=people[0].stays.filter(function(s){return s.a<=b&&s.b>=a})[0];if(cl){toast('You already have '+cl.city+' on '+range(cl.a,cl.b));return}
    var ns={city:c,a:a,b:b,e:emoFor(0,c),note:''};var made=addMine(ns);index();renderAll();log('quick_trip');
    undoToast(msg,function(){var k=people[0].stays.indexOf(ns);if(k>=0)people[0].stays.splice(k,1);made.then(function(id){if(id)keep(api.deleteTrip(id))});index();renderAll()})}
  document.addEventListener('click',function(e){var t=e.target.closest('[data-dmt]');if(!t)return;tap();var i=+t.getAttribute('data-dmt'),fs=stayAt(i,selD);if(!fs)return;
    quickTrip(fs.city,fs.a<T?T:fs.a,fs.b,'Added '+fs.city+', with '+people[i].n);t.outerHTML='<span class="padd done mtb">Added</span>'});
  document.addEventListener('click',function(e){var t=e.target.closest('[data-hq],[data-hqx],[data-hqo],[data-mt],#mtall');if(!t||!($('frgo').contains(t)||($('hqpop')&&$('hqpop').contains(t))))return;tap();
    if(t.id==='mtall'){mtAll=!mtAll;renderOverlaps();return}
    if(t.hasAttribute('data-hqx')){lsSet('ov-hq-'+t.getAttribute('data-hqx'),'1');renderOverlaps();return}
    var w=holWins().filter(function(x){return x.k===(t.getAttribute('data-hq')||t.getAttribute('data-hqo'))})[0];
    if(t.hasAttribute('data-hqo')){if(w){hqLater=true;renderHq();addMan=true;openRange(w.a,w.b)}return}
    if(t.hasAttribute('data-hq')){if(!w)return;var c=t.getAttribute('data-hc');lsSet('ov-hq-'+w.k,'1');if(!c){toast('Got it: '+w.t+' at home in '+people[0].home);renderOverlaps();return}quickTrip(c,w.a,w.b,w.t+' in '+c+' added');return}
    if(t.hasAttribute('data-mt')){var r=mtList()[+t.getAttribute('data-mt')];if(!r)return;quickTrip(r.city,r.a,r.b,'Added '+r.city+', with '+people[r.ps[0]].n)}});
  /* with only a few friends, their friends are shown open at the top, ready to add */
  function fewPy(){if(people.length<2||people.length>6)return '';if(pymk===null||pymkN!==people.length){loadPymk();return ''}var L=pymkLive().slice(0,12);if(!L.length)return '';
    /* open at first; a tap on the title closes it, another tap opens it again (remembered) */
    var shut=lsGet('ov-fpy')==='0',n=L.filter(function(x){return x.status!=='sent'}).length;
    var hd='<button type="button" class="pymkt'+(shut?'':' on')+'" data-fpyt="1"><span>People you may know</span><i>'+n+'</i><b>'+(shut?'\u25be':'\u25b4')+'</b></button>';
    if(shut)return '<div class="ipy fpy">'+hd+'</div>';
    return '<div class="ipy fpy">'+hd+'<div class="pymk">'+L.map(function(x){return '<div class="foft"><button type="button" class="pymkx" data-pymkx="'+esc(x.id)+'" aria-label="Hide '+esc(String(x.name||'').split(' ')[0])+'">\u00d7</button>'+fofAv(x,52)+'<b>'+esc(String(x.name||'').split(' ')[0])+'</b><i>'+(x.common>1?x.common+' friends in common':esc(x.via||x.home||''))+'</i>'+fofBtn(x)+'</div>'}).join('')+'</div></div>'}
  document.addEventListener('click',function(e){if(!e.target.closest('#friends [data-fpyt]'))return;tap();lsSet('ov-fpy',lsGet('ov-fpy')==='0'?'1':'0');renderFriends()});
  document.addEventListener('click',function(e){var fa=e.target.closest('#ovlist [data-fadd]');if(!fa||fa.disabled||fa.classList.contains('done'))return;tap();var fid=fa.getAttribute('data-fadd');fa.disabled=true;
    api.requestUser(fid).then(function(st){(pymk||[]).forEach(function(x){if(x.id===fid)x.status=st==='friend'?'friend':'sent'});fa.textContent=st==='friend'?'Friends!':'Requested';fa.classList.add('done');fa.disabled=false;log('pymk_add');if(st==='friend')reload()},function(){fa.disabled=false;toast('Could not send. Try again.')})});
  /* a new person with no friends yet: add Bianca in one tap, then an arrow up to the search box to find their friends */
  var bia=null,biaAsk=false;
  function startHtml(){if(!biaAsk&&api.searchPeople){biaAsk=true;api.searchPeople('bianca').then(function(l){bia=(l||[]).filter(function(x){return x.username==='bianca'})[0]||null;if(bia)renderOverlaps()},function(){})}
    var b=bia,st=b&&b.status;
    return '<div class="stc"><p class="stn">Know Bianca? She made Overlap</p>'
      +(b?'<div class="stb"><span class="pav">'+(b.avatar_url?'<img src="'+esc(b.avatar_url)+'" alt="">':'B')+'</span><span class="tx"><b>Bianca</b><i>@bianca</i></span>'
        +(st==='sent'||st==='friend'?'<span class="padd done">Requested</span>':'<button type="button" class="padd" id="addbia">Add</button>')+'</div>':'')
      +(b&&(st==='sent'||st==='friend')?'<p class="stw">When Bianca accepts, her friends show up here, ready to add.</p>':'')
      +'</div>'}
  document.addEventListener('click',function(e){var t=e.target.closest('#addbia');if(!t||!bia)return;tap();t.disabled=true;
    api.requestUser(bia.id).then(function(st){bia.status=st==='friend'?'friend':'sent';log('add_bianca');if(st==='friend')reload();else renderOverlaps()},function(){t.disabled=false;toast('Could not send. Try again.')})});
  /* overlaps live at the top of Friends now, not in a tab of their own */
  var ovAll=false,ovOpen='';try{$('frov').appendChild($('ovlist'));$('frov').appendChild($('ovmap'))}catch(e){}
  /* under the list on Friends: where your Besties, or all friends, are going; the holiday question only under All friends */
  function renderGo(){var v=frV();$('frgo').hidden=frView!=='fr'||!!q||fEdit||v==='map';
    /* no Where besties are going list: the box above and the map below are enough */
    $('frgo').innerHTML='';renderHq()}
  var hqLater=false;
  /* the holiday question is a small window over any page, closed with its X */
  /* the privacy policy changed on 20 Dec 2026: say it once, in a small window */
  function renderPP(){if(typeof qPop!=='function')return;qPop('pp',ready&&!api.PP_SEEN&&people[0]&&people[0].home&&!lsGet('ov-pp1220')?'<div class="homeq pop"><button type="button" class="popx" data-popx="ov-pp1220" aria-label="Close">\u00d7</button><div class="hd">We updated our privacy policy</div><p class="hint">Overlap is now invite only, and we explain how we keep it safe.</p><a class="add hd" href="https://biancavalma.github.io/privacy.html" data-popx="ov-pp1220">Read it</a></div>':'')}
  function renderHq(){renderPP();var el=$('hqpop');if(!el){el=document.createElement('div');el.id='hqpop';document.body.appendChild(el)}var h=ready&&people[0]&&people[0].home&&!hqLater&&$('sheet').hidden?qkHtml():'';if(el.innerHTML!==h)el.innerHTML=h}
  function renderOverlaps(){
    var rs=overlaps(true), h='';ovRs=[];
    if(!people[0].home){h='<div class="card list"><div class="hd">Start with where you live</div><p class="hint">You show up in your home city every day. Add a trip whenever you travel.</p><button type="button" class="ghost" data-home="1" style="margin:0 0 6px">Set my home city</button></div>'}
    else if(people.length<2&&people[0].user!=='bianca'){h=startHtml()}
    else if(!rs.length){h='<div class="card list"><div class="hd">No overlaps yet</div><p class="hint">'+(people.length<2?'Invite a friend, then you see here when you are in the same city.':'Add your next trip and you see here who will be there too.')+'</p>'+(people.length<2?'<button type="button" class="ghost" id="ovinv" style="margin:0 0 6px">Invite a friend</button>':'')+'</div>'}
    else{
      /* overlaps in your own city are hidden behind one row: you already know you live in the same place */
      var away=rs.filter(function(r){return !r.both}), home=rs.filter(function(r){return r.both}), showH=homeOpen;
      var groups=function(list){var by={},order=[];list.forEach(function(r){if(!by[r.p]){by[r.p]=[];order.push(r.p)}by[r.p].push(r)});return order.sort(function(x,y){return String(people[x].n).localeCompare(String(people[y].n))}).map(function(k){return by[k]})};
      /* one row per friend, like Friends: face, name, where they live, each overlap as a yellow line (tap it to message about it) */
      var card=function(g){var r0=g[0],p=r0.p,i0=ovRs.length;
        /* three small circles, like on a friend's page: message, let's meet, their calendar */
        var act='<span class="ovact"><button type="button" class="oc oc1" data-owa="'+i0+'" aria-label="WhatsApp">'+WA+'</button>'+(v10?'<button type="button" class="oc oc2" data-om="'+i0+'" aria-label="More">'+CLINK+'</button>':'')+'</span>';
        h+='<div class="frl"><div class="fcard"><span class="fpic" data-cal="'+p+'" role="button">'+face(p,52,false)+'</span><span class="tx"><b class="fn">'+esc(people[p].n)+'</b><i>'+esc(status(p,true))+'</i>'
          +g.map(function(r){var k=ovRs.length;ovRs.push(r);return '<button type="button" class="tog" data-oi="'+k+'">'+TOGS+esc(r.fc)+', '+range(r.a,r.b)+(r.ctry?' \u00b7 also in '+esc(CTRYN[r.ctry]||r.fc):r.km?' \u00b7 '+r.km+' km from you':'')+'</button>'}).join('')
          +'</span></div>'+act+'</div>'};
      /* date first: a small calendar tile, the place as the yellow line, the friends there as small faces below; friends in the same place on the same days share one row */
      var MS=function(m){return MN[m].slice(0,3)};
      var tile=function(a,b){var x=parts(a),y=parts(b),top=a===b?String(x.d):x.d+'–'+y.d,bot=x.m===y.m?MS(x.m):MS(x.m)+'–'+MS(y.m);
        return '<span class="ovtl"><b>'+top+'</b><i>'+bot+'</i></span>'};
      /* one row per trip of yours (Florence in December and Florence in January are two), a tap drops down who is there and when;
         friends who come to your city while you are home share one row */
      /* the same city on days that touch is one trip, even when it was added in two pieces (Costa Rica on the 26th, then 27 to 5) */
      var stretch=function(st){var a=st.a,b=st.b,more=true,c=fold(st.city);while(more){more=false;people[0].stays.forEach(function(x){if(fold(x.city)!==c||x.a>addDays(b,1)||x.b<addDays(a,-1))return;if(x.a<a){a=x.a;more=true}if(x.b>b){b=x.b;more=true}})}return {a:a,b:b}};
      var trips=function(rs){var by={},out=[],put=function(g,r){var w=g.ps.filter(function(x){return x.p===r.p})[0];if(w)w.rs.push(r);else g.ps.push({p:r.p,rs:[r]})},home=null;
        rs.forEach(function(r){var st=stayAt(0,r.a<T?T:r.a);
          if(st){var z=stretch(st),k=fold(st.city)+'|'+z.a;if(!by[k]){by[k]={k:k,a:z.a,b:z.b,city:st.city,ps:[]};out.push(by[k])}put(by[k],r);return}
          /* at home: visits on days that touch share a row, with their days */
          if(!home||r.a>addDays(home.b,1)){home={k:'home|'+r.a,a:r.a,b:r.b,city:people[0].home||r.city,ps:[]};out.push(home)}
          if(r.b>home.b)home.b=r.b;put(home,r)});
        /* a friend there for two touching pieces is one stay too */
        out.forEach(function(g){g.ps.forEach(function(w){var m=[];w.rs.forEach(function(r){var l=m[m.length-1];if(l&&fold(l.fc)===fold(r.fc)&&r.a<=addDays(l.b,1)){if(r.b>l.b)l.b=r.b}else m.push(Object.assign({},r))});w.rs=m})});
        return out.sort(function(x,y){return x.a<y.a?-1:x.a>y.a?1:0})};
      /* when, and where if it is not the same city as yours ("in Pistoia, 17 to 23 Dec") */
      var whenOf=function(g,w){var by={},o=[];w.rs.forEach(function(r){var c=fold(r.fc)===fold(g.city)?'':r.ctry?(fold(CTRYN[r.ctry]||'')===fold(g.city)||ctryOf(g.city)?r.fc:CTRYN[r.ctry]||r.fc):r.fc;if(!by[c]){by[c]=[];o.push(c)}by[c].push(range(r.a<T?T:r.a,r.b))});
        return o.map(function(c){return (c?'in '+esc(c)+', ':'')+by[c].join(', ')}).join(' \u00b7 ')};
      var rowT=function(g){var op=ovOpen===g.k,k0=ovRs.length;g.ps.forEach(function(w){ovRs.push(w.rs[0])});var n=g.ps.length;
        h+='<div class="ovrw ovmany ovtrip'+(op?' on':'')+'">'+tile(g.a<T?T:g.a,g.b)
          +'<span class="ovmid"><button type="button" class="tog" data-ogx="'+esc(g.k)+'">'+TOGS+esc(g.city)+'</button><span class="ovstk">'+g.ps.slice(0,3).map(function(w){return face(w.p,24,false)}).join('')+'</span><span class="ovcnt">'+(n===1?esc(people[g.ps[0].p].n.split(' ')[0]):n+' friends')+'</span></span>'
          +'<button type="button" class="ovgo" data-ogx="'+esc(g.k)+'" aria-expanded="'+op+'" aria-label="Who is in '+esc(g.city)+'">\u203a</button></div>'
          +(op?'<div class="ovwho ovwht">'+g.ps.map(function(w,j){return '<button type="button" class="ovw1" data-oi="'+(k0+j)+'">'+face(w.p,32,false)+'<span class="ovwt">'+esc(people[w.p].n)+'<i>'+whenOf(g,w)+'</i></span><b>\u203a</b></button>'}).join('')+'</div>':'')};
      var gh=groups(home), BX='<div class="ovfs">';
      var hdr=function(cls,t){h+='<div class="ovhd"><p class="ovh'+cls+'">'+t+'</p></div>'};
      /* the first three trips, See all for the rest */
      /* See all sits on the right of Coming up, so the map below starts higher */
      var tl=away.length?trips(away):[];
      h='<div class="ovhd"><p class="ovh">Coming up</p>'+(tl.length>3?'<button type="button" class="ovall ovallt" id="ovall">'+(ovAll?'Show less':'See all')+'</button>':'')+'</div>';
      if(away.length){h+='<div class="ovls">';(ovAll?tl:tl.slice(0,3)).forEach(rowT);h+='</div>'}
      else h+=soloHome();
    }
    /* Overlaps shows only overlaps; where friends are going and the holiday question live under Friends */
    topCard=true;
    $('ovlist').innerHTML=h;
    renderGo();
    if($('ovall'))$('ovall').onclick=function(){tap();ovAll=!ovAll;renderOverlaps()};
    if($('ovinv'))$('ovinv').onclick=function(){sheet='invite';renderSheet()};
  }
  
  $('ovlist').addEventListener('click',function(e){if(e.target.closest('#soxx')){tap();lsSet('ov-solox','1');renderOverlaps();return}if(e.target.closest('[data-home]')){sheet=homeSheet();selD=null;renderSheet()}})
  $('ovlist').addEventListener('click',function(e){var b=e.target.closest('.soit[data-ed]');if(b){tap();openEdit(+b.getAttribute('data-ed'));return}if(e.target.closest('#soadd')){tap();$('add').click()}});;
  $('add2').onclick=function(){$('add').click()};
  $('tadd').onclick=function(){tap();$('add').click()};
  /* in Meet, tapping the friend opens their calendar */
  document.addEventListener('click',function(e){if(e.target.closest('#mwhob')&&meetF!=null)openFriendCal(meetF)});
  /* the In Zurich list always starts closed, and closes again when you leave Friends */
  var homeOpen=false;
  ['t-cal','t-me'].forEach(function(t){var el=$(t);if(el)el.addEventListener('click',function(){homeOpen=false})});
  function openFriendCal(k){if(!people[k])return;tap();onlyMe=false;selC=null;selP=k;selD=null;sheet=null;tab='cal';jump();renderAll();top0()}
  $('frgo').addEventListener('click',function(e){var gx=e.target.closest('[data-ogx]');if(gx){tap();var gk=gx.getAttribute('data-ogx');ovOpen=ovOpen===gk?'':gk;renderOverlaps();return}
    var fp=e.target.closest('[data-cal]');if(fp)openFriendCal(+fp.getAttribute('data-cal'))});
  $('ovlist').addEventListener('click',function(e){var gx=e.target.closest('[data-ogx]');if(gx){tap();var gk=gx.getAttribute('data-ogx');ovOpen=ovOpen===gk?'':gk;renderOverlaps();return}
    var fp=e.target.closest('[data-cal]');if(fp){openFriendCal(+fp.getAttribute('data-cal'));return}
    var ow=e.target.closest('[data-owa]');if(ow){var rw=ovRs[+ow.getAttribute('data-owa')];if(!rw)return;tap();log('ov_msg');api.openExternal('https://wa.me/'+String(people[rw.p].phone||'').replace(/\D/g,'')+'?text='+encodeURIComponent(waText(rw)));return}var b=e.target.closest('button[data-oi]');if(b){tap();openMsg(ovRs[+b.getAttribute('data-oi')]);return}
    /* a tap anywhere on an overlap row opens it, like its arrow */
    if(!e.target.closest('button,[role=button]')){var rw=e.target.closest('.ovrw');var go=rw&&rw.querySelector('.ovgo');if(go){go.click();return}}
    var m=e.target.closest('[data-om]');if(m){var r=ovRs[+m.getAttribute('data-om')];if(!r)return;tap();meetF=r.p;meetC=r.fc||r.city;meetA=r.a<T?T:r.a;meetB=r.b;meetD=null;meetW=-1;selD=null;meetPlain=false;sheet='meet';renderSheet()}});
  $('t-cal').onclick=function(){tab='cal';renderAll();top0()};
  $('t-fr').onclick=function(){tab='fr';frView='fr';fView='all';renderAll();top0()};
  /* the map is put away for now (30 Dec 2026): no button on You or Friends opens it. To bring it back: a button that calls openMap('me') or openMap('fr') */
  $('mapback').onclick=function(){tap();tab='fr';frView='fr';renderAll();top0()};
  $('reord').onclick=function(){tap();sheet='reorder';selD=null;renderSheet()};
  $('newbiex').onclick=function(){tap();$('newbie').hidden=true;sheet='start';renderSheet()};
  /* the welcome card goes once someone is added or the page is left */
  ['t-cal','t-ov','t-me'].forEach(function(t){var el=$(t);if(el)el.addEventListener('click',function(){var nb=$('newbie');if(nb)nb.hidden=true})});

  /* filters: everyone, only me, one city, one friend */
  /* one filter button: it says what you are looking at, tap it to choose */
  /* one filter button: it says what you are looking at; tap it to choose, × goes back to everyone */
  function renderPills(){
    var cs=cities();if(selC&&cs.indexOf(selC)<0)selC=null;
    /* the filter says whose calendar you are looking at */
    var lab=onlyMe||selP===0?'Your calendar':selC?'<span class="flab">'+esc(selC)+' calendar</span>':selP!==null?face(selP,22,false)+'<span class="flab">'+esc(people[selP].n.split(' ')[0])+'\u2019s calendar</span>':'All friends';
    var on=onlyMe||selC||selP!==null;
    /* the soft yellow key on top of the calendar: not needed when you look at your own calendar */
    if($('clg'))$('clg').hidden=!!(onlyMe||selP===0);
    /* whose calendar (Dec 2026): a row of faces like stories. Search first, then All, Just me, besties, everyone */
    var me0=onlyMe||selP===0, all0=!on;
    var circ=function(f,inner,lab,sel,cls,extra){return '<button type="button" class="pillb stc'+(sel?' on':'')+(cls?' '+cls:'')+'" data-f="'+f+'"'+(extra||'')+'><span class="stf">'+inner+'</span><span class="stl">'+lab+'</span></button>'};
    var ord=people.map(function(q,i){return i}).slice(1).sort(function(a,b){var ba=grpOf(people[a].id)==='best'?0:1,bb=grpOf(people[b].id)==='best'?0:1;return ba-bb||String(people[a].n).localeCompare(String(people[b].n))});
    if(selP!==null&&selP>0){ord=ord.filter(function(i){return i!==selP});ord.unshift(selP)}
    /* search stays still on the right (#srchb), the faces slide next to it */
    $('pills').innerHTML=circ('all','<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="9" cy="8.5" r="3.3"/><path d="M2.8 19.5c.9-3.3 3.3-5.1 6.2-5.1s5.3 1.8 6.2 5.1"/><path d="M15.2 5.4a3.2 3.2 0 0 1 0 6.2M17.6 14.7c1.9.6 3.1 2.3 3.6 4.8"/></svg>','All',all0,'sta')
      +circ('me',people[0].av?face(0,38,false):'<b>Me</b>','Just me',me0,'stm')
      +(selC?circ('menu','<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',esc(selC),true,'stcity'):'')
      +ord.map(function(i){return circ('p',face(i,38,false),esc(String(people[i].n).split(' ')[0]),selP===i,'',' data-pi="'+i+'"')}).join('');
    if(selC||selP!==null&&selP>0){var sb=$('pills').querySelector('.stc.on');if(sb)try{$('pills').scrollLeft=0}catch(e){}}
  }
  $('srchb').onclick=function(){tap();sheet='filter';selD=null;renderSheet()};
  $('pills').addEventListener('click',function(e){
    var b=e.target.closest('button.pillb');if(!b)return;var f=b.getAttribute('data-f');tap();
    setTimeout(function(){var g=$('grid');g.classList.remove('swap');void g.offsetWidth;g.classList.add('swap');clearTimeout(g._sw);g._sw=setTimeout(function(){g.classList.remove('swap')},700)},0);
    if(f==='p'){var pi=+b.getAttribute('data-pi');onlyMe=false;selC=null;selD=null;selP=selP===pi?null:pi;renderAll();return}
    if(f==='all'){onlyMe=false;selC=null;selP=null;selD=null;renderAll();return}
    /* one tap to your own calendar, easy to find for new people */
    if(f==='me'){onlyMe=true;selC=null;selP=null;selD=null;renderAll();top0();return}
    sheet='filter';selD=null;renderSheet();
  });

  /* the calendar is one long list of months: scroll down to go forward, no left and right */
  var NB=0, NM=12, lastKey='', scrolling=false;
  var TRASH='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>';
  /* the yellow says in words what it means: "Both in Florence" with one friend open, "Florence with Mati" in All.
     On short bands the longest wording that fits is used (Dec 2026: friends did not understand the colour alone) */
  var mcx=null;function txtW(t){try{if(!mcx){mcx=document.createElement('canvas').getContext('2d')}mcx.font='700 10px Figtree,sans-serif';return mcx.measureText(t).width}catch(e){return t.length*5.4}}
  /* a small flag before the city, on trips and days together only (home days stay plain) */
  var CALFL=!import.meta.env.PROD&&/[?&]fl\b/.test(location.search), fitPad=0; /* off for now: with many trips it is too busy */
  function calFlag(c){if(!CALFL||!c)return '';var f=cFlag(c);return f==='\ud83d\udccd'?'':f}
  function flagTag(f){return f?'<span class="cfl" aria-hidden="true">'+f+'</span>':''}
  function fitLab(opts,days){var g=$('grid'),w=((g&&g.clientWidth||370)-20)/7*days-10-fitPad;for(var i=0;i<opts.length;i++)if(txtW(opts[i])-opts[i].length*.25<=w)return opts[i];return opts[opts.length-1]}
  /* the names when they fit: all of them, or the first ones and how many more; otherwise just how many */
  function withLab(city,ids,days){var n=ids.length,f=n===1?String(people[ids[0]].n).split(' ')[0]:'';
    if(n===1)return fitLab([city+' with '+f,'With '+f,f].concat(f.length>6?[f.slice(0,5)+'\u2026']:[]),days);
    var nm=ids.slice().sort(function(a,b){var x=grpOf(people[a].id)==='best'?0:1,y=grpOf(people[b].id)==='best'?0:1;return x-y||String(people[a].n).localeCompare(String(people[b].n))}).map(function(i){return String(people[i].n).split(' ')[0]}),o=[];
    o.push(city+' with '+nm.slice(0,-1).join(', ')+' and '+nm[n-1]);
    for(var k=n-1;k>=2;k--)o.push(city+' with '+nm.slice(0,k).join(', ')+' +'+(n-k));
    return fitLab(o.concat([city+' with '+n+' friends',city+' with '+n,'With '+n]),days)}
  /* where you are together: when one of you wrote only the country, the country (a friend in San Jos\u00e9, you in "Costa Rica") */
  /* the widths are right only once the app's font is there */
  try{document.fonts.load('700 10px Figtree').then(function(){mcx=null;if(booted)renderGrid()})}catch(e){}
  function togCity(d,ids,def){var L=where(0,d),ct=null;for(var i=0;i<ids.length;i++){var W=where(ids[i],d),x=area(L,W);if(!x||x.k!=='country')return def;ct=ctryOf(L)?L:W}return ct||def}
  function monthCells(y,m){
    var lead=(new Date(y,m,1).getDay()+6)%7, n=new Date(y,m+1,0).getDate(), h='', i, p, D=[];
    /* first pass: who is there each day, and what kind of band the day gets */
    for(i=1;i<=n;i++){
      var d=iso(y,m,i), who=[];
      /* with no filter on, a friend only appears on days you are in the same city and one of you travelled */
      var L0=where(0,d);
      if(d>=T&&!onlyMe)for(p=1;p<people.length;p++){
        if(selP===null&&!selC){if(L0&&(tripAt(0,d)||tripAt(p,d))&&meets(L0,where(p,d),true))who.push(p)}
        else if(shows(p,d))who.push(p);
      }
      var hk=d>=T&&hitKind(d), st=(d>=T?shows(0,d):selP===null&&!selC)?stayAt(0,d):null, isH=hk==='h'||hk==='c', isC=false;
      /* yellow gets stronger with more friends: 1, 2 to 3, 4 or more; a new band starts when the level changes */
      var lv=isH?(who.length>=4?3:who.length>=2?2:1):0;
      var key=isC&&!st?'c':isH?(selP!==null?'h|'+(where(selP,d)||''):'h|'+(where(0,d)||'')):st?'m|'+fold(st.city):(selP!==null&&who.length)?'f|'+(where(selP,d)||''):(selC&&who.length)?'f|'+selC:'';
      /* days with no trip are days at home: said in the calendar, so it is not left to guess */
      if(key&&d>=T){var mk=stayAt(selP!==null?selP:0,d);if(mk&&mk.maybe)key+='|?'}
      if(!key&&d>=T&&selP===null&&!selC&&people[0].home&&people[0].stays.length)key='z';
      /* a friend's calendar also shows where they live on days they are not travelling (21 Dec 2026) */
      if(!key&&d>=T&&selP!==null&&people[selP]&&people[selP].home)key='z';
      /* a travel day: one trip ends and another starts on the same day, so the day shows both places, not just one */
      var pv=selP!==null?selP:0,cov=(people[pv].stays||[]).filter(function(x){return x.a<=d&&x.b>=d}),shown=selP!==null?stayAt(selP,d):st,two=null;
      if(cov.length>1&&shown)two=cov.filter(function(x){return x!==shown&&x.city!==shown.city&&(x.a===d||x.b===d||shown.a===d||shown.b===d)})[0]||null;
      D.push({d:d,who:who,st:st,isH:isH,isC:isC,key:key,lv:lv,two:two,shown:shown});
    }
    /* each band gets one short label: your city, or one friend's name (+ how many more) */
    function label(s,e){
      var k=D[s].key;if(k==='z')return people[selP!==null&&people[selP]?selP:0].home;if(k.charAt(0)==='m'){var st0=D[s].st,d0=D[s].d,also=people[0].stays.filter(function(y){return y!==st0&&y.a<=d0&&y.b>=d0&&!(y.b===d0&&y.a<d0)&&!(y.a===d0&&st0.b===d0)}).map(function(y){return y.city}).filter(function(c,j,l){return c!==st0.city&&l.indexOf(c)===j});
        /* two of your trips on the same days: both names, never one hiding the other */
        if(also.length)return st0.city+' + '+also.join(' + ');return st0.city+(st0.note?' \u00b7 '+String(st0.note).trim():'')}
      /* with one friend selected, every band says the city, never their name */
      if(selP!==null&&k.charAt(0)==='h'){var fc=togCity(D[s].d,[selP],where(selP,D[s].d)||'');return fitLab(['Both in '+fc,'Both'],e-s+1)}
      if(selP!==null&&k.charAt(0)==='f')return where(selP,D[s].d)||'';
      /* overlaps carry no names in the grid: the colour says how many, tapping the day says who */
      if(k.charAt(0)==='h'&&selP===null)return '';
      var cnt={};for(var j=s;j<=e;j++)D[j].who.forEach(function(x){cnt[x]=(cnt[x]||0)+1});
      var ids=Object.keys(cnt).map(Number);if(!ids.length)return '';
      /* the name matches where the band starts: friends there on its first day first, then close friends, then the most days */
      var f0=D[s].who;
      ids.sort(function(x,y){var px=f0.indexOf(x)>=0,py=f0.indexOf(y)>=0;if(px!==py)return px?-1:1;var cx=closeIds.indexOf(people[x].id)>=0,cy=closeIds.indexOf(people[y].id)>=0;if(cx!==cy)return cx?-1:1;if(cnt[y]!==cnt[x])return cnt[y]-cnt[x];return (oftenSet[y]?1:0)-(oftenSet[x]?1:0)});
      return people[ids[0]].n.split(' ')[0]+(ids.length>1?' +'+(ids.length-1):'');
    }
    var lab=[];for(i=0;i<n;i++){if(!D[i].key||(i>0&&D[i-1].key===D[i].key&&(i+lead)%7!==0))continue;var e=i;while(e+1<n&&D[e+1].key===D[i].key&&(e+1+lead)%7!==0)e++;/* one label per week row, counting only the friends in that row */var t=label(i,e);for(var j=i;j<=e;j++)lab[j]=t}
    for(i=0;i<lead;i++)h+='<span></span>';
    for(i=1;i<=n;i++){
      var x=D[i-1], col=(lead+i-1)%7, k=x.key; d=x.d;
      /* one continuous band; each day keeps its own yellow and its own count */
      var sq=x.isH&&selP===null, bp=k&&col>0&&i>1&&D[i-2].key===k, bn=k&&col<6&&i<n&&D[i].key===k;
      var band=k==='z'?' homed'+(bp?' hp':'')+(bn?' hn':''):k?(x.isH?' hit'+(selP===null?' lv'+x.lv:''):x.isC?' mine chit':' mine')+(bp?' hp':'')+(bn?' hn':''):'';
      var cls=(x.two&&d>=T&&chgMode()==='B'&&k?'split ':'')+(chgMode()==='B'&&i>1&&D[i-2].two&&D[i-2].d>=T&&D[i-2].two.a===D[i-2].d?'afsplit ':'')+'cell c'+col+(col>4?' we'+(col===5?' sat':''):(HOL[d]?' we hol':''))+(d<T?' past':'')+(d===T?' today':'')+band+(d===selD||d===gs||d===rsB?' sel':'')+(rsB&&d>=selD&&d<=rsB?' rng':'');
      if(k&&!bp&&(lab[i-1]||x.isH&&selP===null&&d>=T))cls+=' haslab';
      /* a trip that may not happen is striped; a trip only I can see has a small lock */
      var sv=k&&k!=='z'?stayAt(selP!==null?selP:0,d):null,lk=sv&&sv.priv&&selP===null?LOCK:'';if(sv&&sv.maybe)cls+=' maybe';
      /* days together at home keep the lighter home colour */
      if(x.isH&&!stayAt(selP!==null?selP:0,d))cls+=' athome';
      var mt=meetups.some(function(m){return m.day===d&&m.status==='yes'});
      /* the label sits on the first day of the band and again at the start of each new week */
      /* an overlap stretch names its city on its first day, in place of the faces */
      var hl=x.isH&&selP===null&&!bp&&d>=T?(where(0,d)||''):'';
      var lb='';if(hl){var hn=1,hs={};while(col+hn<7&&i+hn<=n&&D[i+hn-1].key===k)hn++;for(var q0=i-1;q0<i-1+hn;q0++)D[q0].who.forEach(function(w){hs[w]=1});
        var hc=togCity(d,x.who,hl),hf=hn>1?calFlag(hc):'';fitPad=hf?14:0;lb='<span class="blab hlab" style="width:calc('+hn+'00% - 8px)">'+lk+flagTag(hf)+esc(withLab(hc,Object.keys(hs).map(Number),hn))+'</span>';fitPad=0}
      if(!lb&&k&&!bp&&lab[i-1]){var len=1;while(col+len<7&&i+len<=n&&D[i+len-1].key===k)len++;var zs=k!=='z'&&stayAt(selP!==null?selP:0,d);lb='<span class="blab" style="width:calc('+len+'00% - 10px)">'+lk+flagTag(zs?calFlag(zs.city):'')+esc(lab[i-1])+'</span>'}
      h+='<button type="button" class="'+cls+'" data-d="'+d+'" aria-label="'+d+(lab[i-1]?', '+esc(lab[i-1]):'')+(sq&&x.who.length?', '+x.who.length+' friend'+(x.who.length>1?'s':''):'')+'"><span class="n">'+i+'</span>'+(mt?'<span class="mt" aria-label="Meeting"></span>':'')+lb+(x.two&&d>=T&&(chgMode()==='B'||!(k&&!bp&&lab[i-1]))?'<span class="chg2">'+(chgMode()==='B'?'':x.two.a===d?'\u2192 ':'\u2190 ')+esc(x.two.city)+'</span>':'')+'</button>';
    }
    return h;
  }
  /* who is there that day: up to two tiny circles (photo, or initials in the friend's colour) and +N;
     friends arriving that day first, then close friends */
  var LOCK='<svg class="lkc" width="8" height="10" viewBox="0 0 8 10" role="img" aria-label="Only you see it"><path d="M2 4.5V3a2 2 0 0 1 4 0v1.5" fill="none" stroke="currentColor" stroke-width="1.3"/><rect x=".4" y="4.3" width="7.2" height="5.5" rx="1.4" fill="currentColor"/></svg>';
  function dayAvs(w,d){var pd=addDays(d,-1),o=w.slice().sort(function(x,y){var ax=where(x,pd)!==where(x,d),ay=where(y,pd)!==where(y,d);if(ax!==ay)return ax?-1:1;var cx=closeIds.indexOf(people[x].id)>=0,cy=closeIds.indexOf(people[y].id)>=0;return cx===cy?0:cx?-1:1});
    return '<span class="dav">'+o.slice(0,2).map(function(i){var av=people[i].av;return av?'<img src="'+esc(av)+'" alt="">':'<b style="background:'+COL[i%COL.length]+'">'+esc(lab(i))+'</b>'}).join('')+(o.length>2?'<em>+'+(o.length-2)+'</em>':'')+'</span>'}
  /* friends you share many days with (a partner, a flatmate) get a soft yellow; meeting someone new stays bright */
  var oftenSet={};
  function calcOften(){oftenSet={};var cnt={},lim=addDays(T,90);overlaps().forEach(function(r){if(r.a>lim)return;var a=r.a<T?T:r.a,b=r.b>lim?lim:r.b;var n=Math.round((new Date(b+'T12:00')-new Date(a+'T12:00'))/864e5)+1;cnt[r.p]=(cnt[r.p]||0)+n});for(var k in cnt)if(cnt[k]>=20)oftenSet[k]=true}
  /* NB months before this one are open; jumping to an earlier month opens the past down to it */
  function startYM(){var nowI=n0.getFullYear()*12+n0.getMonth(),vI=vy*12+vm;if(nowI-vI>NB){NM+=nowI-vI-NB;NB=nowI-vI}var i=nowI-NB;return [Math.floor(i/12),i%12]}
  function renderGrid(){
    calcOften();var s0=startYM(), h='', k;
    for(k=0;k<NM;k++){var y=s0[0]+Math.floor((s0[1]+k)/12), m=(s0[1]+k)%12;
      h+='<section class="mon" data-y="'+y+'" data-m="'+m+'"><div class="mhd">'+MN[m]+(y!==n0.getFullYear()?' '+y:'')+'</div><div class="grid">'+monthCells(y,m)+'</div></section>'}
    $('grid').innerHTML=h;
    var key=vy+'-'+vm;
    if(key!==lastKey){lastKey=key;var sec=$('grid').querySelector('.mon[data-y="'+vy+'"][data-m="'+vm+'"]');
      if(sec&&!(vy===n0.getFullYear()&&vm===n0.getMonth()))requestAnimationFrame(function(){scrolling=true;toSec(sec);setTimeout(function(){scrolling=false},100)})}
    topLabel();
  }
  function stickH(){var t=document.querySelector('#app .top');return (t?t.offsetHeight:60)+4}
  /* the month bar sticks right under the header, whatever its height on this phone */
  /* the filter row lives inside the header, so one block stays still while scrolling (two separate ones wobble on iPhone) */
  (function(){var t=document.querySelector('#app .top'),r=document.querySelector('#v-cal .prow');if(t&&r)t.appendChild(r)})();
  /* the month bar too: inside the header, one block that never shakes (it used to be a second sticky bar under the header) */
  (function(){var t=document.querySelector('#app .top'),k=document.querySelector('.calcard .stick');if(!t||!k)return;var w=document.createElement('div');w.className='calcard calstick';w.appendChild(k);t.appendChild(w);var cl=document.querySelector('#v-cal .clrow'),fr=document.getElementById('calframe');if(cl&&fr)fr.insertBefore(cl,fr.firstChild)})();
  /* the month header and the days are one card: pull the days up under the header when nothing sits between them */
  function fuseCal(){try{var h=document.querySelector('#app .top .calstick'),c=document.querySelector('#v-cal>.calcard');if(!h||!c||h.hidden)return;
    /* measured only at the very top: while scrolling the card moves and must not be pushed back */
    if((window.scrollY||document.documentElement.scrollTop||0)>1||(c.parentElement&&c.parentElement.scrollTop>1))return;
    var between=false,e=c.previousElementSibling;while(e){if(!e.hidden&&e.getBoundingClientRect().height>0&&!e.classList.contains('clrow'))between=true;e=e.previousElementSibling}
    c.classList.toggle('fused',!between);document.documentElement.classList.toggle('calfused',!between);if(between){c.style.marginTop='';return}
    /* adjust from the current position without resetting it, and only for a small gap: never move the page while it scrolls */
    var cur=parseFloat(c.style.marginTop)||0,g=c.getBoundingClientRect().top-h.getBoundingClientRect().bottom,nx=Math.round(cur-g);
    if(Math.abs(g)>1&&nx<=0&&nx>=-80)c.style.marginTop=nx+'px'}catch(x){}}
  setTimeout(fuseCal,300);setTimeout(fuseCal,1200);window.addEventListener('resize',fuseCal);document.addEventListener('visibilitychange',fuseCal);setInterval(function(){if((window.scrollY||0)<2)fuseCal()},1500);
  function setHdr(){var t=document.querySelector('#app .top'),r=document.querySelector('#app .top .prow');if(r)r.hidden=tab!=='cal';var cs=document.querySelector('#app .top .calstick');if(cs)cs.hidden=tab!=='cal';if(t)document.documentElement.style.setProperty('--hdr',Math.floor(t.getBoundingClientRect().height)+'px')}
  window.addEventListener('resize',setHdr);setTimeout(setHdr,0);setTimeout(setHdr,600);
  /* the month name on top follows the month you are looking at */
  /* full year: twelve small months, arrows for other years, tap a month to jump there */
  var yv=null;
  function yearView(){
    var y=yv, h='<div class="shd"><div class="yhd"><button type="button" class="yar" id="ypr" aria-label="Previous year">‹</button><div class="hd">'+y+'</div><button type="button" class="yar" id="ynx" aria-label="Next year">›</button></div><button type="button" class="x" id="x" aria-label="Close">×</button></div><div class="yg">';
    for(var m=0;m<12;m++){
      var lead=(new Date(y,m,1).getDay()+6)%7, n=new Date(y,m+1,0).getDate(), cur=(y===n0.getFullYear()&&m===n0.getMonth());
      h+='<button type="button" class="ym'+(cur?' cur':'')+'" data-ym="'+y+'-'+m+'"><b>'+MN[m]+'</b><span class="yd">';
      for(var i=0;i<lead;i++)h+='<i></i>';
      for(i=1;i<=n;i++){var d=iso(y,m,i);h+='<i class="'+(d===T?'t':d>=T&&hit(d)?'h':d>=T&&stayAt(0,d)?'s':d<T?'p':'')+'">'+i+'</i>'}
      h+='</span></button>';
    }
    return h+'</div>';
  }
  function goMonth(y,m){
    vy=y;vm=m;var s0=startYM(), want=(y-s0[0])*12+(m-s0[1]);
    if(want+3>NM)NM=Math.min(NB+240,want+6);
    lastKey='';sheet=null;selD=null;renderAll();
  }
  var curSec=null;
  function topLabel(){
    var secs=$("grid").querySelectorAll(".mon"), stk=document.querySelector('.calcard .stick'), lim=(stk?stk.getBoundingClientRect().bottom:60)+8, cur=secs[0];
    for(var i=0;i<secs.length;i++){if(secs[i].getBoundingClientRect().top<=lim)cur=secs[i];else break}
    if(!cur)return;
    var y=+cur.getAttribute('data-y'), m=+cur.getAttribute('data-m');
    if(!scrolling){vy=y;vm=m;lastKey=vy+'-'+vm}
    if(cur!==curSec){if(curSec)curSec.classList.remove('cur');cur.classList.add('cur');curSec=cur}
    /* touch the bar only when the month really changes: writing it on every scroll frame makes it shake on the iPhone */
    var lb=MN[m]+' '+y;if($('mlabel').textContent!==lb)$('mlabel').textContent=lb;
    calTitle();
    var far=y!==n0.getFullYear()||m!==n0.getMonth();$('upb').classList.toggle('far',far);
    if($('tod').hidden!==!far)$('tod').hidden=!far;if($('mlabel').parentNode.classList.contains('far')!==far)$('mlabel').parentNode.classList.toggle('far',far);
  }
  /* one simple rule everywhere: the whole page scrolls, the small month bar sticks on top */
  function toSec(sec){var gd=sec.querySelector('.grid')||sec;window.scrollTo(0,gd.getBoundingClientRect().top+window.scrollY-stickH()+2)}
  /* more months load by themselves when the last one gets close */
  /* pull down at the top of the page to refresh, like every app */
  (function(){
    var el=document.createElement('div');el.id='ptr';el.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5"/></svg>';document.body.appendChild(el);
    var y0=null,dy=0,busy=false;
    document.addEventListener('touchstart',function(e){if(busy||sheet||window.scrollY>0||$('app').hidden){y0=null;return}y0=e.touches[0].clientY;dy=0},{passive:true});
    document.addEventListener('touchmove',function(e){if(y0===null)return;dy=e.touches[0].clientY-y0;if(dy<=0||window.scrollY>0){el.style.opacity=0;return}var k=Math.min(dy/80,1);el.style.opacity=k;el.style.transform='translateY('+(Math.min(dy,110)*.5-30)+'px) rotate('+(dy*3)+'deg) scale('+(.6+.4*k)+')'},{passive:true});
    document.addEventListener('touchend',function(){if(y0===null)return;y0=null;
      if(dy>=80&&window.scrollY<=0){busy=true;el.classList.add('spin');el.style.transform='translateY(20px)';tap();
        Promise.resolve(reload()).catch(function(){}).then(function(){setTimeout(function(){busy=false;el.classList.remove('spin');el.style.opacity=0;el.style.transform='translateY(-30px) scale(.6)'},300)})}
      else{el.style.opacity=0;el.style.transform='translateY(-30px) scale(.6)'}},{passive:true});
  })();
  /* the bottom bar gets smaller while you scroll down and comes back when you scroll up */
  var lastY=0;window.addEventListener('scroll',function(){var y=window.scrollY,tb=document.querySelector('.tabs');if(!tb)return;
    if(y<40||y<lastY-6)tb.classList.remove('mini');else if(y>lastY+6)tb.classList.add('mini');
    if(Math.abs(y-lastY)>6)lastY=y},{passive:true});
  document.addEventListener('click',function(e){if(e.target.closest('.tabs'))document.querySelector('.tabs').classList.remove('mini')},true);
  var tlT=0;document.addEventListener('scroll',function(){cancelAnimationFrame(tlT);tlT=requestAnimationFrame(function(){if($('v-cal').hidden)return;topLabel();if(sheet)return;

    var last=$('grid').lastElementChild;if(NM-NB<24&&last&&last.getBoundingClientRect().top<window.innerHeight*3){NM+=6;renderGrid()}})},{passive:true,capture:true});
  /* like booking a flight: tap the first day, then the last day, and the trip form opens with both */
  var pkHide=false, gs=null, gbar=document.createElement('div');gbar.className='gbar';gbar.hidden=true;document.body.appendChild(gbar);
  function showBar(){
    gbar.hidden=!gs;if(!gs)return;
    var mc=where(0,gs), ms=stayAt(0,gs), fr=[], names=[];
    for(var i=1;i<people.length;i++){var c=where(i,gs);if(c){fr.push(i);if(tripAt(i,gs)||c===mc)names.push(people[i].n+' '+(c===mc?'with you':'in '+c))}}
    var ovr=overlaps().filter(function(r){return r.a<=gs&&gs<=r.b})[0]||null;
    var line1=day(gs)+' \u00b7 '+(mc||'')+(ms&&ms.note?' \u00b7 '+ms.note:'');
    gbar.innerHTML='<button type="button" class="gi" id="gwho"><b>'+esc(line1)+'</b><i>'+(names.length?esc(names.slice(0,2).join(', '))+(names.length>2?' +'+(names.length-2):'')+' \u203a':'Tap your last day to add a trip')+'</i></button>'
      +(ovr?'<a class="g1 gwa" id="gwa" href="'+waHref(ovr)+'" target="_blank" rel="noopener">'+WAW+esc(people[ovr.p].n)+'</a>':'<button type="button" class="g1" id="g1">Just this day</button>')+'<button type="button" class="x" id="gx" aria-label="Clear">\u00d7</button>';
    $('gwho').onclick=function(){if(!fr.length)return;selD=gs;gs=null;showBar();sheet='day';renderGrid();renderSheet()};
    if($('g1'))$('g1').onclick=function(){openRange(gs,gs)};
    if($('gwa'))$('gwa').onclick=function(e){if(api.native){e.preventDefault();api.openExternal(this.href)}};
    $('gx').onclick=function(){gs=null;showBar();renderGrid()};
  }
  /* Somewhere else on the holiday question opens the form straight away, dates filled in, the city box ready */
  var addMan=false;
  /* tap a day, then a later day: the two become the first and last day of a new trip (like booking a stay) */
  var rsB=null;
  function openRange(a,d){
    gs=null;showBar();pkHide=true;
    edit=null;trip=null;ra=a;rb=d;var p=parts(a);ry=p.y;rm=p.m;
    wfSel=[];mbSel=false;sheet='add';renderGrid();renderSheet();
  }
  $('grid').addEventListener('click',function(e){
    /* show 6 more months before, and keep the month you were looking at in place */
    var pr=e.target.closest('.lprev .row[data-p]');if(pr){pickRow(pr);return}
    if(Date.now()-swiped<400)return;
    var c=e.target.closest('.cell');if(!c)return;
    var d=c.getAttribute('data-d');if(!d)return;
    /* tapping a day shows who is where in a small window; tapping a later day picks the dates of a new trip */
    if(selP!==null&&people[selP]){friendDay(selP,d);return}
    if(sheet==='day'&&selD&&!rsB&&d>=selD&&d>=T){rsB=d;renderGrid();renderSheet();return}
    gs=null;showBar();rsB=null;selD=d;sheet='day';renderGrid();renderSheet();
    /* keep the day you tapped in view above the small window */
    requestAnimationFrame(function(){var c2=document.querySelector('#grid .cell[data-d="'+d+'"]');if(!c2)return;var r=c2.getBoundingClientRect(),lim=innerHeight*0.5;if(r.bottom>lim)window.scrollBy({top:r.bottom-lim+20,behavior:'smooth'})});
  });
  /* the calendar opens on this month; past months stay above in grey, scroll up to see them */
  function top0(sm){if(tab==='cal')toToday(sm);else window.scrollTo(0,0)}
  function toToday(smooth){if(!hidePast&&NB===0){hidePast=true;trimPast()}if(NB>0){hidePast=true;NB=0;NM=12;vy=n0.getFullYear();vm=n0.getMonth();lastKey=vy+'-'+vm;renderGrid();window.scrollTo(0,0);return}var c=document.querySelector('#grid .cell.today');if(!c)return;var m=c.closest('.mon'),gd=m&&m.querySelector('.grid');if(m&&m===document.querySelector('#grid .mon')){window.scrollTo({top:0,behavior:smooth?'smooth':'auto'});return}if(gd){window.scrollTo({top:Math.max(0,gd.getBoundingClientRect().top+window.scrollY-stickH()+2),behavior:smooth?'smooth':'auto'});return}window.scrollTo({top:Math.max(0,c.getBoundingClientRect().top+window.scrollY-stickH()-6),behavior:smooth?'smooth':'auto'})}
  /* the calendar starts at this month; the small grey button next to the legend opens earlier months */
  $('prevb').onclick=function(){tap();var f=$('grid').querySelector('.mon'),y0=f?f.getBoundingClientRect().top:0;NB+=6;NM+=6;renderGrid();var f2=f&&$('grid').querySelector('.mon[data-y="'+f.getAttribute('data-y')+'"][data-m="'+f.getAttribute('data-m')+'"]');if(f2)window.scrollTo(0,f2.getBoundingClientRect().top+window.scrollY-y0-Math.min(window.innerHeight*.45,320))}
  /* the calendar opens on this week: earlier weeks stay hidden until you tap the up arrow (no legend, no Earlier months button) */
  var hidePast=true;
  function trimPast(){var g=document.querySelector('#grid .mon.cur .grid');if(!g)return;var k=[].slice.call(g.children),t=g.querySelector('.cell.today');var cut=hidePast&&NB===0&&t?Math.floor(k.indexOf(t)/7)*7:0;k.forEach(function(e,i){e.style.display=i<cut?'none':''})}
  renderGrid=(function(o){return function(){var r=o.apply(this,arguments);try{trimPast()}catch(e){}return r}})(renderGrid);
  function morePast(){var t=document.querySelector('#grid .cell.today'),y0=t?t.getBoundingClientRect().top:0;
    if(hidePast&&NB===0){hidePast=false;trimPast()}else{NB+=6;NM+=6;renderGrid()}
    var t2=document.querySelector('#grid .cell.today');if(t2)window.scrollBy(0,t2.getBoundingClientRect().top-y0)}
  /* earlier weeks with the up arrow next to Full calendar (pulling down stays free for refresh) */
  document.querySelector('.calcard .stick').appendChild($('upb'));
  $('upb').onclick=function(){tap();morePast()};
  $('tod').onclick=function(){vy=n0.getFullYear();vm=n0.getMonth();lastKey=vy+'-'+vm;selD=null;toToday(true)};
  var swiped=0;

  function row(p,a,b,attrs,tagged){
    return '<button type="button" class="row" '+attrs+'>'+face(p,36,false)+'<span class="tx"><b>'+a+'</b><i>'+b+'</i></span>'+(tagged?'<span class="tag">'+HEART+'with you</span>':'')+'</button>';
  }
  var LT='',LB='';
  /* no trips yet (design 3): the pins, "Where are you off to next?", Add your first trip, Invite a friend */
  /* no trips yet: just one question with one-tap answers ("Where are you for Christmas?"); with no holiday near, Add your first trip */
  function ftChips(w){var me=people[0],cs=myCities();COMMON.forEach(function(c){if(cs.length<4&&!area(c,me.home)&&cs.indexOf(c)<0)cs.push(c)});
    return '<button type="button" class="hqhome" data-hq="'+w.k+'" data-hc="">At home in '+esc(me.home)+'</button>'+cs.map(function(c){return '<button type="button" data-hq="'+w.k+'" data-hc="'+esc(c)+'">'+esc(c)+'</button>'}).join('')+'<button type="button" class="hqo" data-hqo="'+w.k+'">Somewhere else</button>'}
  /* no trips yet: just the pins and one button, Add your first trip */
  function emptyTrips(pop){
    return '<div class="emt'+(pop?' pop':'')+'"><button type="button" class="popx" data-popx="ov-emtx" aria-label="Close">\u00d7</button>'+pinsSvg(true)+(function(){
      /* give a little to get: where friends are going this month, without saying who (21 Dec 2026) */
      var by={},end=addDays(T,30);people.forEach(function(p,i){if(!i||p.hidden)return;p.stays.forEach(function(st){if(st.priv||st.b<T||st.a>end||!st.city)return;var k=String(st.city).trim();(by[k]=by[k]||{})[i]=1})});
      var top=Object.keys(by).map(function(k){return [k,Object.keys(by[k]).length]}).sort(function(x,y){return y[1]-x[1]})[0];
      return top&&top[1]>0?'<div class="hd">'+top[1]+' '+(top[1]===1?'friend':'friends')+' will be in '+esc(top[0])+' this month</div><p>Add your trips to see who, and where you\u2019ll meet.</p>'
        :'<div class="hd">Where are you off to next?</div><p>Add a trip. We\u2019ll show you which friends will be there too.</p>'})()
    +'<button type="button" class="add hd" data-emt="trip">Add your first trip</button></div>'}
  /* the Christmas answers on the empty calendar and on You */
  document.addEventListener('click',function(e){var t=e.target.closest('.emtq [data-hq],.emtq [data-hqo]');if(!t)return;tap();var w=holWins()[0];if(!w)return;
    if(t.hasAttribute('data-hqo')){addMan=true;openRange(w.a,w.b);return}
    var c=t.getAttribute('data-hc');lsSet('ov-hq-'+w.k,'1');if(!c){toast('Got it: '+w.t+' at home in '+people[0].home);renderAll();return}quickTrip(c,w.a,w.b,w.t+' in '+c+' added')});
  /* every question window closes with its X; after that it stays as a normal card on the page */
  document.addEventListener('click',function(e){var b=e.target.closest('[data-popx]');if(!b)return;tap();lsSet(b.getAttribute('data-popx'),'1');renderAll()});
  document.addEventListener('click',function(e){var b=e.target.closest('[data-emt]');if(!b)return;tap();if(b.getAttribute('data-emt')==='trip')openAdd(null);else{sheet='invite';selD=null;renderSheet()}});
  function renderList(){QP.home='';QP.emt='';renderList0();var e=$('emtcal');if(!e){qPop('x','');return}
    var on=!!people[0].home&&!people[0].stays.length&&selP===null&&!selC;var asPop=false;/* no popup on top of the empty state: it said the same thing twice (Dec 2026) */e.hidden=!on||asPop;e.innerHTML=on&&!asPop?emptyTrips():'';qPop('emt',asPop&&tab==='cal'?emptyTrips(true):'')}
  /* question windows live at page level, above everything, one at a time */
  var QP={};function qPop(k,h){QP[k]=h;var el=$('qpop');if(!el){el=document.createElement('div');el.id='qpop';document.body.appendChild(el)}var o=$('sheet').hidden?(QP.home||QP.emt||QP.photo||QP.pp||QP.arr||''):'';if(el.innerHTML!==o)el.innerHTML=o}
  /* "I'm here": on a trip, if friends are in the same place today, one tap tells them. No GPS, and asked once per trip */
  var HERE={};
  function herePop(){var s=people[0]&&ready?stayAt(0,T):null,k=s&&s.id&&!s.priv?'ov-here-'+fold(s.city)+'-'+stretch(0,T).a:'';
    if(!k||tab!=='cal'||lsGet(k)){qPop('arr','');return}
    if(HERE.k!==k){HERE={k:k,ids:null};api.sayHere(false,T).then(function(l){if(HERE.k!==k)return;HERE.ids=l||[];herePop()},function(){});return}
    var w=(HERE.ids||[]).map(pidx).filter(function(i){return i>0});if(!w.length){qPop('arr','');return}
    var n=w.map(function(i){return esc(String(people[i].n).split(' ')[0])}),who=w.length===1?n[0]+' is':w.length===2?n.join(' and ')+' are':n.slice(0,2).join(', ')+' and '+(w.length-2)+' more are';
    qPop('arr','<div class="homeq pop arr"><button type="button" class="popx" data-popx="'+k+'" aria-label="Close">\u00d7</button><span class="mxstk">'+w.slice(0,3).map(function(i){return face(i,38,false)}).join('')+'</span><div class="hd">Are you in '+esc(s.city)+'?</div><p class="hint">'+who+' there too.</p><button type="button" class="ghost" data-here="1">I\u2019m here</button></div>')}
  document.addEventListener('click',function(e){if(!e.target.closest('[data-here]'))return;tap();var k=HERE.k,s=stayAt(0,T),n=(HERE.ids||[]).length;if(!k)return;lsSet(k,'1');qPop('arr','');
    api.sayHere(true,T).then(function(l){if(l===null)throw 0;toast(n===1?'Your friend knows':'Your friends know');if(s&&s.maybe){s.maybe=false;keep(api.updateTrip(s.id,s));renderAll()}}).catch(function(){lsSet(k,'');toast('Could not send. Try again.');herePop()})});
  function renderList0(){setTimeout(herePop,0);
    var st=UP.filter(match), title, h='', homes='', cnt=0;
    if(!people[0].home&&!people[0].stays.length){
      LT=LB='';
      var hq='<div class="homeq"><button type="button" class="popx" data-popx="ov-homex" aria-label="Close">\u00d7</button><div class="hd">Start with where you live</div><p class="hint">You show up in your home city every day. Add a trip whenever you travel.</p><button type="button" class="ghost" data-home="1" style="margin:0 0 6px">Set my home city</button></div>';if(lsGet('ov-homex')){$('list').innerHTML=hq;qPop('home','')}else{$('list').innerHTML='';qPop('home',tab==='cal'?hq.replace('class="homeq"','class="homeq pop"'):'')}
      return;
    }
    if(selP!==null&&selC)title=(selP===0?'You':esc(people[selP].n))+' in '+esc(selC);
    else if(selP!==null)title='Where '+(selP===0?'you':esc(people[selP].n))+' will be';
    else if(selC)title='Who will be in '+esc(selC);
    else{
      title='Coming up in '+MN[vm];
      var m0=iso(vy,vm,1), m1=iso(vy,vm,new Date(vy,vm+1,0).getDate());
      st=st.filter(function(s){return s.a<=m1&&s.b>=m0});
    }
    people.forEach(function(p,i){
      if(!p.home||(selP!==null&&selP!==i))return;
      if(selC?p.home===selC:selP!==null)cnt++,homes+=row(i,selP!==null?esc(p.home):esc(p.n),selP!==null?'Home':'Lives here','data-p="'+i+'" data-h="1"',false);
    });
    h=homes;
    if(!st.length&&!homes)h+='<p class="empty">'+(selC||selP!==null?'No plans shared here yet.':title==='This week'?'Nobody is travelling this week.':'No trips this month yet.')+'</p>';
    st.forEach(function(s){
      var a,b;
      var so=people[s.p].stays[s.i];
      if(selP!==null){a=ec(s.p,s.city,so);b=range(s.a,s.b)}
      else if(selC){a=esc(people[s.p].n);b=range(s.a,s.b)}
      else{a=(s.p?esc(people[s.p].n.split(' ')[0]):'You')+' \u00b7 '+esc(s.city);b=range(s.a,s.b)}
      h+=row(s.p,a,b,'data-p="'+s.p+'" data-i="'+s.i+'"',shared(s));
    });
    LT=title;LB=h;cnt+=st.length;
    $('list').innerHTML='<button type="button" class="row" data-open="1"><span class="hd" style="flex:1;margin:0;font-size:16.5px;line-height:1.2">'+title+'</span><span class="cnt">'+cnt+' ›</span></button>'
      +'<div class="lprev">'+h+'</div>';
    
  }
  function pickRow(r){
    var p=+r.getAttribute('data-p');
    if(p===0){
      if(r.getAttribute('data-h')){sheet='home'}else{trip=+r.getAttribute('data-i');sheet='trip'}
      selD=null;renderSheet();return;
    }
    sheet=null;
    if(selP!==p){selP=p;selD=null;jump()}
    renderAll();top0();
  }
  $('sheet').addEventListener('click',function(e){
    if(sheet!=='list')return;
    var r=e.target.closest('.row[data-p]');if(r)pickRow(r);
  });
  $('list').addEventListener('click',function(e){
    if(e.target.closest('[data-home]')){sheet=homeSheet();selD=null;renderSheet();return}
    var pr=e.target.closest('.lprev .row[data-p]');if(pr){pickRow(pr);return}
    if(e.target.closest('[data-open]')){sheet='list';selD=null;renderSheet()}
  });

  /* back-to-back trips to the same place are one stay: its first and last day around d */
  function stretch(p,d){var c=stayAt(p,d);if(!c)return null;var a=c.a,b=c.b,l=people[p].stays.filter(function(x){return fold(x.city)===fold(c.city)}),go=true;
    while(go){go=false;l.forEach(function(x){if(x.a<=addDays(b,1)&&x.b>b){b=x.b;go=true}if(x.b>=addDays(a,-1)&&x.a<a){a=x.a;go=true}})}return {a:a,b:b}}
  function status(p,short){
    var now=tripAt(p,T), st=UP.filter(function(s){return s.p===p&&s.a>T});
    if(now){var cur=stretch(p,T);return 'In '+now+(cur?' until '+day(cur.b):'')}
    if(people[p].home)return 'At home in '+people[p].home+(st.length&&!short?', next '+st[0].city+' from '+day(st[0].a):'');
    return st.length?'Next in '+st[0].city+', from '+day(st[0].a):'No plans shared';
  }
  /* your own order of friends: the ones you pick come first, in your order; the rest follow by next overlap */
  var fOrder=[], shownOrder=[];
  try{fOrder=JSON.parse(lsGet('ov-forder')||'[]')||[]}catch(e){fOrder=[]}
  function saveOrder(l){fOrder=l;lsSet('ov-forder',JSON.stringify(l));if(api.setFriendOrder)api.setFriendOrder(people[0].id,l).then(function(){},function(){})}
  function loadOrder(){if(!api.getFriendOrder)return;api.getFriendOrder(people[0].id).then(function(l){if(l&&l.length&&JSON.stringify(l)!==JSON.stringify(fOrder)){fOrder=l;lsSet('ov-forder',JSON.stringify(l));renderFriends()}},function(){})}
  $('friends').addEventListener('click',function(e){if(e.target.closest('[data-pymkt]')){tap();lsSet('ov-pymk',lsGet('ov-pymk')==='1'?'':'1');renderFriends()}});
  /* People you may know also under the Overlaps view, so new users see them without switching to Friends */
  /* People you may know sits right under the two counters: always on Friends, on Overlaps only when there is someone to suggest */
  function renderPy(){var el=$('frpy');if(!el)return;var any=pymkLive().some(function(x){return x.status!=='sent'}),q=$('q')&&$('q').value.trim();
    var on=false;el.hidden=!on;if(!on){el.innerHTML='';return}
    el.innerHTML=pymkHtml();if(!pymkLive().length&&lsGet('ov-pymk')==='1'){var d=el.querySelector('.pymk');if(d)d.outerHTML='<p class="pyem">'+(pymk===null?'Looking\u2026':'Friends of your friends show up here once they join Overlap.')+'</p>'}}
  $('frpy').addEventListener('click',function(e){if(e.target.closest('[data-pymkt]')){tap();lsSet('ov-pymk',lsGet('ov-pymk')==='1'?'':'1');renderPy();return}
    var fa=e.target.closest('[data-fadd]');if(fa&&!fa.disabled&&!fa.classList.contains('done')){tap();var fid=fa.getAttribute('data-fadd');fa.disabled=true;
      api.requestUser(fid).then(function(st){(pymk||[]).forEach(function(x){if(x.id===fid)x.status=st==='friend'?'friend':'sent'});fa.textContent=st==='friend'?'Friends!':'Requested';fa.classList.add('done');fa.disabled=false;log('pymk_add');if(st==='friend')reload()},function(){fa.disabled=false;toast('Could not send. Try again.')})}});
  /* ---------- the map ----------
     Under your overlaps: the cities where you will be together with friends. Friends, Map: where everyone is on the day you choose, from the trips and home cities they share.
     The outline is in the app itself (world.js) and only places this phone already knows are used: opening the map asks no one for anything. */
  var WM=null,mapSig={};
  /* countries the map outline has no midpoint for (Germany, Vietnam, Serbia...): their centre by latitude and longitude */
  var CMID={DE:[51.1,10.4],RS:[44,20.9],VN:[14.1,108.3],YE:[15.6,48.5],ZW:[-19,29.2],HK:[22.3,114.2],MO:[22.2,113.5],PS:[31.9,35.2],VA:[41.9,12.45],TT:[10.7,-61.2],VU:[-15.4,166.9],KN:[17.3,-62.7],LC:[13.9,-61],VC:[13.2,-61.2],MH:[7.1,171.2],TV:[-7.1,177.6],GI:[36.1,-5.35],GF:[4,-53],RE:[-21.1,55.5],MQ:[14.6,-61],GP:[16.2,-61.6],CW:[12.2,-69],ST:[0.2,6.6],AX:[60.2,20],TC:[21.7,-71.8],VG:[18.4,-64.6],VI:[18.3,-64.9],MP:[15.1,145.7],CK:[-21.2,-159.8],YT:[-12.8,45.2],BQ:[12.2,-68.3]};
  function llXY(la,lo){var a=Math.max(-58,Math.min(78,la));return [(+lo+180)/.36,500-1000/(2*Math.PI)*Math.log(Math.tan(Math.PI/4+a*Math.PI/360))]}
  function mapXY(c){var cc=ctryOf(c),g=GEO[c];if(cc)return WM&&WM.MID[cc]||(CMID[cc]?llXY(CMID[cc][0],CMID[cc][1]):null);if(!g||g[0]==null)return null;
    var a=Math.max(-58,Math.min(78,g[0]));return [(+g[1]+180)/.36,500-1000/(2*Math.PI)*Math.log(Math.tan(Math.PI/4+a*Math.PI/360))]}
  function mapPts(fr){var by={},o=[];
    var put=function(c,p,r){var k=fold(c);if(!by[k]){by[k]={k:k,city:c,ps:[],rs:[]};o.push(by[k])}if(by[k].ps.indexOf(p)<0)by[k].ps.push(p);if(r)by[k].rs.push(r)};
    /* the same overlaps as the list above it: never the days you both just live in the same city */
    if(fr==='go')mtList().forEach(function(r){r.ps.forEach(function(p){put(r.city,p)})});
    /* With you: only friends who are where you are that day, pinned on your city (checked before the plain day view, which caught it by mistake) */
    else if(fr==='ovday')overlaps(true).forEach(function(r){if(!r.both&&r.b>=T&&(mapOvAll||r.a<=mapD&&r.b>=mapD))put(r.city,r.p,r)});
    else if(fr)people.forEach(function(p,i){var w=i&&where(i,fr==='day'||fr===true?mapD:T);if(w)put(w,i)});
    else overlaps(true).forEach(function(r){if(!r.both&&r.b>=T)put(r.city,r.p,r)});
    o.forEach(function(x){x.xy=mapXY(x.city)});return o}
  /* built again only when what it shows has changed, and it stays where you moved it */
  function mapShow(){if(people[0]){mapOne($('ovmap'),!$('frov').hidden,false);mapOne($('frmapc'),!$('friends').hidden&&!q&&!fEdit&&fView==='map',true);mxShow();mapOne($('frgomap'),false&&!$('friends').hidden&&!q&&!fEdit&&frV()!=='map'&&frView==='fr','go')}}
  function mapOne(el,on,fr){if(!el)return;
    var l=on&&(tab==='fr'||el.id==='mapc'&&tab==='map')&&people.length>1&&!mapShow.off?mapPts(fr):[];
    el.hidden=!l.length;if(!l.length||!el.clientWidth)return;
    if(!WM){if(!mapShow.ask){mapShow.ask=1;import('./world.js').then(function(w){WM=w;mapShow()}).catch(function(){mapShow.off=1;renderFriends()})}return}
    var sig=el.clientWidth+'x'+el.clientHeight+JSON.stringify(l.map(function(x){return [x.k,x.ps.map(function(p){return [p,people[p].id,people[p].n,people[p].av]}),x.rs.map(function(z){return z.p+z.a+z.b}),x.xy]}));
    if(mapSig[el.id]===sig)return;mapSig[el.id]=sig;mapRun(el,l,fr)}
  window.addEventListener('resize',function(){mapShow()});
  function mapRun(box,all,fr){
    var was=box._map||{};
    box.innerHTML='<svg class="wmsvg" aria-hidden="true"><path class="wmland" d="'+WM.WORLD+'"/></svg><div class="wmpins"></div>'+(fr?'':'<p class="wmt">Where you overlap</p>')+'<div class="wmz"><button type="button" class="wmin" aria-label="Closer">+</button><button type="button" class="wmout" aria-label="Further away">\u2212</button></div><div class="wmcard" hidden></div>';
    var Q=function(c){return box.querySelector(c)},pins=Q('.wmpins'),svg=Q('.wmsvg');
    var W=box.clientWidth,H=box.clientHeight,pts=all.filter(function(x){return x.xy}),off=all.filter(function(x){return !x.xy});
    /* sel: the keys of the places whose card is open, usually one */
    var sel=(was.sel||[]).filter(function(k){return all.some(function(x){return x.k===k})});
    var kMin=box.id==='mapc'?Math.max(W/1000,H/735):W/1000,kMax=60,k,cx,cy,raf=0,shown=[];
    var clamp=function(){k=Math.max(kMin,Math.min(kMax,k));var hw=W/2/k,hh=H/2/k;cx=hw>=500?500:Math.max(hw,Math.min(1000-hw,cx));cy=hh*2>=735?462:Math.max(95+hh,Math.min(830-hh,cy))};
    var fit=function(l,most){var xs=l.map(function(p){return p.xy[0]}),ys=l.map(function(p){return p.xy[1]}),a=Math.min.apply(0,xs),b=Math.max.apply(0,xs),c=Math.min.apply(0,ys),d=Math.max.apply(0,ys);
      k=Math.min((W-170)/Math.max(b-a,.01),(H-110)/Math.max(d-c,.01),most);cx=(a+b)/2+26/k;cy=(c+d)/2;clamp()};
    var draw=function(){raf=0;svg.setAttribute('viewBox',[(cx-W/2/k)*10,(cy-H/2/k)*10,W/k*10,H/k*10].join(' '));
      /* places too close to tap apart share one pin; tapping it moves closer */
      var cl=[];pts.forEach(function(p){var x=(p.xy[0]-cx)*k+W/2,y=(p.xy[1]-cy)*k+H/2,g=cl.filter(function(q){return Math.abs(q.x-x)<54&&Math.abs(q.y-y)<46})[0];if(g)g.l.push(p);else cl.push({x:x,y:y,l:[p]})});
      shown=cl;pins.innerHTML=cl.map(function(g,i){var ps=[];g.l.forEach(function(p){p.ps.forEach(function(f){if(ps.indexOf(f)<0)ps.push(f)})});var one=g.l.length===1,n=ps.length;
        if(g.x<-30||g.x>W+30||g.y<-30||g.y>H+30)return '';
        return '<button type="button" class="wmp'+(g.l.some(function(p){return sel.indexOf(p.k)>=0})?' on':'')+'" data-g="'+i+'" style="left:'+g.x.toFixed(1)+'px;top:'+g.y.toFixed(1)+'px" aria-label="'+esc(one?g.l[0].city:g.l.length+' places')+', '+(n===1?'1 friend':n+' friends')+'"><span class="wmf">'+face(ps[0],34,false)+(n>1?'<i>'+n+'</i>':'')+'</span><b>'+esc(one?g.l[0].city:g.l.length+' places')+'</b></button>'}).join('')};
    var go=function(){clamp();box._map={k:k,cx:cx,cy:cy,sel:sel};if(!raf)raf=requestAnimationFrame(draw)};
    var card=function(){var gs=all.filter(function(x){return sel.indexOf(x.k)>=0}),el=Q('.wmcard');el.hidden=!gs.length;
      var ps=[],rs=[];gs.forEach(function(g){g.ps.forEach(function(p){if(ps.indexOf(p)<0)ps.push(p)});rs=rs.concat(g.rs)});
      el.innerHTML=gs.length?'<div class="wmc"><b>'+gs.map(function(g){return esc(g.city)}).join(', ')+'</b><button type="button" aria-label="Close">\u00d7</button></div><div class="wml">'+ps.map(function(p){var l=rs.filter(function(r){return r.p===p});return '<button type="button" data-mp="'+p+'">'+face(p,32,false)+'<span>'+esc(people[p].n.split(' ')[0])+(l.length?'<i>'+range(l[0].a<T?T:l[0].a,l[0].b)+(l.length>1?' +'+(l.length-1):'')+'</i>':'')+'</span></button>'}).join('')+'</div>'
        :''};
    var zoom=function(f,x,y){if(x==null){x=W/2;y=H/2}var wx=cx+(x-W/2)/k,wy=cy+(y-H/2)/k;k*=f;k=Math.max(kMin,Math.min(kMax,k));cx=wx-(x-W/2)/k;cy=wy-(y-H/2)/k;go()};
    if(was.k){k=was.k;cx=was.cx;cy=was.cy;clamp()}else if(pts.length)fit(pts,9);else{k=kMin;cx=500;cy=462;clamp()}
    card();draw();
    Q('.wmin').onclick=function(){tap();zoom(1.8)};Q('.wmout').onclick=function(){tap();zoom(1/1.8)};
    /* one finger moves the map, two fingers zoom; a touch that barely moved is a tap */
    var P={},moved=false,rc;var ids=function(){return Object.keys(P)};
    box.onpointerdown=function(e){if(e.target.closest('.wmz,.wmcard'))return;if(!ids().length)moved=false;rc=box.getBoundingClientRect();P[e.pointerId]={x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY};try{box.setPointerCapture(e.pointerId)}catch(x){}};
    box.onpointermove=function(e){var p=P[e.pointerId];if(!p)return;var l=ids();
      if(l.length===1){if(!moved&&Math.hypot(e.clientX-p.x0,e.clientY-p.y0)<7)return;moved=true;cx-=(e.clientX-p.x)/k;cy-=(e.clientY-p.y)/k;p.x=e.clientX;p.y=e.clientY;go();return}
      var q=P[l[0]===String(e.pointerId)?l[1]:l[0]],d0=Math.hypot(p.x-q.x,p.y-q.y)||1,mx=(p.x+q.x)/2,my=(p.y+q.y)/2;p.x=e.clientX;p.y=e.clientY;moved=true;
      var nx=(p.x+q.x)/2,ny=(p.y+q.y)/2;cx-=(nx-mx)/k;cy-=(ny-my)/k;zoom((Math.hypot(p.x-q.x,p.y-q.y)||1)/d0,nx-rc.left,ny-rc.top)};
    var pick=function(b){tap();var g=shown[+b.getAttribute('data-g')];if(!g)return;
      if(g.l.length>1&&k<kMax*.98){fit(g.l,kMax);go();return}
      /* still together when fully zoomed in: one card for all of them */
      var ks=g.l.map(function(p){return p.k});sel=ks.join()===sel.join()?[]:ks;
      /* the chosen place moves up, clear of its card */
      if(sel.length){cx=g.l[0].xy[0];cy=g.l[0].xy[1]+H*.16/k}card();go()};
    box.onpointerup=function(e){if(!P[e.pointerId])return;delete P[e.pointerId];if(moved||ids().length)return;
      var t=document.elementFromPoint(e.clientX,e.clientY),b=t&&t.closest?t.closest('.wmp'):null;if(b)pick(b);else if(sel.length){sel=[];card();go()}};
    box.onpointercancel=function(e){delete P[e.pointerId]};
    /* keyboard and VoiceOver */
    box.onclick=function(e){if(e.detail)return;var b=e.target.closest('.wmp');if(b)pick(b)};
    box.onwheel=function(e){e.preventDefault();zoom(Math.exp(-e.deltaY*.0025),e.clientX-box.getBoundingClientRect().left,e.clientY-box.getBoundingClientRect().top)};
    Q('.wmcard').onclick=function(e){var b=e.target.closest('button');if(!b)return;
      if(b.hasAttribute('data-mp')){if(fr&&fr!=='ovday'){tap();selF=+b.getAttribute('data-mp');sheet='friend';selD=null;renderSheet()}else openFriendCal(+b.getAttribute('data-mp'));return}
      tap();sel=b.hasAttribute('data-mk')?[b.getAttribute('data-mk')]:[];card();go()};
    /* moving the map down must not also pull the page to refresh */
    box.ontouchstart=function(e){e.stopPropagation()};
  }
  /* ---------- the Map tab (25 Dec 2026) ----------
     Places first: where you could see someone in the next 3 months. Tap a person (or yourself) and their
     photo travels along their stops as you slide the bar at the bottom. */
  var MX={open:0,all:0,mode:'pl',who:0,q:'',city:'',t:0,k:0},MXD=90;
  function mxFold(x){return fold(x)}
  function mxPlaces(){return MX.L||(MX.L=mxPlaces0())}
  function mxPlaces0(){var by={},o=[],end=addDays(T,MXD);
    var get=function(c){var k=mxFold(c);if(!by[k]){by[k]={k:k,city:c,live:[],go:[],ov:[],ps:[],xy:mapXY(c)};o.push(by[k])}return by[k]};
    people.forEach(function(p,i){if(!i)return;if(p.home)get(p.home).live.push(i);
      p.stays.forEach(function(s){if(s.b>=T&&s.a<=end&&mxFold(s.city)!==mxFold(p.home||''))get(s.city).go.push({p:i,a:s.a<T?T:s.a,b:s.b})})});
    overlaps(true).forEach(function(r){if(!r.both&&r.b>=T&&r.a<=end)get(r.city).ov.push(r)});
    o.forEach(function(g){g.ov.concat(g.go).forEach(function(r){if(g.ps.indexOf(r.p)<0)g.ps.push(r.p)});g.live.forEach(function(i){if(g.ps.indexOf(i)<0)g.ps.push(i)});
      g.first=g.ov.length?g.ov[0].a:'9'});
    return o.filter(function(g){return g.ps.length}).sort(function(x,y){return x.first<y.first?-1:x.first>y.first?1:y.ps.length-x.ps.length})}
  /* the stops of one person: each place in turn, and for a friend the days with you on their own */
  function mxStops(w){var o=[],end=addDays(T,MXD),ov=overlaps(true).filter(function(r){return !r.both});
    for(var d=T;d<=end;d=next(d)){var c=where(w,d);if(!c)continue;var tr=!!tripAt(w,d);
      var h=w?ov.some(function(r){return r.p===w&&r.a<=d&&r.b>=d}):0,l=o[o.length-1],key=mxFold(c);
      if(l&&l.key===key)l.b=d;else o.push(l={key:key,city:c,a:d,b:d,home:!tr,hit:false,xy:mapXY(c)});if(h){l.hit=true;l.ha=l.ha||d;l.hb=d}}
    o=o.filter(function(s){return s.xy});
    if(!w)o.forEach(function(s){s.w=[];ov.forEach(function(r){if(r.a<=s.b&&r.b>=s.a&&s.w.indexOf(r.p)<0)s.w.push(r.p)});s.hit=s.w.length>0});
    return o}
  function mxNm(i){return i?String(people[i].n).split(' ')[0]:'You'}
  /* Firenze finds Florence too */
  function mxHit(k,q){return k.indexOf(q)===0||k.split(' ').some(function(w){return w.indexOf(q)===0})||q.length>2&&Object.keys(SAY_ALIAS).some(function(a){return fold(a).indexOf(q)===0&&fold(SAY_ALIAS[a])===k})}
  function mxHead(){var h=$('mxh');
    if(MX.mode==='go'){h.innerHTML='<button'+' type="button" class="mxb" data-mx="back" aria-label="Back to all places"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button><span class="mxwho">'+face(MX.who,34,false)+'<b>'+(MX.who?esc(mxNm(MX.who)):'Your next 3 months')+'</b></span>'+(MX.who?'<button type="button" class="mxl" data-mx="cal">Calendar</button>':'');return}
    if(h.querySelector('input'))return;
    h.innerHTML='<label class="mxs"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input type="text" id="mxq" placeholder="City" autocomplete="off" aria-label="Search a city"></label>';
    $('mxq').value=MX.q;$('mxq').oninput=function(){MX.q=this.value;MX.city='';mxSheet();mxDraw()}}
  function mxStk(ps,n,z){return '<span class="mxstk">'+ps.slice(0,n).map(function(p){return face(p,z,false)}).join('')+'</span>'}
  function mxSub(g){var n=g.live.length,t=[];if(n)t.push(n===1?mxNm(g.live[0])+' lives here':n+' live here');
    if(g.go.length)t.push(g.go.length===1?mxNm(g.go[0].p)+', '+range(g.go[0].a,g.go[0].b):g.go.length+' passing through');return t.join(' \u00b7 ')}
  function mxSheet(){var el=$('mapc').querySelector('.mxsheet');if(!el)return;
    if(MX.mode==='go'){mxBar(el);return}
    var ol=el.querySelector('.mxlist'),top=ol&&MX.lk===MX.city+'|'+MX.q?ol.scrollTop:0;MX.lk=MX.city+'|'+MX.q;setTimeout(function(){var n=el.querySelector('.mxlist');if(n&&top)n.scrollTop=top},0);
    var L=mxPlaces(),qq=mxFold(MX.q||'');el.className='mxsheet mxpl'+(MX.city?' mxone':'');
    if(MX.city){var g=L.filter(function(x){return x.k===MX.city})[0];if(g){
      var row=function(p,t,y){return '<button type="button" class="mxr" data-mxp="'+p+'">'+face(p,34,false)+'<span><b>'+esc(mxNm(p))+'</b>'+(t?'<i'+(y?' class="y"':'')+'>'+(y?TOGS:'')+t+'</i>':'')+'</span><em>\u203a</em></button>'},seen=[];
      var a=g.ov.filter(function(r){if(seen.indexOf(r.p)>=0)return false;seen.push(r.p);return true}),b=g.go.filter(function(r){if(seen.indexOf(r.p)>=0)return false;seen.push(r.p);return true}),c=g.live.filter(function(p){return seen.indexOf(p)<0});
      el.innerHTML='<u></u><div class="mxt"><b>'+esc(g.city)+'</b><button type="button" class="mxadd" data-mx="add">Add trip</button><button type="button" class="mxx" data-mx="close" aria-label="Close">\u00d7</button></div><div class="mxlist">'
       +(a.length?(function(){var t=range(a[0].a,a[0].b);return '<p class="mxov">'+TOGS+'You overlap, '+t+'</p>'+a.map(function(r){var x=range(r.a,r.b);return row(r.p,x===t?'':x)}).join('')})():'')+(b.length?'<p>Passing through</p>'+b.map(function(r){return row(r.p,range(r.a,r.b))}).join(''):'')+(c.length?'<p>Live here</p>'+c.map(function(p){return row(p,'')}).join(''):'')+'</div>';return}}
    if(qq)L=L.filter(function(g){return mxHit(g.k,qq)});
    var hv=L.filter(function(g){return g.ov.length}),few=!qq&&!MX.all&&hv.length>0,rest=L.length-hv.length;if(few)L=hv;
    if(!qq&&!MX.open){el.className='mxsheet mxmin';el.innerHTML='<button type="button" class="mxup" data-mx="open"><u></u><b>Next 3 months</b><i>'+(hv.length?hv.length+(hv.length===1?' place':' places')+' where you overlap':'')+'</i></button>';return}
    el.innerHTML=(!qq?'<button type="button" class="mxup" data-mx="shut" aria-label="Close the list"><u></u></button>':'<u></u>')+'<div class="mxt"><b>'+(qq?'':'Next 3 months')+(qq&&L.length?'Friends there':'')+(qq&&!L.length?'No friends there yet':'')+'</b>'+(!qq&&hv.length?'<button type="button" class="mxplay" data-mx="me"><svg width="11" height="12" viewBox="0 0 11 12" aria-hidden="true"><path d="M1 1l9 5-9 5z" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>Play</button>':'')+'</div><div class="mxlist">'+(!L.length&&!qq?'<p class="mxno">Add friends to see where they are.</p>':L.length?L.map(function(g){
      return '<button type="button" class="mxr" data-mxc="'+esc(g.k)+'">'+mxStk(g.ps,2,30)+'<span><b>'+esc(g.city)+'</b>'+(g.ov.length?'':'<i>'+esc(mxSub(g))+'</i>')+'</span>'+(g.ov.length?'<em class="d">'+range(g.ov[0].a,g.ov[0].b)+'</em>':'<em>\u203a</em>')+'</button>'}).join('')+(few&&rest?'<button type="button" class="mxall" data-mx="all">All places</button>':''):'<button type="button" class="mxadd wide" data-mx="add">Add a trip to '+esc(MX.q)+'</button>')+'</div>'}
  /* the bar: one step per stop, yellow where you meet */
  function mxBar(el){var S=MX.S,n=S.length,i=Math.max(0,Math.min(n-1,Math.round(MX.t))),s=S[i],w=MX.who;el.className='mxsheet go';
    if(n<2){el.innerHTML='<div class="mxnow"><span><b>'+esc(s?s.city:people[w].home||'')+'</b><i>No trips yet</i></span></div>';return}
    var sub=w?(s.hit?TOGS+'You too'+(s.ha===s.a&&s.hb===s.b?'':', '+range(s.ha,s.hb)):s.home?'At home':'On a trip'):(s.w.length?TOGS+'With '+s.w.slice(0,2).map(mxNm).join(', ')+(s.w.length>2?' +'+(s.w.length-2):''):s.home?'At home':'No friends there yet');
    if(!el.querySelector('.mxrail')||MX.barW!==w){MX.barW=w;
      el.innerHTML='<div class="mxnow"></div><div class="mxrail" role="slider" tabindex="0" aria-label="Move through the trip" aria-valuemin="0" aria-valuemax="'+(n-1)+'">'+S.map(function(x){return '<span'+(x.hit?' class="y"':'')+'></span>'}).join('')+'<div class="mxth"></div></div><div class="mxd">'+S.map(function(x,j){var p=parts(x.a);return '<span>'+(j?p.d+'<br>'+M3[p.m]:'Now')+'</span>'}).join('')+'</div>';
      var R=el.querySelector('.mxrail'),mv=function(e){var r=R.getBoundingClientRect(),u=(e.clientX-r.left)/r.width*n-.5;MX.t=Math.max(0,Math.min(n-1,u));var ix=Math.round(MX.t);if(ix!==MX.ix){MX.ix=ix;tap()}mxBar(el);mxDraw()};
      R.onpointerdown=function(e){MX.drag=1;clearInterval(MX.pl);cancelAnimationFrame(MX.raf);try{R.setPointerCapture(e.pointerId)}catch(x){}mv(e)};R.onpointermove=function(e){if(MX.drag)mv(e)};
      R.onpointerup=R.onpointercancel=function(){MX.drag=0;mxTo(Math.round(MX.t))};
      R.onkeydown=function(e){var g=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(g){e.preventDefault();mxTo(Math.max(0,Math.min(n-1,Math.round(MX.t)+g)))}}}
    el.querySelector('.mxrail').setAttribute('aria-valuenow',i);
    el.querySelector('.mxrail').setAttribute('aria-valuetext',s.city+', '+range(s.a,s.b));
    if(MX.ask!=null&&MX.ask!==i)MX.ask=null;
    el.querySelector('.mxnow').innerHTML=MX.ask===i&&!w?'<div class="mxask">'+s.w.map(function(p){return '<button type="button" data-mxm="'+p+'">'+face(p,30,false)+esc(mxNm(p))+'</button>'}).join('')+'</div><button type="button" class="mxx" data-mx="noask" aria-label="Close">\u00d7</button>':'<span><b>'+esc(s.city)+', '+range(s.a,s.b)+'</b><i'+(s.hit?' class="y"':'')+'>'+sub+'</i></span>'+(s.hit?'<button type="button" class="mxadd" data-mx="msg">Message</button>':'');
    el.querySelector('.mxth').style.left=((MX.t+.5)/n*100)+'%'}
  function mxTo(v,ms){var a=MX.t,t0=performance.now();cancelAnimationFrame(MX.raf);(function f(now){var u=Math.min(1,Math.max(0,(now-t0)/(ms||320))),e=1-Math.pow(1-u,3);MX.t=a+(v-a)*e;var el=$('mapc').querySelector('.mxsheet');if(el&&MX.mode==='go')mxBar(el);mxDraw();if(u<1)MX.raf=requestAnimationFrame(f)})(t0)}
  function mxFit(l,most,bot){var b=$('mapc'),W=b.clientWidth;bot=Math.min(bot,b.clientHeight*.55);var H=b.clientHeight-bot,xs=l.map(function(p){return p[0]}),ys=l.map(function(p){return p[1]}),a=Math.min.apply(0,xs),c=Math.max.apply(0,xs),d=Math.min.apply(0,ys),e=Math.max.apply(0,ys);
    var k=Math.max(b.clientHeight/735,Math.min((W-(W<340?130:180))/Math.max(c-a,.01),Math.max(60,H-130)/Math.max(e-d,.01),most));return {k:k,cx:(a+c)/2,cy:(d+e)/2+bot/2/k}}
  function mxGo(w){MX.mode='go';MX.who=w;MX.ask=null;MX.id=people[w].id;MX.S=mxStops(w);MX.sig=w+JSON.stringify(MX.S);MX.t=0;MX.ix=0;MX.barW=null;mxHead();mxSheet();
    var S=MX.S;MX.cam=S.map(function(s,i){return mxFit([S[Math.max(0,i-1)].xy,s.xy,S[Math.min(S.length-1,i+1)].xy],15,170)});mxDraw()}
  /* your photo goes from stop to stop by itself, until you touch the bar */
  function mxPlay(){clearInterval(MX.pl);MX.pl=setInterval(function(){if(tab!=='map'||MX.mode!=='go'||MX.drag||MX.ask!=null||sheet||MX.t>=MX.S.length-1){clearInterval(MX.pl);return}mxTo(Math.round(MX.t)+1,800)},1700)}
  document.addEventListener('click',function(e){
    /* my own calendar, straight from You */
    if(e.target.closest('#mecal')){tap();onlyMe=true;selC=null;selP=null;selD=null;tab='cal';jump();renderAll();top0()}});
  function mxBack(){clearInterval(MX.pl);cancelAnimationFrame(MX.raf);MX.mode='pl';$('mxh').innerHTML='';mxHead();mxSheet();mxDraw()}
  function mxPos(){var S=MX.S,i=Math.min(S.length-1,Math.floor(MX.t)),j=Math.min(S.length-1,i+1),u=MX.t-i;u=u*u*(3-2*u);var A=S[i].xy,B=S[j].xy,m=mxMid(A,B);
    return {x:(1-u)*(1-u)*A[0]+2*u*(1-u)*m[0]+u*u*B[0],y:(1-u)*(1-u)*A[1]+2*u*(1-u)*m[1]+u*u*B[1],i:i,j:j,u:u}}
  function mxMid(A,B){var dx=B[0]-A[0],dy=B[1]-A[1];return [(A[0]+B[0])/2+dy*.18,(A[1]+B[1])/2-Math.abs(dx)*.18]}
  function mxShow(){var b=$('mapc');if(tab!=='map'||!people[0])return;b.hidden=false;$('mpem').hidden=true;MX.L=null;mxHead();
    if(!WM){import('./world.js').then(function(w){WM=w;mxShow()}).catch(function(){b.hidden=true;$('mpem').hidden=false;$('mpem').textContent='The map did not load. Close Overlap and open it again.'});return}
    if(!b.querySelector('.mxsheet')){
      b.innerHTML='<svg class="wmsvg" aria-hidden="true"><path class="wmland" d="'+WM.WORLD+'"/><g class="mxln"></g></svg><div class="wmpins"></div><div class="mxsheet"></div>';mxBind(b)}
    if((!MX.k||!MX.held&&MX.mode==='pl'&&!MX.city)&&b.clientWidth){/* opens where most of your friends are, not on the whole world */
      var L=mxPlaces().filter(function(g){return g.xy}),hv=L.filter(function(g){return g.ov.length}),best=[];L=hv.length?hv:L;var bx0=[],bn=0;L.forEach(function(c){var near=L.filter(function(g){return Math.hypot(g.xy[0]-c.xy[0],g.xy[1]-c.xy[1])<34}),n=near.reduce(function(s,g){return s+g.ps.length},0);if(n>bn){bn=n;best=near}});
      var v=best.length?mxFit(best.map(function(g){return g.xy}),12,MX.open?250:70):mapXY(people[0].home||'')?mxFit([mapXY(people[0].home)],5,250):{k:1,cx:500,cy:462};MX.k=v.k;MX.cx=v.cx;MX.cy=v.cy}
    if(MX.mode==='go'&&!MX.drag){/* plans may have changed since: same person, stops worked out again */
      var w=MX.who?people.map(function(p){return p.id}).indexOf(MX.id):0,sg;if(w<0){mxBack();return}
      sg=w+JSON.stringify(mxStops(w));if(sg!==MX.sig){var t=MX.t;mxGo(w);MX.t=Math.max(0,Math.min(MX.S.length-1,Math.round(t)))}}
    mxSheet();mxDraw()}
  function mxDraw(){var b=$('mapc'),W=b.clientWidth,H=b.clientHeight,k=MX.k,cx=MX.cx,cy=MX.cy,pins=b.querySelector('.wmpins'),ln=b.querySelector('.mxln');if(!pins||!W)return;
    var X=function(p){return [(p[0]-cx)*k+W/2,(p[1]-cy)*k+H/2]},out='';
    if(MX.mode==='go'){var S=MX.S;if(!S.length)return;var o=mxPos(),A=MX.cam[o.i],B=MX.cam[o.j];k=Math.exp(Math.log(A.k)*(1-o.u)+Math.log(B.k)*o.u);cx=A.cx*(1-o.u)+B.cx*o.u;cy=A.cy*(1-o.u)+B.cy*o.u;
      var paths='',seen={},cur=S[Math.round(MX.t)],box=[],me=X([o.x,o.y]);
      for(var i=0;i<S.length-1;i++){if(S[i].city===S[i+1].city)continue;var p=S[i].xy,z=S[i+1].xy,m=mxMid(p,z);paths+='<path d="M'+p[0]*10+' '+p[1]*10+'Q'+m[0]*10+' '+m[1]*10+' '+z[0]*10+' '+z[1]*10+'"'+(i<MX.t-.02&&i>=MX.t-1.5?' class="dn"':i>=MX.t-.02&&i<MX.t+1?' class="nx"':'')+'/>'}
      ln.innerHTML=paths;
      S.slice().sort(function(a,c){return (c===cur)-(a===cur)||(c.hit-a.hit)}).forEach(function(s){var f=mxFold(s.city);if(seen[f])return;seen[f]=1;var q=X(s.xy),w=s.city.length*7.5+16,hit=S.some(function(x){return mxFold(x.city)===f&&x.hit});
        if(q[0]<-20||q[0]>W+20||q[1]<-10||q[1]>H)return;
        var r=[q[0]-w/2,q[1]+8,q[0]+w/2,q[1]+30],on=mxFold(cur.city)===f;if(on){r[1]+=20;r[3]+=20}
        var lab=!box.some(function(c){return r[0]<c[2]&&r[2]>c[0]&&r[1]<c[3]&&r[3]>c[1]})&&(on||Math.hypot(q[0]-me[0],q[1]-me[1])>34);if(lab)box.push(r);
        out+='<span class="mxst'+(hit?' y':'')+(on?' on':'')+'" style="left:'+q[0].toFixed(1)+'px;top:'+q[1].toFixed(1)+'px"><i></i>'+(lab?'<b>'+esc(s.city)+'</b>':'')+'</span>'});
      var mt=Math.abs(MX.t-Math.round(MX.t))<.25&&cur.hit,comp=mt?(MX.who?[0]:cur.w.slice(0,3)):[];
      out+='<span class="mxgo'+(mt?' y':'')+'" style="left:'+me[0].toFixed(1)+'px;top:'+me[1].toFixed(1)+'px">'+comp.map(function(p){return face(p,38,false)}).join('')+face(MX.who,46,false)+'</span>'}
    else{ln.innerHTML='';var L=mxPlaces().filter(function(g){return g.xy}),qq=mxFold(MX.q||''),bx=[];if(qq)L=L.filter(function(g){return mxHit(g.k,qq)});
      if(!qq&&!MX.all&&L.some(function(g){return g.ov.length}))L=L.filter(function(g){return g.ov.length||g.k===MX.city});
      /* one face and the name; a place with no room is left to the list and appears when you move closer */
      L.sort(function(a,c){return (c.k===MX.city)-(a.k===MX.city)||(c.ov.length>0)-(a.ov.length>0)||c.ps.length-a.ps.length}).forEach(function(g){var q=X(g.xy);if(q[0]<-10||q[0]>W+10||q[1]<-10||q[1]>H)return;
        var w=Math.max(48,g.city.length*7.6+12),r=[q[0]-w/2-2,q[1]-25,q[0]+w/2+2,q[1]+43];if(bx.some(function(c){return r[0]<c[2]&&r[2]>c[0]&&r[1]<c[3]&&r[3]>c[1]}))return;bx.push(r);
        out+='<button type="button" class="mxf'+(g.ov.length?' y':'')+(g.k===MX.city?' on':'')+'" data-mxc="'+esc(g.k)+'" aria-label="'+esc(g.city)+'" style="left:'+q[0].toFixed(1)+'px;top:'+q[1].toFixed(1)+'px">'+face(g.ps[0],42,false)+'<b>'+esc(g.city)+'</b></button>'})}
    pins.innerHTML=out;b.querySelector('.wmsvg').setAttribute('viewBox',[(cx-W/2/k)*10,(cy-H/2/k)*10,W/k*10,H/k*10].join(' '))}
  function mxOpen(k){MX.city=k;mxSheet();var g=mxPlaces().filter(function(x){return x.k===k})[0];if(g&&g.xy){var v=mxFit([g.xy],Math.max(MX.k,9),330);MX.k=v.k;MX.cx=v.cx;MX.cy=v.cy}mxDraw()}
  function mxAct(a){tap();if(a==='back')mxBack();else if(a==='me'){mxGo(0);mxPlay()}else if(a==='all'){MX.all=1;mxSheet();mxDraw()}else if(a==='open'||a==='shut'){MX.open=a==='open';if(!MX.open)MX.all=0;mxShow()}else if(a==='close'){MX.city='';mxSheet();mxDraw()}else if(a==='add'){var g=mxPlaces().filter(function(x){return x.k===MX.city})[0],c=g?g.city:MX.q;openAdd(null);if(c&&$('fc')){$('fc').value=c;if($('fbody'))$('fbody').hidden=false;try{$('fc').dispatchEvent(new Event('input'))}catch(x){}}}else if(a==='cal')openFriendCal(MX.who);
    else if(a==='msg'){var s=MX.S[Math.round(MX.t)];if(!MX.who&&s.w.length>1){MX.ask=Math.round(MX.t);mxSheet();return}mxMsg(MX.who||s.w[0])}
    else if(a==='noask'){MX.ask=null;mxSheet()}}
  function mxMsg(w){var s=MX.S[Math.round(MX.t)],r=overlaps(true).filter(function(x){return x.p===w&&!x.both&&x.a<=s.b&&x.b>=s.a})[0];if(r)openMsg(r)}
  $('mxh').addEventListener('click',function(e){var b=e.target.closest('[data-mx]');if(b)mxAct(b.getAttribute('data-mx'))});
  function mxBind(b){var P={},moved=false,ids=function(){return Object.keys(P)};
    var clamp=function(){MX.k=Math.max(b.clientHeight/735,Math.min(60,MX.k));var w=b.clientWidth/2/MX.k,h=b.clientHeight/2/MX.k;MX.cx=Math.max(w,Math.min(1000-w,MX.cx));MX.cy=h*2>=735?462:Math.max(95+h,Math.min(830-h,MX.cy))};
    b.onpointerdown=function(e){if(e.target.closest('.mxsheet')||MX.mode==='go')return;MX.held=1;if(!ids().length)moved=false;P[e.pointerId]={x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY}};
    b.onpointermove=function(e){var p=P[e.pointerId];if(!p)return;var l=ids();if(l.length===1){if(!moved&&Math.hypot(e.clientX-p.x0,e.clientY-p.y0)<7)return;moved=true;try{b.setPointerCapture(e.pointerId)}catch(x){}MX.cx-=(e.clientX-p.x)/MX.k;MX.cy-=(e.clientY-p.y)/MX.k;p.x=e.clientX;p.y=e.clientY}
      else{var q=P[l[0]===String(e.pointerId)?l[1]:l[0]],d0=Math.hypot(p.x-q.x,p.y-q.y)||1;p.x=e.clientX;p.y=e.clientY;moved=true;MX.k*=(Math.hypot(p.x-q.x,p.y-q.y)||1)/d0}clamp();mxDraw()};
    b.onpointerup=b.onpointercancel=function(e){delete P[e.pointerId]};
    b.onwheel=function(e){if(e.target.closest('.mxsheet')||MX.mode==='go')return;e.preventDefault();MX.k*=Math.exp(-e.deltaY*.0025);clamp();mxDraw()};
    /* pull the list up or down with a finger */
    var sy=null,sw=false,sh=b.querySelector('.mxsheet');
    sh.addEventListener('pointerdown',function(e){sw=false;sy=MX.mode==='pl'&&(e.target.closest('.mxup,.mxt,u')||!MX.open&&!MX.city)?e.clientY:null});
    window.addEventListener('pointermove',function(e){if(sy===null)return;var d=e.clientY-sy;if(Math.abs(d)<24)return;sy=null;sw=true;setTimeout(function(){sw=false},400);
      if(d<0&&!MX.open&&!MX.city&&!MX.q)mxAct('open');else if(d>0){if(MX.city)mxAct('close');else if(MX.open)mxAct('shut')}});
    window.addEventListener('pointerup',function(){sy=null});window.addEventListener('pointercancel',function(){sy=null});
    b.ontouchstart=function(e){e.stopPropagation()};
    b.onclick=function(e){if(sw){sw=false;return}if(moved){moved=false;return}var x=e.target.closest('[data-mxc]'),p=e.target.closest('[data-mxp]'),a=e.target.closest('[data-mx]'),g=e.target.closest('[data-mxm]');if(g){tap();MX.ask=null;mxSheet();mxMsg(+g.getAttribute('data-mxm'));return}
      if(a)mxAct(a.getAttribute('data-mx'));else if(x){tap();mxOpen(x.getAttribute('data-mxc'))}else if(p){tap();mxGo(+p.getAttribute('data-mxp'))}}}
  /* three counters at the top of Friends, like a profile: tap one and the list below changes */
  /* Friends always opens on Overlaps */
  var frView='ov';
  function renderFrCnt(){var me=people[0];if(!me||!$('frcnt'))return;
    var up=me.stays.map(function(s,i){return {s:s,i:i}}).filter(function(o){return o.s.b>=T}).sort(function(x,y){return x.s.a<y.s.a?-1:1});
    /* the count is moments, not people: one place and stretch of days with friends there counts once */
    var ovM=function(lim){var seen={};overlaps().forEach(function(r){if(r.b<T||(lim&&r.a>lim))return;var ms=stayAt(0,r.a<T?T:r.a);seen[fold(r.city||'')+'|'+(ms?ms.a:r.a)]=1});return Object.keys(seen).length};
    /* no number next to Overlaps: kept simple (chosen Dec 2026); ovM stays for anything that needs the count */
    var nov='',nfr=people.length-1;
    /* Friends is opened from You and shows the friends; overlaps live on the Map (20 Dec 2026) */
    frView='fr';
    /* searching shows people whichever half is open; clearing the box goes back to it */
    var srch=!!q,vw=srch?'fr':frView;
    /* one bar with two halves, the chosen one in yellow, like a switch */
    $('frcnt').innerHTML=[['ov','Overlaps',nov],['fr',nfr===1?'Friend':'Friends',nfr]].map(function(o){return '<button type="button" data-fv="'+o[0]+'"'+(vw===o[0]?' class="on"':'')+'>'+(o[0]==='ov'?TOGS:'')+'<b>'+o[2]+'</b><span>'+o[1]+'</span></button>'}).join('');
    $('frov').hidden=vw!=='ov';$('friends').hidden=vw!=='fr';renderGo();$('frtr').hidden=true;renderPy();mapShow();
    /* few friends: an invite instead of an empty feeling */
    /* no invite row on Friends: inviting lives in the add friends button at the top */
    $('frinv').innerHTML=false?'<button type="button" class="pymkt frinvb" id="frinvb"><span>'+(frView==='ov'?'Invite friends to see who\u2019ll be where you are':'Invite friends to Overlap')+'</span><b>+</b></button>':'';
    var nb=$('newbie');if(nb&&frView!=='fr')nb.hidden=true;
    if(frView==='tr'){var ovs=overlaps(),h='<div class="mechips frtrl">';
      if(!up.length)h+='<p class="hint" style="margin:4px 0 0">No trips yet. Tap + to add one.</p>';
      up.forEach(function(o){var s=o.s,w=ovs.filter(function(r){return r.a<=s.b&&r.b>=s.a&&!r.home}),who=[];w.forEach(function(r){if(who.indexOf(r.p)<0)who.push(r.p)});
        h+='<div class="meit"><span class="metr"><button type="button" class="mechip'+(who.length?' hit':'')+'" data-ed="'+o.i+'">'+(who.length?TOGS:'')+esc(s.city)+', '+range(s.a,s.b)+(who.length?' \u00b7 +'+who.length:'')+'</button></span></div>'});
      $('frtr').innerHTML=h+'</div>'}}
  $('frcnt').addEventListener('click',function(e){var b=e.target.closest('[data-fv]');if(!b)return;tap();frView=b.getAttribute('data-fv');lsSet('ov-frview',frView);if(q){$('q').value='';q='';renderQfr();renderFriends()}renderFrCnt();if(frView==='fr')renderFriends();top0()});
  $('frinv').addEventListener('click',function(e){if(e.target.closest('#frinvb')){tap();sheet='invite';selD=null;renderSheet()}});
  $('frtr').addEventListener('click',function(e){var b=e.target.closest('[data-ed]');if(b){tap();openEdit(+b.getAttribute('data-ed'))}});
  /* one plain list like a followers page: face, name, where they are, when you meet next; Besties, All friends or Map on top, and Edit to choose the Besties. mapD: the day the map shows */
  var fView='',fEdit=false,mapD=T,fAll=false;
  /* the tab that is open: Besties first, unless there are none yet */
  /* All friends first and by default, Besties next to it */
  function frV(){return fView||'all'}
  function renderFriends(){
    var h='',v=q.toLowerCase(),rows=[],nextOv={};
    overlaps(true).forEach(function(r){if(!r.both&&r.b>=T&&!nextOv[r.p])nextOv[r.p]=r});
    people.forEach(function(p,i){
      if(i===0)return;
      if(v&&p.n.toLowerCase().indexOf(v)<0&&p.home.toLowerCase().indexOf(v)<0&&!UP.some(function(s){return s.p===i&&s.city.toLowerCase().indexOf(v)>=0}))return;
      rows.push({i:i,id:p.id,n:p.n,c:tripAt(i,T)||p.home||'',tg:nextOv[i],best:v10&&grpOf(p.id)==='best'})});
    rows.sort(function(x,y){return x.n.localeCompare(y.n,undefined,{sensitivity:'base'})});
    if(!v)shownOrder=rows.map(function(r){return r.id});
    var meet=function(t){return {c:t.ctry&&t.city===t.fc?(CTRYN[t.ctry]||t.city):t.city,d:range(t.a<T?T:t.a,t.b)}};
    var say=function(x){var m=x.tg&&meet(x.tg);return ' data-fsheet="'+x.i+'" aria-label="'+esc(x.n+(x.c?', '+x.c:'')+(m?', you meet in '+m.c+', '+m.d:''))+'"'};
    var nB=people.filter(function(p,k){return k>0&&grpOf(p.id)==='best'}).length;
    /* choosing Besties: the same list with a tick on each row, like picking close friends */
    if(tab!=='fr')fEdit=false;
    var ed=fEdit&&v10,vw=v?'all':frV();if(mapD<T)mapD=T;
    var list=function(l){return '<div class="flc">'+l.map(function(x){var m=x.tg&&meet(x.tg);return '<button type="button" class="fln"'+(ed?' data-fb="'+esc(x.id)+'" role="checkbox" aria-checked="'+x.best+'" aria-label="'+esc(x.n)+', Bestie"':say(x))+'>'+face(x.i,36,false)+'<span class="flt"><b>'+esc(x.n)+'</b><i>'+esc(x.c)+'</i></span>'+(ed?'<span class="btk'+(x.best?' on':'')+'"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.500 4.500L19 7.500"/></svg></span>':m?'<span class="flo">'+TOGS+'<span>'+esc(m.c)+'<i>'+m.d+'</i></span></span>':'')+(ed?'':'<span class="ovgo" aria-hidden="true">\u203a</span>')+'</button>'}).join('')+'</div>'};
    /* the map has its own day, in the same row as the tabs: one day back or on, or any date from the phone's own picker */
    var mday=vw!=='map'?'':'<span class="mday"><button type="button" data-md1="-1" aria-label="Day before"'+(mapD<=T?' disabled':'')+'>\u2039</button><label><b>'+(mapD===T?'Today':day(mapD))+'</b><input type="date" id="mapdi" aria-label="Choose the day" min="'+T+'" max="'+addDays(T,365)+'" value="'+mapD+'"></label><button type="button" data-md1="1" aria-label="Day after"'+(mapD>=addDays(T,365)?' disabled':'')+'>\u203a</button></span>';
    if(v&&!ed)h=rows.length?list(rows):'';
    else if(rows.length||ed){
      /* See all sits at the top right, as on Overlaps (no Map tab: the map is under the list) */
      var l0=vw==='best'?rows.filter(function(x){return x.best}):rows;
      h=ed?'<div class="fbar"><b>Tap your Besties</b><button type="button" class="fedit on" data-fe="0">Done</button></div><p class="fnote">Besties also see the trips you mark Only Besties.</p>'
        :'<div class="fbar'+(vw==='map'?' mp':'')+'">'+[['all','All friends'],['best','Besties'+(nB?' '+nB:'')]].filter(function(o){return v10||o[0]!=='best'}).map(function(o){return '<button type="button" class="ftab'+(vw===o[0]?' on':'')+'" data-fw="'+o[0]+'">'+o[1]+'</button>'}).join('')+(!v&&l0.length>3&&vw!=='map'?'<button type="button" class="ovall ovallt fsa" id="fall3" hidden>'+(fAll?'Show less':'See all')+'</button>':'')+(v10&&vw!=='map'?'<button type="button" class="fedit fpen" data-fe="1" aria-label="Edit Besties"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/></svg></button>':'')+(vw==='map'?mday:'')+'</div>';
      var l=!ed&&vw==='best'?rows.filter(function(x){return x.best}):rows;
      /* three at first, like on Overlaps: the ones you meet soonest. See all is alphabetical */
      var cut=false&&!ed&&!v&&!fAll&&l.length>3?l.slice().sort(function(x,y){var p=x.tg?x.tg.a:'9',k=y.tg?y.tg.a:'9';return p<k?-1:p>k?1:0}).slice(0,3):l;
      if(ed||vw!=='map')h+=l.length?list(cut):'<p class="empty">'+(v?'No friend or city matches that.':'No Besties yet. Tap Edit to choose them.')+'</p>';
      else if(mapShow.off)h+='<p class="empty">The map did not load. Close Overlap and open it again.</p>'}
    var off=allF.filter(function(f){return MUTE[f.id]||CALH[f.id]});
    if(off.length&&!v&&!ed&&vw!=='map')h+='<button type="button" class="offrow" id="offb"><span>Switched off</span><i>'+off.length+' \u203a</i></button>';
    if(people.length<2&&!allF.length&&!($('newbie')&&!$('newbie').hidden))h='<div class="card list"><div class="hd">No friends here yet</div><p class="hint">People whose plans you can see show up here, with where they are and where they are going next.</p></div>';
    if(v.length>=2&&!ed)h+='<p class="fsub">People on Overlap</p><div id="people"><p class="empty">Searching\u2026</p></div>';
    /* People you may know lives on Friends, at the top, open and closed with a tap */
    var py=q||ed||vw==='map'?'':fewPy();
    $('friends').innerHTML=(py+h)||(people.length<2?'':'<p class="empty">No friend or city matches that.</p>');
    renderGo();mapShow();
    if(v.length>=2&&!ed)findPeople(q);
    /* suggestions reload when your friends change, so someone you just accepted leaves the list */
    if((pymk===null||pymkN!==people.length)&&people.length>1)loadPymk();
    renderPy();
  }
  /* people you may know: friends of your friends, the ones with most friends in common first */
  var pymk=null,pymkBusy=false,pymkN=0;
  /* suggestions you closed with the x stay hidden on this phone */
  function pymkNo(){try{return JSON.parse(localStorage.getItem('ov-pymkno')||'{}')}catch(e){return {}}}
  function pymkLive(){var ids={},no=pymkNo();people.forEach(function(p){if(p.id)ids[p.id]=1});return (pymk||[]).filter(function(x){return !ids[x.id]&&!no[x.id]&&x.status!=='friend'})}
  document.addEventListener('click',function(e){var b=e.target.closest('[data-pymkx]');if(!b)return;e.preventDefault();e.stopPropagation();tap();var no=pymkNo();no[b.getAttribute('data-pymkx')]=1;try{localStorage.setItem('ov-pymkno',JSON.stringify(no))}catch(x){}var c=b.closest('.foft');if(c){c.style.transition='opacity .2s';c.style.opacity='0';setTimeout(function(){try{renderAll()}catch(x){}},200)}else renderAll()},true);
  /* people you may know: one row that opens and closes, closed at first */
  function pymkHtml(){var n=pymkLive().filter(function(x){return x.status!=='sent'}).length,op=lsGet('ov-pymk')==='1';if(!op)return '<button type="button" class="pymkt" data-pymkt="1"><span>People you may know</span><i>'+n+'</i><b>\u25be</b></button>';return '<button type="button" class="pymkt on" data-pymkt="1"><span>People you may know</span><i>'+n+'</i><b>\u25b4</b></button><div class="pymk">'+pymkLive().slice(0,12).map(function(x){return '<div class="foft"><button type="button" class="pymkx" data-pymkx="'+esc(x.id)+'" aria-label="Hide '+esc(String(x.name||'').split(' ')[0])+'">\u00d7</button>'+fofAv(x,52)+'<b>'+esc(String(x.name||'').split(' ')[0])+'</b><i>'+(x.common>1?x.common+' friends in common':esc(x.via||x.home||''))+'</i>'+fofBtn(x)+'</div>'}).join('')+'</div>'}
  /* tap Requested once: it asks "Cancel request", tap again to take the request back */
  document.addEventListener('click',function(e){var b=e.target.closest('.padd.done');if(!b||!/Requested|Cancel request/.test(b.textContent))return;
    var id=b.getAttribute('data-fadd')||b.getAttribute('data-req')||b.getAttribute('data-creq');if(!id)return;e.stopImmediatePropagation();e.preventDefault();tap();
    if(!b.classList.contains('ask')){b.classList.add('ask');b.textContent='Cancel request';clearTimeout(b._t);b._t=setTimeout(function(){if(b.classList.contains('ask')){b.classList.remove('ask');b.textContent='Requested'}},3500);return}
    clearTimeout(b._t);b.disabled=true;
    api.cancelRequest(id).then(function(){[pymk,fofList,contFound].forEach(function(l){(l||[]).forEach(function(x){if(x.id===id)x.status=''})});b.classList.remove('done','ask');b.disabled=false;b.textContent='Add';log('req_cancel');toast('Request cancelled')},
      function(){b.disabled=false;b.classList.remove('ask');b.textContent='Requested';toast('Could not cancel. Try again.')})},true);
  function loadPymk(){if(pymkBusy||!api.friendsOfFriend)return;pymkBusy=true;pymkN=people.length;
    var fr=people.slice(1,13),all={};
    Promise.all(fr.map(function(f){return api.friendsOfFriend(f.id).then(function(l){l.forEach(function(x){if(x.status==='friend')return;var o=all[x.id];if(!o){o=all[x.id]=x;o.common=0;o.via='Friend of '+f.n.split(' ')[0]}o.common++})},function(){})})).then(function(){
      pymk=Object.keys(all).map(function(k){return all[k]}).sort(function(a,b){return b.common-a.common||String(a.name).localeCompare(String(b.name))});pymkBusy=false;
      renderPy();if(tab==='fr'){renderFriends();renderOverlaps()}})}
  var pt=null, pn=0;
  function findPeople(t){
    clearTimeout(pt);var my=++pn;
    pt=setTimeout(function(){api.searchPeople(t).then(function(r){
      if(my!==pn||!$('people'))return;
      r=r.filter(function(x){return x.status!=='friend'});
      $('people').innerHTML=r.length?r.map(function(x){
        var b=x.status==='sent'?'<button type="button" class="padd done" data-req="'+esc(x.id)+'">Requested</button>':'<button type="button" class="padd" data-req="'+esc(x.id)+'">'+(x.status==='asked you'?'Accept':'Add')+'</button>';
        return '<div class="pcard"><span class="pav">'+esc(String(x.name||'?').trim().charAt(0).toUpperCase()||'?')+'</span><span class="tx"><b>'+esc(x.name||'')+'</b><i>'+(x.username?'@'+esc(x.username):'')+'</i></span>'+b+'</div>'}).join('')
        :'<p class="empty">Nobody found. Invite them below.</p>';
    },function(){if($('people'))$('people').innerHTML='<p class="empty">Could not search. Check your connection and try again.</p>'})},300);
  }
  var selF=null;
  /* a friend without trips: a ready WhatsApp message to ask for them */
  function askPlans(ai){tap();var ap=people[ai],w=ap.n.split(' ')[0];
      var AT={en:'Hi {w}! Add your trips on Overlap, so we can see when we\u2019re in the same city \ud83d\udc9b',it:'Ciao {w}! Aggiungi i tuoi viaggi su Overlap, così vediamo quando siamo nella stessa città \ud83d\udc9b',de:'Hallo {w}! Trag deine Reisen in Overlap ein, dann sehen wir, wann wir in derselben Stadt sind \ud83d\udc9b',fr:'Coucou {w} ! Ajoute tes voyages sur Overlap, pour voir quand on est dans la même ville \ud83d\udc9b',es:'¡Hola {w}! Añade tus viajes en Overlap, así vemos cuándo estamos en la misma ciudad \ud83d\udc9b'};
      log('ask_plans');api.openExternal('https://wa.me/'+(ap.phone||'').replace(/\D/g,'')+'?text='+encodeURIComponent(fillT(AT[plang]||AT.en,{w:w})));}
  $('friends').addEventListener('click',function(e){
    var fa=e.target.closest('[data-fadd]');if(fa&&!fa.disabled&&$('friends').contains(fa)&&fa.closest('.pymk')){tap();var fid=fa.getAttribute('data-fadd');fa.disabled=true;
      api.requestUser(fid).then(function(st){(pymk||[]).forEach(function(x){if(x.id===fid)x.status=st==='friend'?'friend':'sent'});fa.textContent=st==='friend'?'Friends!':'Requested';fa.classList.add('done');fa.disabled=false;log('pymk_add');if(st==='friend')reload()},function(){fa.disabled=false;toast('Could not send, try again.')});return}
    var fw=e.target.closest('[data-fw]');if(fw){tap();fView=fw.getAttribute('data-fw');fAll=false;mtAll=false;renderFriends();return}
    if(e.target.closest('#fall3')){tap();fAll=!fAll;renderFriends();return}
    var fe=e.target.closest('[data-fe]');if(fe){tap();fEdit=fe.getAttribute('data-fe')==='1';if(q){$('q').value='';q='';renderQfr();renderFrCnt()}renderFriends();return}
    var fb=e.target.closest('[data-fb]');if(fb){var bid=fb.getAttribute('data-fb');setGrp(bid,grpOf(bid)==='best'?'friends':'best');return}
    var md=e.target.closest('[data-md1]');if(md){tap();var mn=+md.getAttribute('data-md1');mapD=mn?addDays(mapD,mn):T;renderFriends();return}
    if(e.target.closest('#offb')){tap();sheet='muted';selD=null;renderSheet();return}
    var sg=e.target.closest('[data-setg]');
    if(sg){var id=sg.getAttribute('data-gid2'),n=String(sg.getAttribute('data-n')||'').split(' ')[0],on=sg.getAttribute('data-setg')==='best',was=closeIds.indexOf(id)>=0;if(on===was)return;tap();
      if(on)closeIds.push(id);else closeIds=closeIds.filter(function(x){return x!==id});renderFriends();
      api.setClose(people[0].id,id,on).then(function(){toast(on?n+' is in Besties':n+' is in All friends')},function(){if(on)closeIds=closeIds.filter(function(x){return x!==id});else closeIds.push(id);renderFriends();toast('Could not save')});
      return}
    var hb=e.target.closest('[data-hide]');
    if(hb){var id=hb.getAttribute('data-hide'),n=String(hb.getAttribute('data-n')||'').split(' ')[0],on=hidIds.indexOf(id)<0;tap();
      if(on)hidIds.push(id);else hidIds=hidIds.filter(function(x){return x!==id});renderFriends();
      api.setHidden(people[0].id,id,on).then(function(){toast(on?n+' can\u2019t see you now':n+' sees your plans again')},function(){if(on)hidIds=hidIds.filter(function(x){return x!==id});else hidIds.push(id);renderFriends();toast('Could not save. Check your connection and try again.')});
      return}
    var rq=e.target.closest('[data-req]');
    if(rq){rq.disabled=true;api.requestUser(rq.getAttribute('data-req')).then(function(st){rq.textContent=st==='friend'?'Friends!':'Requested';rq.classList.add('done');rq.disabled=false;if(st==='friend')reload()},function(){rq.disabled=false;toast('Could not send that. Try again.')});return}
    var m=e.target.closest('[data-mute]'),u=e.target.closest('[data-unmute]');
    if(m){setMute(m.getAttribute('data-mute'),true);return}
    if(u){setMute(u.getAttribute('data-unmute'),false);return}
    var ft=e.target.closest('[data-ft]');if(ft){e.stopPropagation();selT=UP[+ft.getAttribute('data-ft')];if(selT){sheet='ftrip';selD=null;renderSheet()}return}
    /* the photo opens that friend's calendar */
    var fp=e.target.closest('[data-cal]');if(fp){openFriendCal(+fp.getAttribute('data-cal'));return}
    var fs=e.target.closest('[data-fsheet]');if(fs){e.stopPropagation();tap();selF=+fs.getAttribute('data-fsheet');sheet='friend';selD=null;renderSheet();return}
  });
  $('friends').addEventListener('change',function(e){if(e.target.id!=='mapdi')return;var d=e.target.value;mapD=d>=T&&d<=addDays(T,365)?d:T;renderFriends()});
  /* the white + next to search: invite, or find friends in the contacts */
  $('invite').onclick=function(){tap();sheet=api.contactNamesSupported||!api.contactsSupported?'invite':'addfr';selD=null;renderSheet()};
  $('q').addEventListener('input',function(){q=this.value.trim();renderFriends();renderFrCnt();renderQfr()});
  /* typing a name shows your matching friends on top, whatever tab is open; a tap opens their calendar */
  function renderQfr(){var el=$('qfr'),v=fold(q||'');if(!v||fEdit){el.hidden=true;el.innerHTML='';return}
    var m=[];people.forEach(function(p,i){if(i<1)return;if([p.n,p.full,p.user,p.home].some(function(x){return x&&fold(String(x)).indexOf(v)>=0}))m.push(i)});
    m.sort(function(a,b){return people[a].n.localeCompare(people[b].n)});
    el.hidden=!m.length;el.innerHTML=m.slice(0,6).map(function(i){var c=tripAt(i,T);return '<button type="button" data-qcal="'+i+'">'+face(i,36,false)+'<span><b>'+esc(people[i].n)+'</b><i>'+esc(c?'In '+c:(people[i].home||''))+'</i></span><em>Calendar \u203a</em></button>'}).join('')}
  $('qfr').addEventListener('click',function(e){var b=e.target.closest('[data-qcal]');if(!b)return;var k=+b.getAttribute('data-qcal');$('q').value='';q='';renderQfr();renderFriends();renderFrCnt();$('q').blur();openFriendCal(k)});
  $('q').addEventListener('keydown',function(e){if(e.key==='Enter')this.blur()});

  /* the account is finished only with name, home city, username and number: until then the welcome cannot be closed */
  function notDone(){var m=people[0];return !!(ready&&m&&!(m.home&&m.full&&(m.user||!m.userCol)&&(m.phone||!m.phoneCol)))}
  function close(){if(notDone()&&sheet==='hello')return;rsB=null;var sh0=$('sheet');if(sh0){sh0.style.minHeight='';sh0.classList.remove('ivq','ivkb','ivc')}meetK='';justSent=false;fMore=false;setEdit=false;pkHide=false;gs=null;showBar();sheet=notDone()?'hello':null;selD=null;trip=null;edit=null;selF=null;renderGrid();renderSheet()}
  /* computers: Esc closes the open window */
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&sheet&&!document.querySelector('.crop,.picov,#welfr')){e.preventDefault();close()}});
  $('veil').onclick=function(){var ae=document.activeElement;if(sheet&&ae&&/^(INPUT|TEXTAREA)$/.test(ae.tagName)&&$('sheet').contains(ae)){ae.blur();return}close()};
  function head(t){return '<div class="shd"><div class="hd">'+t+'</div><button type="button" class="x" id="x" aria-label="Close">×</button></div>'}
  /* windows opened from another window remember where they came from, so a back arrow can return there */
  var sHist=[], sLast=null, sBack=false;
  function sKey(){return sheet?{s:sheet,more:fMore,edit:setEdit}:null}
  function goBack(){var b=sHist.pop();if(!b)return;sBack=true;sheet=b.s;fMore=b.more;setEdit=b.edit;justSent=false;renderSheet()}
  /* a message in a sheet (city not found, a clash with another trip) can sit below the screen edge, behind the sticky button: bring it into view */
  var errSeen={};
  (function(){try{new MutationObserver(function(){var e=document.querySelector('#sheet #err'),t=e?e.textContent.trim():'';if(t===errSeen.t)return;errSeen.t=t;if(t&&t!=='Checking the city\u2026')setTimeout(function(){try{e.scrollIntoView({behavior:'smooth',block:'center'})}catch(x){}},30)}).observe(document.getElementById('sheet'),{childList:true,subtree:true,characterData:true})}catch(e){}})();
  /* keep the open sheet above the iPhone keyboard, wherever the page is scrolled */
  /* measure first, then raise it only by the part the keyboard really covers (the iPhone app may already make room itself) */
  /* while a sheet is open the page behind it is pinned in place, so the iPhone cannot scroll it when the keyboard opens (no jumping) */
  var lockY=null;
  function pageLock(on){var b=document.body;if(on&&lockY===null){lockY=window.scrollY||0;b.style.position='fixed';b.style.top=(-lockY)+'px';b.style.left='0';b.style.right='0';b.style.width='100%'}
    else if(!on&&lockY!==null){var y=lockY;lockY=null;b.style.position='';b.style.top='';b.style.left='';b.style.right='';b.style.width='';window.scrollTo(0,y)}}
  /* the sheet sits right on top of the keyboard: lifted by exactly the keyboard height, never more */
  function sheetFit(){var vv=window.visualViewport,sh=$('sheet');if(!vv||!sh||sh.hidden)return;
    if(vv.offsetTop>0)window.scrollTo(0,0);
    var kb=Math.max(0,Math.round(window.innerHeight-vv.height-vv.offsetTop));
    /* calm: only move when the keyboard really changes size (small wobbles while typing are ignored) */
    if(Math.abs(kb-(sheetFit.kb||0))<12&&sh.style.bottom===(kb>60?kb+'px':''))return;sheetFit.kb=kb;
    if(kb>60){var mx=Math.round(vv.height-24);sh.style.bottom=kb+'px';sh.style.maxHeight=mx+'px';if(parseInt(sh.style.minHeight||0)>mx)sh.style.minHeight=mx+'px'}else{sh.style.bottom='';sh.style.maxHeight=''}}
  var sfT=null;function sheetFitSoon(){sheetFit();clearTimeout(sfT);sfT=setTimeout(sheetFit,350)}
  if(window.visualViewport){window.visualViewport.addEventListener('resize',sheetFitSoon);window.visualViewport.addEventListener('scroll',sheetFitSoon)}
  document.addEventListener('focusin',function(e){var t=e.target;if(!t||!t.closest||!t.closest('#sheet'))return;var sh=$('sheet');if(sh&&!sh.style.minHeight&&/^(INPUT|TEXTAREA)$/.test(t.tagName))sh.style.minHeight=sh.offsetHeight+'px';setTimeout(function(){sheetFit();
    /* scroll only if the box is hidden behind the keyboard, and gently */
    try{var r=t.getBoundingClientRect(),vv=window.visualViewport,vh=vv?vv.height+vv.offsetTop:window.innerHeight;if(r.top<60||r.bottom>vh-12)t.scrollIntoView({block:'nearest',behavior:'smooth'})}catch(x){}},320)});
  /* New trip opens on the whole screen, with one row of your cities (chosen Dec 2026) */
  function ntFull(){return true}
  /* a new person who first had to answer who invited them still gets the first-trip question right after */
  var wantFT=false;
  function renderSheet(){var shE=$('sheet');if(shE)shE.classList.remove('full');
    /* first launch and invitations: the whole screen, not a half sheet (Dec 2026) */
    if(shE&&(sheet==='hello'||onbS===2&&sheet==='add'||onbS===4&&sheet==='invite'))shE.classList.add('full');
    if(!sheet&&onbS===2){onbS=3;setTimeout(onbFriends,300)}
    if(!sheet&&onbS===4)onbS=0;
    if(!sheet&&wantFT){wantFT=false;if(!people[0].stays.length&&!$('welfr'))setTimeout(function(){tab='cal';renderAll();firstTripQ()},350)}
    var el=$('sheet');
    /* the day window is small and leaves the calendar free to tap, so a second day can be picked */
    var cmp=sheet==='day';el.classList.toggle('cmp',cmp);document.body.classList.toggle('shcmp',cmp);
    $('veil').hidden=!sheet||cmp;el.hidden=!sheet;pageLock(!!sheet&&!cmp);if(!sheet){el.style.bottom='';el.style.maxHeight='';el.style.minHeight=''}
    var k=sKey();
    if(!k){sHist=[];sLast=null}
    else{if(!sBack&&sLast&&(sLast.s!==k.s||sLast.more!==k.more||sLast.edit!==k.edit)){if(justSent&&k.s==='mtg')sHist=[];else sHist.push(sLast)}sBack=false;sLast=k}
    if(sheet==='day'&&!selD){sheet=null;$('veil').hidden=true;el.hidden=true;return}
    if(!sheet)return;
    var h='<div class="in">', me=people[0];
    if(sheet==='day'){ovDay=null;
      var p=parts(selD), wd=DW[(new Date(p.y,p.m,p.d).getDay()+6)%7], any=false, ovH='', othH='', nOth=0, liveH='', nLive=0, liveC='';
      if(rsB){h+=head(range(selD,rsB))+'<div class="dplusw"><button type="button" class="dplus wide" id="addrng">Add a trip, '+range(selD,rsB)+'</button></div><p class="dhint">Or tap another day to start again</p></div>';el.innerHTML=h;$('addrng').onclick=function(){tap();var a=selD,b=rsB;rsB=null;addMan=true;openRange(a,b)};var xb=el.querySelector('#x');if(xb)xb.onclick=function(){tap();close()};return}
      h+=head(wd+' '+day(selD))+holHtml(selD)+saintHtml(selD);dayOv={};
      people.forEach(function(x,i){
        var c=where(i,selD);if(!c)return;any=true;
        var away=!!tripAt(i,selD);
        if(i===0){
          h+=(away?'<div class="rowmine"><button type="button" class="row mine" id="mine">':'<div class="row">')+face(0,36,false)+(away&&DINV==='c'?'<span class="dinvc" data-dinv="1" role="button" aria-label="Invite friends to this trip">+</span>':'')+'<span class="tx"><b>You</b><i>'+(away?ec(0,c,stayAt(0,selD)):esc(c)+', home')+'</i></span>'+(away?'</button><span class="dacts"><button type="button" id="dedit" aria-label="Edit this trip"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/></svg></button>'+(DINV==='a'?'<i></i><button type="button" id="dinv" data-dinv="1" aria-label="Invite friends to this trip"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M19 8v6M16 11h6"/></svg></button>':'')+'<i></i><button type="button" id="dtrip" aria-label="Remove this trip">'+TRASH+'</button></span></div>'+(DINV==='b'?dinvLine():'')
            :'</div>');
          if(away&&stayAt(0,selD).maybe)h+='<button type="button" class="dconf" id="dconf">Confirm trip</button>';
          /* your other trips on this same day (two trips on the same dates are allowed): each one listed, tap to open it */
          if(away){var my0=stayAt(0,selD);people[0].stays.forEach(function(y,yi){if(y===my0||!(y.a<=selD&&y.b>=selD)||(y.b===selD&&y.a<selD)||(y.a===selD&&my0&&my0.b===selD))return;
            h+='<div class="rowmine"><button type="button" class="row mine" data-myt="'+yi+'">'+face(0,36,false)+'<span class="tx"><b>You</b><i>'+ec(0,y.city,y)+'</i></span></button></div>'})}
          /* friends you invited on this trip who have not answered yet: in grey, waiting */
          var my=away&&stayAt(0,selD);if(my&&my.id)guests.filter(function(x){return x.trip_id===my.id&&x.status==='pending'}).forEach(function(x){var k=pidx(x.to_user),f=k>0?people[k]:allF.filter(function(y){return y.id===x.to_user})[0];if(!f)return;
            h+='<div class="row dinv">'+(k>0?face(k,36,false):initials(f,36))+'<span class="tx"><b>'+esc(f.n)+'</b><i>Invited, waiting for an answer</i></span><span class="dinvp">Requested</span></div>'});
          return;
        }
        if(!ovDay||ovDay.d!==selD)ovDay={d:selD,l:overlaps(true,selD)};var ov=ovDay.l.filter(function(r){return r.p===i&&r.a<=selD&&selD<=r.b})[0];if(ov)dayOv[i]=ov;
        var st=away?'In '+ec(i,c,stayAt(i,selD)):'At home in '+esc(c);
        /* who you overlap with: the Friends look, yellow line with the symbol, one Message button (opens Meet on this day) */
        /* friends who simply live where you are that day go in their own folded group: no news there */
        var liveHere=ov&&!tripAt(0,selD)&&!away;if(liveHere){nLive++;liveC=c}
        if(ov)(liveHere?function(x){liveH+=x}:function(x){ovH+=x})('<div class="frl dfs"><div class="fcard"><span class="fpic">'+face(i,48,false)+'</span><span class="tx"><b class="fn">'+esc(x.n)+'</b><span class="tog">'+TOGS+(ov.ctry?'In '+esc(c)+', also in '+esc(CTRYN[ov.ctry]||ov.fc):ov.km?'In '+esc(c)+', '+ov.km+' km from you':'With you in '+esc(c))+'</span></span></div>'+(v10?'<button type="button" class="ovgo" data-meet="'+i+'" aria-label="Open">\u203a</button>':'<button type="button" class="ovgo" data-dwa="'+i+'" aria-label="WhatsApp">\u203a</button>')+'</div>');
        else{var fs=away&&stayAt(i,selD),mt=fs&&fs.b>=T&&!area(fs.city,people[0].home||'');
          /* a friend away on a trip you are not on: Me too copies it into your plans; on their own calendar it is shown, not folded */
          var rw='<div class="row">'+face(i,36,false)+'<span class="tx"><b>'+esc(x.n)+'</b><i>'+st+(mt?', '+range(fs.a,fs.b):'')+'</i></span>'+(mt?'<button type="button" class="padd mtb" data-dmt="'+i+'">Me too</button>':'')+'</div>';
          if(mt&&selP==i)ovH+=rw;else{nOth++;othH+=rw}}
      });
      h+=ovH;
      if(!ovH&&!liveH&&people.length>1&&any)h+='<p class="dnone">No overlaps this day</p>';
      if(nLive)h+='<button type="button" class="dothb" id="livb" aria-expanded="false"><span>Live in '+esc(liveC)+'</span><i>'+nLive+'</i><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button><div class="doth" id="livd" hidden>'+liveH+'</div>';
      meetups.filter(function(m){return m.day===selD}).forEach(function(m){var o=m.from_user===people[0].id?m.to_user:m.from_user,k=pidx(o);if(k<1)return;
        h+='<div class="mline">'+(m.status==='yes'?'Meeting '+esc(people[k].n)+' in '+esc(m.city):(m.from_user===people[0].id?'Waiting for '+esc(people[k].n)+' to answer':esc(people[k].n)+' asked to meet in '+esc(m.city)))+(m.note?'<i>'+esc(m.note)+'</i>':'')+'</div>'});
      /* everyone else stays folded under one line; tap it and they drop down */
      if(nOth){var oo=false;h+='<button type="button" class="dothb'+(oo?' on':'')+'" id="dothb" aria-expanded="'+oo+'"><span>Where the others are</span><i>'+nOth+'</i><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button><div class="doth" id="doth"'+(oo?'':' hidden')+'>'+othH+'</div>'}
      if(!any)h+='<p class="empty">Nobody has shared plans for this day.</p>';
    }else if(sheet==='mineday'){
      var hs=people[0].home;
      h+=head('You on '+day(selD))
        +'<p class="hint">You are at home in '+esc(hs)+' this day.</p>'
        +'<button type="button" class="add hd" id="trip1">Add a trip from this day</button>'
        +'<button type="button" class="ghost" id="home1">Change home city</button>';
    }else if(sheet==='msg'&&msgR){
      var mp0=people[msgR.p];
      /* the message is shown as a bubble you can change before sending */
      h+=head('Message '+esc(mp0.n.split(' ')[0]))+'<div class="mwho">'+face(msgR.p,40,false)+'<span><b>'+esc(msgR.fc)+', '+range(msgR.a,msgR.b)+'</b><i>You are both there</i></span></div>'
        +'<textarea class="mbub" id="mbub" rows="3" maxlength="600" aria-label="Message">'+esc(waText(msgR))+'</textarea><div class="shopt" style="margin-top:6px"><button type="button" id="mlg">'+PL[plang].n+'</button></div><p class="mhint">Tap to change the text</p>'
        +'<div class="msgr"><button type="button" id="mwa"><i class="mwa">'+WA+'</i>WhatsApp</button><button type="button" id="msms"><i class="msms">'+CHAT+'</i>Messages</button>'+(api.canShare?'':'<button type="button" id="mcopy"><i>'+COPYI+'</i>Copy</button>')+(api.canShare?'<button type="button" id="mmore"><i>'+MOREI+'</i>More</button>':'')+'</div>';
    }else if(sheet==='bin'){
      var bl=binList();
      /* a restored trip that shares days with another one: said here, where you tapped, not in a toast that can be hidden */
      h+=head('Deleted trips')+(binMsg?'<p class="clash binmsg">'+binMsg+'</p>':'')+(bl.length?'<p class="hint">Trips you deleted on this '+DEV+' in the last 60 days. Tap Restore to put one back.</p>'+bl.map(function(b,k){return '<div class="row"><span class="tx"><b>'+esc(b.city)+'</b><i>'+range(b.a,b.b)+(b.note?' \u00b7 '+esc(b.note):'')+'</i></span><button type="button" class="pedit rsb" data-rs="'+k+'">Restore</button></div>'}).join(''):'<p class="empty">No deleted trips.</p>')
        +'<button type="button" class="ghost" id="binback">Back to settings</button>';
    }else if(sheet==='plan'&&planTrip){
      /* make a link for a trip: anyone who opens it sees the plan and can say "I'm in" */
      var pd=planData;
      h+=head('Group plan')+(planCode
        ?'<div class="plcard"><b>'+esc(pd?pd.title:planTrip.city)+'</b><i>'+esc(planTrip.city)+' \u00b7 '+range(planTrip.a,planTrip.b)+'</i>'+(pd&&pd.people&&pd.people.length>1?'<span class="plwho">'+esc(pd.people.join(', '))+' are in</span>':'<span class="plwho">Only you so far</span>')+'</div>'
          +'<p class="hint">Send the link to the group. Whoever taps \u201cI\u2019m in\u201d gets the trip in their plans and shows up here.</p>'
          +'<div class="iic"><button type="button" id="plcopy"><span class="ib ibp">'+ICOPY+'</span><span id="plcopyl">Copy link</span></button><button type="button" id="plshare"><span class="ib ibg">'+ISHARE+'</span>Share</button></div>'
        :'<p class="hint">One link for the whole group. Whoever opens it sees the plan and can say \u201cI\u2019m in\u201d, even without Overlap yet.</p>'
          +'<div class="f"><label for="pltitle">Name of the plan</label><input id="pltitle" type="text" maxlength="60" placeholder="Biennale weekend" autocapitalize="sentences" value="'+esc(planTrip.note&&planTrip.note.length<=40?planTrip.note:planTrip.city+' trip')+'"></div>'
          +'<p class="hint">'+esc(planTrip.city)+' \u00b7 '+range(planTrip.a,planTrip.b)+'</p><p class="err" id="err"></p><button type="button" class="add hd" id="plmake">Make the link</button>');
    }else if(sheet==='planjoin'&&planData){
      var pj=planData;
      h+=head(esc(pj.title))+'<div class="plcard"><b>'+esc(pj.city)+'</b><i>'+range(pj.a,pj.b)+'</i>'+(pj.people&&pj.people.length?'<span class="plwho">'+esc(pj.people.join(', '))+(pj.people.length===1?' is in':' are in')+'</span>':'')+'</div>'
        +(pj.mine?'<p class="hint">This is your plan.</p>'
          :pj.joined?'<p class="hint">You\u2019re in. The trip is in your plans.</p><button type="button" class="ghost" id="plleave">I\u2019m not going</button>'
          :'<button type="button" class="add hd" id="plin">I\u2019m in</button><button type="button" class="ghost nn" id="x2">Not now</button>');
    }else if(sheet==='addfr'){
      h+=head('Add friends')+'<div class="iic" style="justify-content:flex-start;gap:22px"><button type="button" id="afinv"><span class="ib ibp"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></span>Invite a friend</button><button type="button" id="afcon"><span class="ib ibg"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="9" r="3.5"/><path d="M5.5 19c1.2-3 3.7-4.5 6.5-4.5s5.3 1.5 6.5 4.5"/></svg></span>From contacts</button></div>';
    }else if(sheet==='contacts'){
      var cf=contFound.filter(function(x){return x.status!=='friend'});
      h+=head('From your contacts')+(cf.length
        ?'<p class="hint">Already on Overlap. Add them to see each other\u2019s plans.</p>'+cf.map(function(x){
          var b=x.status==='sent'?'<button type="button" class="padd done" data-creq="'+esc(x.id)+'">Requested</button>':'<button type="button" class="padd" data-creq="'+esc(x.id)+'">'+(x.status==='asked you'?'Accept':'Add')+'</button>';
          return '<div class="pcard"><span class="pav">'+(x.avatar_url?'<img src="'+esc(x.avatar_url)+'" alt="">':esc(String(x.name||'?').trim().charAt(0).toUpperCase()||'?'))+'</span><span class="tx"><b>'+esc(x.name||'')+'</b><i>'+(x.username?'@'+esc(x.username):'')+'</i></span>'+b+'</div>'}).join('')
        :'<p class="hint">'+(contFound.length?'Everyone in your contacts on Overlap is already your friend.':'None of your contacts is on Overlap yet.')+' Invite the ones you travel with.</p>'
          /* says how many numbers were checked: few means the iPhone shares only some contacts */
          +(contFound.length?'':'<p class="hint" style="margin-top:6px">We checked '+contN+(contN===1?' number':' numbers')+'.'+(contN<30?' Overlap may see only some of your contacts. To check all of them: iPhone Settings, Apps, Overlap, Contacts, Full Access.':'')+'</p>'))
        +'<button type="button" class="add hd" id="cinv">Invite a friend</button>';
    }else if(sheet==='muted'){
      var offL=allF.filter(function(f){return MUTE[f.id]}),calL=allF.filter(function(f){return CALH[f.id]&&!MUTE[f.id]});
      var swR=function(f,attr,lbl){return '<div class="frow"><span class="tx">'+esc(f.n)+'</span><button type="button" role="switch" class="sw" '+attr+'="'+esc(f.id)+'" aria-checked="false" aria-label="'+lbl+' '+esc(f.n)+'"></button></div>'};
      h+=head(calL.length&&!offL.length?'Hidden':'Switched off');
      if(calL.length)h+='<p class="fsl">Hidden from your calendar</p><p class="hint">They still see your plans. Turn one on to see them again.</p>'+calL.map(function(f){return swR(f,'data-calshow','Show')}).join('');
      if(offL.length||!calL.length)h+=(calL.length?'<p class="fsl">Switched off</p>':'')+'<p class="hint">You don\u2019t see each other\u2019s plans. Turn one on to see each other again.</p>'+(offL.length?offL.map(function(f){return swR(f,'data-unm','Show')}).join(''):'<p class="empty">Nobody is switched off.</p>');
    }else if(sheet==='wacheck'){
      /* one tap: the number in full, yes or change it (opening WhatsApp proved nothing and blocked people on a computer) */
      h+=head('Is this your number?')+'<p class="hint">Friends will message you here on WhatsApp.</p><p class="wanum">'+esc(phoneNice(welPend?welPend.ph:people[0].phone||''))+'</p><button type="button" class="add hd" id="wayes">Yes</button><button type="button" class="ghost" id="wafix">Change it</button>';
    }else if(sheet==='invreq'){
      h+=head(requests.length===1?esc(String(requests[0].from_name||'A friend').split(' ')[0])+' invited you':'Friends who invited you')
        +'<p class="hint">Accept to see each other\u2019s plans and find out when you\u2019re in the same city.</p><div id="invl">'
        +requests.map(function(r){return '<div class="frow rqg"><span class="tx">'+esc(r.from_name||'A friend')+(v24?'<span class="rqs">'+grpSeg(r.id,reqGrp[r.id]||'friends','data-rg',true)+'</span>':'')+'</span><button type="button" class="no nn" data-no="'+r.id+'">Not now</button><button type="button" class="yes" data-yes="'+r.id+'">Accept</button></div>'}).join('')
        +'</div><button type="button" class="'+(requests.length?'ghost nn':'add hd')+'" id="invdone">'+(requests.length?'Later':'Done')+'</button>';
    }else if(sheet==='list'){
      h+=head(LT)+LB;
    }else if(sheet==='add'){
      h+=(edit!==null?'<div class="shd"><div class="hd tname">Edit trip</div><span class="shdb"><button type="button" class="topsave" id="topsave">Save</button><button type="button" class="saytop tmore" id="tmore" aria-label="More" aria-expanded="false"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg></button><button type="button" class="x" id="x" aria-label="Close">\u00d7</button></span></div>'
        +'<div class="tmenu" id="tmenu" hidden><button type="button" id="share1">Share this trip</button><button type="button" id="grp1">Make it a group plan</button>'+calLinks(people[0].stays[edit])+'<button type="button" class="dl" id="del">Delete trip</button></div>':(onbS===2?onbDots(2):'')+'<div class="shd"><div class="hd">'+(onbS===2?'Where are you going next?':people[0].stays.length?'New trip':'Where are you off to next?')+'</div><span class="shdb"><button type="button" class="topsave" id="topsave" hidden>Add</button><button type="button" class="saytop" id="saytop" aria-label="Say where you\u2019ll be"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button>'+(api.calendarSupported?'<button type="button" class="saytop" id="calfrom" aria-label="From calendar"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/></svg></button>':'')+'<button type="button" class="x" id="x" aria-label="Close">\u00d7</button></span></div>')
        +'<div class="f">'+(edit===null?'<div class="sayw sayc" id="sayw"><button type="button" class="saypill" id="saypill"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>Or just say it</button><div class="sayi"><textarea id="say" rows="1" maxlength="240" placeholder="Venice 12 to 15" aria-label="Where and when?" autocomplete="off" autocapitalize="sentences" enterkeyhint="done"></textarea>'+(window.OverlapNative&&window.OverlapNative.speech?'<button type="button" class="saylg" id="saylg" aria-label="Language you speak">'+sayLang().toUpperCase()+'</button>':'')+'<button type="button" class="saymic" id="saymic" aria-label="Speak"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button></div><div id="sayres"></div><button type="button" class="saybk" id="saybk">Choose the dates instead</button><button type="button" class="sayman" id="sayman">or fill it in yourself</button></div><div id="fbody" hidden>':'<div id="fbody">')+'<div class="tcard" data-tc="w"><button type="button" class="tch"><span>Where</span><b id="tcw"></b></button><div class="tcb">'+'<label for="fc" class="vh">Where</label><div class="tcin"><span class="tcl" aria-hidden="true">Where</span><input id="fc" type="text" maxlength="30" placeholder="Add a city" autocomplete="off" autocapitalize="words" enterkeyhint="next">'+(edit===null?'<button type="button" class="tcmic" id="tcmic" aria-label="Say it"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button>':'')+'</div>'+(edit===null&&shotOn()?'<div class="shotrow"><button type="button" id="shotsay"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>Say it</button><label>'+SHIC+'Screenshot<input id="shotin" type="file" accept="image/*,application/pdf" multiple hidden></label></div>':'')+'<div id="shotres"></div><div class="sug" id="sug"></div>'+'</div></div>'
        +'<div class="tcard" data-tc="d"><button type="button" class="tch"><span>When</span><b id="tcd"></b></button><div class="tcb"><h3 class="tch3">When?</h3>'+'<div class="whenrow"><p class="when" id="when"></p><button type="button" class="chg" id="chg"'+(pkHide?'':' hidden')+'>Change</button></div><div class="pk"'+(pkHide?' hidden':'')+'><div class="pkh"><button type="button" id="pkp" aria-label="Previous month"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg></button><div class="pkm"><div class="hd" id="pkl"></div><button type="button" class="pktd" id="pktd" hidden>Today</button></div><button type="button" id="pkn" aria-label="Next month"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></button></div><div class="pkg" id="pkg"></div></div>'+'</div></div>'
        /* like Airbnb: the dates first, then the place below */
        
        /* editing a trip: note, friends and who sees it fold under one line, so only place and dates show at first */
        /* like Apple Calendar and Instagram: note, friends and who sees it as simple rows, each opens on tap */
        +(api.maybeReady()?'<div class="tcard tcmb"><button type="button" class="tch" id="fmaybe" role="switch" aria-checked="'+mbSel+'"><span>Maybe</span><i>Not sure yet</i><span class="sw'+(mbSel?' on':'')+'"></span></button></div>':'')+'<div class="tcard" data-tc="n"><button type="button" class="tch"><span>Notes</span><b id="tcn"></b></button><div class="tcb"><h3 class="tch3">Notes</h3><div id="tcnb"></div></div></div>'
        +'<div class="tcard" data-tc="p"><button type="button" class="tch"><span>Who</span><b id="tcp"></b></button><div class="tcb"><h3 class="tch3">Who\u2019s coming?</h3><div class="lrows"><button type="button" class="lrow" data-lr="n">Notes<span id="lrn"></span></button><div class="lrp" id="lrpn" hidden>'
        +'<div class="xtra fnw"><input id="fnote" type="text" maxlength="200" placeholder="Add a note: wedding, work, holiday\u2026" autocomplete="off" value="'+esc(edit!==null?(people[0].stays[edit].note||''):'')+'">'
        +(function(){var st=edit!==null?people[0].stays[edit]:null;visSel=st?(st.priv?'me':st.close?'close':'all'):((PRIV&&PRIV.default_vis)||'all');if(visSel==='close'&&!v10)visSel='all';
          var wfH=withFriends();
          return '</div></div>'+(wfH?'<button type="button" class="lrow" data-lr="w">With<span id="lrw"></span></button><div class="lrp" id="lrpw" hidden>'+wfH+'</div>':'')+'<button type="button" class="lrow" data-lr="v">Who sees it<span id="lrv"></span></button><div class="lrp" id="lrpv" hidden><div class="whos" id="fvis">'+[['all','All friends'],['close','Only Besties'],['me','Only me']].filter(function(x){return x[0]!=='close'||v10}).map(function(x){return '<button type="button" data-v="'+x[0]+'"'+(visSel===x[0]?' class="on"':'')+'>'+x[1]+'</button>'}).join('')+'</div>'+(edit===null?'<div class="tgl"><span>Also add to Apple or Google Calendar</span><button type="button" role="switch" class="sw'+(calOn?' on':'')+'" id="fcal" aria-checked="'+calOn+'" aria-label="Also add to Apple or Google Calendar"></button></div><div class="calk" id="calk"'+(calOn?'':' hidden')+'><button type="button" data-k="apple"'+(calPref().k==='apple'?' class="on"':'')+'>Apple</button><button type="button" data-k="google"'+(calPref().k==='google'?' class="on"':'')+'>Google</button></div>':'')+'</div></div>'})()
        +'</div></div></div>'+'<div class="tcard" data-tc="v"><button type="button" class="tch"><span>Privacy</span><b id="tcv"></b></button><div class="tcb"><h3 class="tch3">Who sees it?</h3><div id="tcvb"></div></div></div><p class="err" id="err"></p>'+(edit!==null?'<button type="button" class="deltrip" id="deltrip">Delete trip</button>':'')+(edit===null?'<div class="tcbar"><button type="button" class="tcclr" id="tcclr">Clear</button>':'')+'<button type="button" class="add hd" id="save"'+(edit===null?' hidden':'')+'>'+(edit!==null?'Save changes':'Add trip')+'</button>'+(edit===null?'</div>':'')+(onbS===2&&edit===null?'<button type="button" class="ghost nn" id="onbskip">Skip for now</button>':'')+''
        +'</div>'
        ;
    }else if(sheet==='hello'){
      h+='<div class="shd"><span></span>'+(notDone()?'':'<button type="button" class="x" id="x" aria-label="Close">×</button>')+'</div>'
        /* kept short: photo, title, four fields, Start */
        +onbDots(1)+'<div class="wel wel2 welb"><div class="hd">Welcome to Overlap</div><p class="welsub">Tell your friends who you are.</p>'+welAv()+(myEmail&&!people[0].full&&people.length===1&&!people[0].stays.length?'<button type="button" class="link wsw" id="wout">Not '+esc(myEmail)+'?</button>':'')+'</div>'
        +'<div class="f wf2"><label class="tcard wfc"><span>Name</span><input id="fn" type="text" maxlength="40" placeholder="Name and surname" autocomplete="name" autocapitalize="words" value="'+esc(people[0].full||guessName())+'"></label>'+(people[0].userCol&&people[0].user?'<label class="tcard wfc"><span>Username</span><input id="fu" type="text" maxlength="20" placeholder="username" autocomplete="off" autocapitalize="none" spellcheck="false" value="'+esc(people[0].user||slug(people[0].full||guessName()))+'"></label><p class="ust" id="fus"></p>':'')+'<div class="tcard"><label class="wfc"><span>Home city</span><input id="fw" type="text" maxlength="30" placeholder="City where you live" autocomplete="off" autocapitalize="words" enterkeyhint="done"></label><div class="sug" id="wsug"></div></div><label class="tcard wfc"><span>WhatsApp</span><input id="fp" type="tel" inputmode="tel" maxlength="30" placeholder="WhatsApp number" autocomplete="tel" aria-required="true" aria-describedby="fph" value="'+esc(people[0].phone||'')+'"></label><p class="fph" id="fph">For friends to message you. Check the country code.</p>'
        +'<p class="err" id="err"></p><button type="button" class="add hd" id="savew">Start</button></div>';
    }else if(sheet==='delete'){
      h+='<div class="shd"><span></span><button type="button" class="x" id="x" aria-label="Close">\u00d7</button></div>'
        +'<div class="sure"><div class="big hd">Are you sure?</div><p>This deletes your account, your trips and your friends on Overlap. It cannot be undone.</p>'
        +'<button type="button" class="dangerbtn" id="delyes">Yes, delete my account</button><button type="button" class="ghost" id="delno">No, keep it</button></div>';
    }else if(sheet==='share'){
      /* same cards as the trip form: the label on the left, what is chosen on the right, a tap opens it */
      var osw=function(id,at,l,on){return '<button type="button" class="shr" '+(id?'id="'+id+'" ':'')+at+' role="switch" aria-checked="'+!!on+'"><span>'+l+'</span><span class="sw'+(on?' on':'')+'"></span></button>'};
      var ocd=function(k,l,v,b){var o=shoOpen===k;return '<div class="tcard'+(o?' open':'')+'"><button type="button" class="tch" data-sho="'+k+'" aria-expanded="'+o+'"><span>'+l+'</span><b>'+v+'</b></button><div class="tcb shl">'+b+'</div></div>'};
      var inc=[];if(people[0].home&&phome)inc.push('Home city');if(v10&&pgrp==='best')inc.push('Besties trips');if(pemo)inc.push('Emoji');
      h+=head('Share your plans')
        +'<div class="tcard shtx"><div class="ptxv" id="ptxv"></div><textarea class="ptx" id="ptx" readonly aria-hidden="true" tabindex="-1"></textarea></div>'
        +'<div class="tcard shlg">'+langSel('plg')+'</div>'
        +ocd('i','Include',inc.join(', ')||'Trips only',(people[0].home?osw('phm','','Home city',phome):'')
          +(v10?'<div id="pgw">'+osw('','data-pg="'+(pgrp==='best'?'all':'best')+'"','Only Besties trips',pgrp==='best')+'</div>':'')+osw('pem','','Emoji',pemo))
        +ocd('s','Save','PDF or calendar','<button type="button" class="shr" id="ppdf"><span>PDF</span><i>\u203a</i></button>'+myTripsCal())
        +'<div class="tcbar shbar"><div class="iic"><button type="button" id="copy"><span class="ib ibp">'+ICOPY+'</span><span id="copyl">Copy</span></button>'
        +'<button type="button" id="nwa"><span class="ib ibw">'+WA+'</span>WhatsApp</button><button type="button" id="nwas"><span class="ib ibm">'+CHAT+'</span>Messages</button>'
        +(api.canShare?'<button type="button" id="nshare"><span class="ib ibg">'+ISHARE+'</span>More</button>':'')+'</div></div>';
    }else if(sheet==='ftrip'&&selT){
      var tp=people[selT.p], sh=shared(selT), em=selT.e||emoFor(selT.p,selT.city);
      h+=head(esc(tp.n))
        +'<div class="shc"><div class="ftc">'+face(selT.p,64,false)+'<b class="hd">'+esc(selT.city)+'</b><i>'+range(selT.a,selT.b)+'</i>'+(sh?'<span class="fty">'+HEART+'You are there too</span>':'')+(selT.note?'<span class="ftn">'+esc(selT.note)+'</span>':'')+'</div>'
        +'<div class="iic"><button type="button" id="ftwa"><span class="ib ibw">'+WA+'</span>WhatsApp</button>'
        +'<button type="button" id="ftmeet"><span class="ib ibp">'+CLINK+'</span>More</button>'+'</div></div>';
    }else if(sheet==='mtg'){
      var mg=meetups.filter(function(m){return m.id===selM})[0], mo=mg?(mg.from_user===people[0].id?mg.to_user:mg.from_user):null, mk=mo?pidx(mo):-1;
      if(!mg||mk<1){h+=head('Meeting')+'<p class="empty">This meeting is no longer there.</p>'}
      else h+=head(justSent?'Invitation sent':'Meeting')
        +'<div class="shc"><div class="ftc">'+face(mk,64,false)+'<b class="hd">'+esc(people[mk].n)+' \u00b7 '+esc(mg.city)+'</b><i>'+day(mg.day)+(mg.note?' \u00b7 '+esc(mg.note):'')+'</i><span class="fty'+(mg.status==='yes'?' ok':' wait')+'">'+(mg.status==='yes'?'Confirmed':'Waiting for an answer')+'</span></div>'
        +'<div class="iic"><button type="button" id="mgchg"><span class="ib ibp"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/></svg></span>Change day</button>'
        +'<button type="button" id="mgwa"><span class="ib ibw">'+WA+'</span>WhatsApp</button><button type="button" id="mgwas"><span class="ib ibm">'+CHAT+'</span>Messages</button>'
        +'<button type="button" id="mgx"><span class="ib ibx">\u00d7</span>Cancel</button></div></div>';
    }else if(sheet==='mtgsorry'&&mSorry){
      h+=head('Meeting cancelled')+'<p class="hint">'+esc(people[mSorry.k].n)+' gets told. Want to send a quick sorry?</p>'
        +'<div class="shc"><div class="iic"><button type="button" id="msya"><span class="ib ibw">'+WA+'</span>Say sorry</button><button type="button" id="msyn"><span class="ib ibg">\u00d7</span>Not now</button></div></div>';
    }else if(sheet==='reorder'){
      var ol=shownOrder.filter(function(id){return pidx(id)>0});
      h+=head('Order your friends')+'<p class="hint" style="margin:0 2px 10px">Move up the friends you want to see first.</p><div class="ordl" id="ordl">'
        +ol.map(function(id,n){var k=pidx(id);return '<div class="ordr" data-oid="'+esc(id)+'">'+face(k,36,false)+'<b>'+esc(people[k].n)+'</b>'
          +'<button type="button" data-up="'+n+'" aria-label="Move up"'+(n===0?' disabled':'')+'><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6"/></svg></button>'
          +'<button type="button" data-dn="'+n+'" aria-label="Move down"'+(n===ol.length-1?' disabled':'')+'><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button></div>'}).join('')
        +'</div><button type="button" class="big" id="orddone" style="margin-top:14px">Done</button>'+(fOrder.length?'<button type="button" class="summore" id="ordreset" style="margin:8px auto 0;text-align:center">Back to automatic order</button>':'');
    }else if(sheet==='alerts'){
      /* which alerts reach this phone: all on to start with, each one can be switched off */
      if(alertsOff===null&&api.getAlertsOff){api.getAlertsOff(people[0].id).then(function(l){alertsOff=l||[];if(sheet==='alerts')renderSheet()},function(){alertsOff=[]})}
      var ps2=api.pushState(), off=alertsOff||[];
      h+=head('Alerts')+'<div class="f">'
        +'<div class="frow"><span class="tx">This '+DEV+'<i style="display:block;font-style:normal;font-weight:600;font-size:12.5px;color:var(--soft)">'+(ps2==='granted'?'Alerts on':'Alerts off')+'</i></span>'+(ps2==='granted'?'<button type="button" id="poff">Turn off</button>':ps2==='default'?'<button type="button" id="pon">Turn on</button>':'')+'</div>'
        +'<p class="fsl">Send me alerts for</p>'
        +ALK.map(function(k){var on=k[0]==='digest'?digestOn!==false:off.indexOf(k[0])<0;return '<div class="frow"><span class="tx">'+k[1]+'<i style="display:block;font-style:normal;font-weight:600;font-size:12.5px;color:var(--soft)">'+k[2]+'</i></span><button type="button" role="switch" class="sw'+(on?' on':'')+'" data-ak="'+k[0]+'" aria-checked="'+on+'" aria-label="'+k[1]+'"></button></div>'}).join('')
        +'<p class="hint" style="margin-top:10px">Everything also stays in the bell at the top, even when its alert is off.</p></div>';
    }else if(sheet==='year'){
      h+=yearView();
    }else if(sheet==='meet'){
      var fm=people[meetF], days=[], dd=meetA<T?T:meetA, mr=meetR(), mk=meetF+'|'+meetC+'|'+meetA+'|'+meetB;
      if(mk!==meetK){meetK=mk;mEdited=false}
      /* the day you tapped is always among the seven shown */
      if(meetD&&meetD>addDays(dd,6))dd=addDays(meetD,-3);
      for(var q=0;q<7&&dd<=meetB;q++){days.push(dd);dd=addDays(dd,1)}
      /* one sheet: the overlap, a day and what (both optional), the text that follows them, then where to send it */
      var fn1=esc(fm.n.split(' ')[0]),own=selP===meetF&&tab==='cal',whoI='<span><b>'+esc(meetC||fm.n)+(meetPlain?(stayAt(meetF,meetA)?', '+range(meetA,meetB):''):mr?', '+range(mr.a,mr.b):'')+'</b><i>'+(meetPlain?(stayAt(meetF,meetA)?fn1+' is there':'At home'):mr?'You are both there':'Pick a day, if you like')+'</i></span>';
      h+=head(meetPlain?'Message '+fn1:'Meet '+fn1+'?')
        +(own?'<div class="mwho">'+face(meetF,40,false)+whoI+'</div>':'<button type="button" class="mwho mwhob" id="mwhob" aria-label="See '+fn1+'\u2019s calendar">'+face(meetF,40,false)+whoI+'<em class="mcal">Calendar \u203a</em></button>')
        +(meetPlain?'':'<div class="f mt"><div class="mchips" id="mdays">'+days.map(function(x){var p=parts(x);return '<button type="button" data-md="'+x+'"'+(x===meetD?' class="on"':'')+'><small>'+DW[(new Date(p.y,p.m,p.d).getDay()+6)%7].slice(0,3)+'</small>'+p.d+'</button>'}).join('')+'</div>'
        +'<div class="mwhat" id="mwhat"><button type="button" data-mw="-1"'+(meetW<0?' class="on"':'')+'>General</button>'+MWHAT.map(function(w,i){if(['Coffee','Lunch','Drinks','Dinner'].indexOf(w[1])<0)return '';return '<button type="button" data-mw="'+i+'"'+(i===meetW?' class="on"':'')+'>'+w[1]+'</button>'}).join('')+'</div></div>')
        +'<div class="mbubw"><textarea class="mbub" id="mbub" rows="4" maxlength="600" aria-label="Message">'+esc(meetText())+'</textarea></div>'
        +'<div class="mbar2">'+langSel('mlg')+'</div>'
        +'<div class="msgr"><button type="button" id="mwa"><i class="mwa">'+WA+'</i>WhatsApp</button><button type="button" id="msms"><i class="msms">'+CHAT+'</i>Messages</button>'+(api.canShare?'<button type="button" id="mmore"><i>'+MOREI+'</i>More</button>':'<button type="button" id="mcopy"><i>'+COPYI+'</i>Copy</button>')+''+(meetPlain&&meetC&&stayAt(meetF,meetA)?'<button type="button" id="mtoo"><i class="mtoo"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></i>Me too</button>':'')+'</div>';
    }else if(sheet==='filter'){
      /* a full page to pick one friend or one city. All friends and Just me are the two buttons above the calendar, so not here too */
      h+=head('Whose calendar?');
      /* design A: search, friends as small faces in alphabetical order, your next cities, then All cities */
      h+='<label class="ivsrch fsrch"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="5" stroke="currentColor" stroke-width="2" fill="none"/><path d="M11 11l3 3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><input id="fq" type="search" placeholder="Search a friend or a city" autocomplete="off" aria-label="Search a friend or a city"></label>';
      if(people.length>1){
        var nx={};overlaps(true).forEach(function(r){if(r.b>=T&&(!nx[r.p]||r.a<nx[r.p]))nx[r.p]=r.a});
        var fo=[];for(var pf=1;pf<people.length;pf++)fo.push(pf);
        /* alphabetical, so a friend is always in the same place */
        fo.sort(function(x,y){return people[x].n.localeCompare(people[y].n,undefined,{sensitivity:'base'})});
        var FMAX=17;
        h+='<p class="fsl">A friend</p><div class="fchips favs" id="favs">'+fo.map(function(pf,k){return '<button type="button" class="fchip fav'+(pf===selP?' on':'')+(k>=FMAX&&fo.length>FMAX+1?' fmore':'')+'" data-p="'+pf+'" data-n="'+esc(people[pf].n.toLowerCase())+'"><span class="fava">'+face(pf,38,false)+'</span><b>'+esc(people[pf].n.split(' ')[0])+'</b></button>'}).join('')
          +(fo.length>FMAX+1?'<button type="button" class="fav fallb" id="fallf"><span class="fava">+'+(fo.length-FMAX)+'</span><b>All</b></button>':'')+'</div>';
      }
      /* then a city: the ones you are going to first, the rest one tap away. Who is there on your trips is on Overlaps, not here */
      var seenC={},cl=(people[0].stays||[]).filter(function(x){return x.b>=T}).sort(function(x,y){return x.a<y.a?-1:x.a>y.a?1:0}).map(function(x){return x.city}).concat(cities()).filter(function(c){var k=c.toLowerCase();if(seenC[k])return false;seenC[k]=1;return true}),CMAX=12;
      if(cl.length)h+='<p class="fsl">A city</p><div class="fchips fcty" id="fcty">'+cl.map(function(c,k){return '<button type="button" class="fchip'+(c===selC?' on':'')+(k>=CMAX&&cl.length>CMAX+1&&c!==selC?' fmore':'')+'" data-c="'+esc(c)+'" data-n="'+esc(c.toLowerCase())+'">'+esc(c)+'</button>'}).join('')
        +(cl.length>CMAX+1?'<button type="button" class="fchip fcall" id="fallc">All cities</button>':'')+'</div>';
      if(people.length>1||cl.length)h+='<p class="empty" id="fnone" hidden>No friend or city with that name.</p>';
      var hidL=allF.filter(function(f){return CALH[f.id]&&!MUTE[f.id]});
      if(hidL.length)h+='<button type="button" class="fhid" id="fhid"><span class="fhm">'+hidL.slice(0,3).map(function(f){return initials(f,18)}).join('')+'</span><span class="fht">'+hidL.length+' hidden from your calendar</span><b>Show</b></button>';
    }else if(sheet==='about'){
      h+=head('About Overlap')
        +'<div class="about"><div class="wel">'+document.querySelector('.brand svg').outerHTML+'</div>'
        +'<p><b>Overlap shows when you and your friends are in the same place.</b></p>'
        +'<p>Add where you\u2019ll be: your home city, and the trips you plan. Your friends do the same.</p>'
        +'<p>When two of you are in the same city on the same days, or close by, Overlap tells you. Then you can send a message and meet.</p>'
        +'<p>Only friends you accept see your plans. Trips marked Private are only for you.</p>'
        +'<p class="hint">Made with love by Bianca.</p><p class="hint"><a href="/privacy.html" data-ext="1" target="_blank" rel="noopener">Privacy</a> \u00b7 <a href="/terms.html" data-ext="1" target="_blank" rel="noopener">Terms</a> \u00b7 <a href="/support.html" data-ext="1" target="_blank" rel="noopener">Help and contact</a></p></div>';
    }else if(sheet==='invite'){
      /* Invite friends (design 1): the pins, contacts not on Overlap yet each with Send, then WhatsApp, Messages and Share */
      h+=head('Invite friends')
        +'<div class="ivbar ivtopbar"><button type="button" id="iwa"><span class="ivb ivw">'+WA+'</span>WhatsApp</button><button type="button" id="iwas"><span class="ivb ivm">'+CHAT+'</span>Messages</button><button type="button" id="ishare"><span class="ivb ivs">'+ISHARE+'</span>Share</button><button type="button" id="icopy"><span class="ivb ivc">'+ICOPY+'</span>Copy link</button></div>'
        +(myShort()?'<p class="ivcode">Your invite code <b>'+esc(myShort())+'</b><small>Your link already lets friends in. The code is only a backup.</small></p>':'')
        +(api.contactNamesSupported?'<div class="ivonl" id="ivonl">'+onovRows()+'</div>':'')
        +(api.contactNamesSupported?'<button type="button" class="dothb'+(ivOpen?' on':'')+'" id="ivtog" aria-expanded="'+ivOpen+'"><span>From your contacts</span><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>'+'<label class="ivsrch" id="ivsl"'+(ivOpen?'':' hidden')+'><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="5" stroke="currentColor" stroke-width="2" fill="none"/><path d="M11 11l3 3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><input id="ivq" type="search" placeholder="Search contacts" autocomplete="off" aria-label="Search contacts"></label>'+'<div class="ivlist" id="ivlist"'+(ivOpen?'':' hidden')+'>'+ivRows()+'</div>':'')
        /* People you may know stays on the Friends page only */
        ;
    }else if(sheet==='friend'&&fMore){
      /* settings of one friend, kept out of the main card */
      var fr=people[selF];
      h+=head(esc(fr.n.split(' ')[0]))
        +(v10?'<button type="button" class="fset" id="fgrp"><span>Group</span><i>'+GRPN[grpOf(fr.id)]+' \u203a</i></button>':'')
        +'<button type="button" class="priv'+(MUTE[fr.id]?'':' on')+'" id="fmute"><span class="sw"></span><span class="pl"><b>Show on my calendar</b><i>Off: '+esc(fr.n.split(' ')[0])+' still sees your plans</i></span></button>'
        +'<button type="button" class="priv'+(hidIds.indexOf(fr.id)>=0?'':' on')+'" id="fhide"><span class="sw"></span><span class="pl"><b>Sees your plans</b><i>Turn off and they can’t see you</i></span></button>'
        +'<button type="button" class="link delsm" id="unf">Remove friend</button>'
        +'<div class="brow"><button type="button" class="linkb" id="fblock">Block</button><button type="button" class="linkb" id="frep">Report</button></div>'
        +'<div class="repbox" id="repbox" hidden><label for="repwhy">What happened? (optional)</label><textarea id="repwhy" maxlength="500" rows="3"></textarea><p class="hint">We look at every report. Reporting also blocks them.</p><button type="button" class="ghost danger" id="repsend">Send report and block</button></div>'
        ;
    }else if(sheet==='friend'){
      /* one friend: where they will be, and a quick way to meet */
      var fr=people[selF], ft=UP.filter(function(u){return u.p===selF&&u.b>=T}).slice(0,4);
      h+='<div class="shd"><div class="hd"></div><button type="button" class="x" id="x" aria-label="Close">×</button></div>'
        +'<div class="fhero">'+face(selF,84,false)+'<b>'+esc(fr.n.split(' ')[0])+'</b><i>'+esc(status(selF,true))+'</i></div>'
        +'<div class="facts"><button type="button" id="fmsg"><span class="ib fa1">'+WA+'</span>WhatsApp</button>'
        +(v10?'<button type="button" id="fmeet"><span class="ib fa2">'+CLINK+'</span>More</button>':'')
        +'<button type="button" id="fsee"><span class="ib fa3"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/></svg></span>Calendar</button></div>'
        +(ft.length?'<div class="ftl">'+ft.map(function(u){var w=shared(u);return '<button type="button" data-fft="'+UP.indexOf(u)+'"'+(w?' class="hit"':'')+'>'+(w?TOGS:'')+'<b>'+esc(u.city)+'</b><i>'+range(u.a<T?T:u.a,u.b)+'</i></button>'}).join('')+'</div>':fr.phone?'<button type="button" class="summore" id="fask">Ask for plans</button>':'')
        +'<div id="fof"></div>'
        +'<button type="button" class="fset" id="fmore"><span>Group, privacy and more</span><i>›</i></button>';
    }else if(sheet==='fof'){
      h+=head(esc(fofName)+'\u2019s friends')+'<div class="fofl">'+fofList.map(function(x){return '<div class="pcard">'+fofAv(x,40)+'<span class="tx"><b>'+esc(x.name||'')+'</b><i>'+esc(x.home||'')+(x.common>0?' \u00b7 '+x.common+' in common':'')+'</i></span>'+fofBtn(x)+'</div>'}).join('')+'</div>';
    }else if(sheet==='start'){
      h+=head('Let\u2019s see when you\u2019ll meet your friends')+'<p class="hint">Three quick steps. Skip any of them.</p><div class="stl">'
        +'<button type="button" data-st="cal"><span class="stn">1</span><span class="tx"><b>'+'Add your next trip'+'</b><i>'+'Where you\u2019ll be, and when'+'</i></span></button>'
        +(api.contactsSupported?'<button type="button" data-st="con"><span class="stn">2</span><span class="tx"><b>Friends already on Overlap</b><i>Numbers are checked, never saved</i></span></button>':'')
        +'<button type="button" data-st="inv"><span class="stn">'+(api.contactsSupported?3:2)+'</span><span class="tx"><b>Invite a friend on WhatsApp</b><i>Overlaps need two</i></span></button></div>'
        +'<button type="button" class="ghost nn" id="stlater">Later</button>';
    }else if(sheet==='grp'){
      var gi=pidx(gPick),gc=grpOf(gPick);
      h+=head(gi>0?esc(people[gi].n.split(' ')[0]):'Group')+'<div class="gpk">'
        +[['friends','Sees your trips for all friends'],['best','Sees every trip, also the ones for Only Besties']].map(function(o){return '<button type="button" data-gset="'+o[0]+'"'+(gc===o[0]?' class="on"':'')+'><b>'+GRPN[o[0]]+'</b><i>'+o[1]+'</i></button>'}).join('')+'<button type="button" class="goff" data-goff="1"><b>Switch off</b><i>You don\u2019t see each other, still friends</i></button></div>';
    }else if(sheet==='install'){
      h+=head('Add Overlap to your Home Screen')+installSteps()
        +'<p class="hint" style="margin-top:8px">Then open Overlap from its icon. Alerts only work from there.</p>'
        +'<button type="button" class="add hd" id="ok">Got it</button>';
    }else if(sheet==='more'){
      var ps=api.pushState();
      var alv=ps==='granted'?'On':ps==='denied'?(DEV==='phone'?'Blocked in phone settings':'Blocked in browser settings'):ps==='install'?'Add to Home Screen first':ps==='unsupported'?'In the iPhone app':'Off',alid=ps==='granted'?'pchoose':ps==='default'?'pon':ps==='install'?'phow':'';
      var LK='<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
      h+=head('More settings')+'<div class="f mset">'
        +'<p class="sgl">Calendar</p><div class="sgrp">'+'<button type="button" class="srow" id="holrow"><span class="stx">Public holidays</span><i>'+(function(){var l=holSel();return l.length?HOLC.filter(function(x){return l.indexOf(x[0])>=0}).map(function(x){return x[1]}).join(', '):'None'})()+'</i><b>\u203a</b></button></div>'
        +'<p class="sgl">Alerts</p><div class="sgrp">'+(alid?'<button type="button" class="srow" id="'+alid+'"><span class="stx">Alerts</span><i>'+alv+'</i><b>\u203a</b></button>':'<div class="srow"><span class="stx">Alerts</span><i>'+alv+'</i></div>')+'</div>'
        +'<p class="sgl">Privacy</p><div class="sgrp">'
        +PVKEYS.map(function(k){var d=PVDEF[k],v=pvVal(k);return '<button type="button" class="srow" data-pvo="'+k+'"><span class="stx">'+d.t+'</span><i>'+(k==='contacts_sync'?cLabel():d.o.filter(function(x){return x[0]===v})[0][1])+'</i><b>\u203a</b></button>'}).join('')
        +'</div><p class="snote snb">Your trips are only ever seen by friends you accept.</p>'
        +'<div class="sgrp"><button type="button" class="srow urow" id="newinv"><span class="stx">Reset invite link<small>Only if a link was shared by mistake</small></span></button></div>'
        +'<div id="blkbox"></div><div id="usebox"></div>'
        +'</div>';
    }else if(sheet==='pv'){
      var d=PVDEF[pvKey],cv=pvVal(pvKey),CK2='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L20 7"/></svg>';
      /* contacts: never ticked as On while the phone has not given access; a line says what is missing */
      var cw='';if(pvKey==='contacts_sync'&&cv&&!cOn()){cv=null;cw='<p class="snote snb"><b>'+(!api.contactsSupported?'This works in the iPhone app.':cPerm()==='denied'?'Overlap can\u2019t see your contacts. Allow it in iPhone Settings, Overlap, Contacts.':'Not on yet: tap On and allow your contacts.')+'</b></p>'}
      h+=head(d.t)+'<div class="f mset"><p class="snote snb" style="margin-top:0">'+d.n+'</p>'+cw+'<div class="sgrp" id="pvl">'
        +d.o.filter(function(x){return x[0]!=='close'||v10}).map(function(x,i){return '<button type="button" class="srow urow hrow'+(x[0]===cv?' on':'')+'" data-pvi="'+d.o.indexOf(x)+'"><span class="stx">'+x[1]+'<small>'+x[2]+'</small></span><span class="hck2">'+CK2+'</span></button>'}).join('')+'</div></div>';
    }else if(sheet==='hol'){
      /* public holidays: every country as a row, tap to tick; the chosen ones on top */
      var hs=holSel(),CK='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L20 7"/></svg>';
      h+=head('Public holidays')+'<div class="f mset"><p class="sgl" style="margin-top:4px">Also show</p><div class="sgrp"><button type="button" class="srow urow hrow'+(saintsOn()?' on':'')+'" id="sntb"><span class="stx">Saint of the day<small>Under the date when you tap a day</small></span><span class="hck2">'+CK+'</span></button></div>'
        +'<p class="sgl">Countries</p><p class="snote snb" style="margin-top:0">Shown in the weekend colour on your calendar. Tap a day to see the name.</p><div class="sgrp" id="holl">'
        +HOLC.slice().sort(function(a,b){return (hs.indexOf(b[0])>=0)-(hs.indexOf(a[0])>=0)}).map(function(x){var on=hs.indexOf(x[0])>=0;return '<button type="button" class="srow hrow'+(on?' on':'')+'" data-hol="'+x[0]+'"><span class="stx">'+x[1]+'</span><span class="hck2">'+CK+'</span></button>'}).join('')+'</div></div>';
    }else if(sheet==='pinv'){
      var me2=people[0],pl=[];guests.forEach(function(g){var k=pidx(g.to_user),st=null;me2.stays.forEach(function(x){if(x.id===g.trip_id)st=x});if(k<1||!st)return;pl.push({k:k,s:st,t:g.status})});
      pl.sort(function(a,b){return a.s.a<b.s.a?1:-1});
      h+=head('History')+(pl.length?'<p class="hint">Friends you invited to your trips, newest first.</p>'+pl.map(function(x){return '<div class="row">'+face(x.k,36,false)+'<span class="tx"><b>'+esc(people[x.k].n)+' \u00b7 '+esc(x.s.city)+'</b><i>'+range(x.s.a,x.s.b)+' \u00b7 '+(x.t==='accepted'?'Joined':x.t==='declined'?'Not now':x.s.b<T?'No answer':'Waiting')+'</i></span></div>'}).join(''):'<p class="empty">No invitations yet. Invite friends when you add a trip.</p>')
        +'<button type="button" class="ghost" id="pinvback">Back to settings</button>';
    }else if(sheet==='home'){
      var ps=api.pushState();
      h+=head('Your settings')
        +(!setEdit
          /* at a glance: photo, name with @username, city and number; one small Edit */
          ?'<div class="pcard"><label class="avbig avpick avtap" aria-label="'+(people[0].av?'Change photo':'Add a photo')+'">'+face(0,64,false)+(people[0].av?'':'<span class="avplus">+</span>')+'<input class="avin" type="file" accept="image/*" hidden></label><div class="pinfo"><b>'+esc(me.full||'Your name')+'</b>'+(me.user?'<span class="pun">@'+esc(me.user)+'</span>':'')
            +'<i>\ud83d\udccd '+esc(me.home||'Where you live')+'</i>'+(me.phone?'<i>WhatsApp '+esc(me.phone)+'</i>':'')+'</div><button type="button" class="pedit" id="edith">Edit</button></div>'
            +palPicker()
          :'<div class="avrow"><label class="avbig avpick avtap" aria-label="Change photo">'+face(0,72,false)+'<input class="avin" type="file" accept="image/*" hidden></label><div class="avbtns"><label class="ghost avpick">'+(people[0].av?'Change photo':'Add a photo')+'<input id="avin" type="file" accept="image/*" hidden></label>'+'<span class="avnote" id="avnote">'+photoSeen()+'</span>'+(people[0].av?'<button type="button" class="linkb" id="avrm">Remove photo</button>':'')+'</div></div>'
          +'<div class="f" id="setf"><label for="fn">Your name</label><input id="fn" type="text" maxlength="40" placeholder="Bianca" autocomplete="given-name" autocapitalize="words" value="'+esc(me.full||'')+'">'
        +'<label for="fu">Username</label><div class="ufield"><span>@</span><input id="fu" type="text" maxlength="20" placeholder="bianca" autocomplete="off" autocapitalize="none" spellcheck="false" value="'+esc(me.user||'')+'"></div><p class="ust" id="fus"></p>'
        +'<label for="fp">WhatsApp number</label><input id="fp" type="tel" inputmode="tel" maxlength="20" placeholder="+41 79 123 45 67" autocomplete="tel" value="'+esc(me.phone||'')+'"><label for="fh">Where you live</label><input id="fh" type="text" maxlength="30" placeholder="Zurich" autocomplete="off" autocapitalize="words" value="'+esc(me.home)+'"><div class="sug" id="hsug"></div>'
        +'<p class="hint" style="margin-top:8px">You show up here every day. Add a trip whenever you travel and it takes over for those days.</p>'
        +'<p class="err" id="err"></p>'+'<button type="button" class="add hd" id="saveh">Save</button>'+'</div>')
        +(setEdit?'':'<div class="sep"></div>'
        +'<div class="sgrp">'
        +'<button type="button" class="srow" id="binb"><span class="sic">'+SIC.trash+'</span><span class="stx">Deleted trips</span>'+(binList().length?'<i>'+binList().length+'</i>':'')+'<b>\u203a</b></button>'
        +'<button type="button" class="srow" id="hidfb"><span class="sic">'+SIC.eye+'</span><span class="stx">Hidden friends</span><b>\u203a</b></button>'
        +'<button type="button" class="srow" id="pinvb"><span class="sic">'+SIC.clock+'</span><span class="stx">History</span><i>Past invitations</i><b>\u203a</b></button>'
        +'<button type="button" class="srow" id="moreb"><span class="sic">'+SIC.more+'</span><span class="stx">More settings</span><i>Holidays, alerts, privacy</i><b>\u203a</b></button>'
        +'<a class="srow" href="/support.html" data-ext="1" target="_blank" rel="noopener"><span class="sic">'+SIC.help+'</span><span class="stx">Help and contact</span><b>\u203a</b></a>'
        +'<button type="button" class="srow" id="aboutb"><span class="sic">'+SIC.info+'</span><span class="stx">About Overlap</span><b>\u203a</b></button>'
        +'</div>'
        +'<div class="sgrp"><button type="button" class="srow sout" id="out"><span class="sic">'+SIC.out+'</span><span class="stx">Sign out</span></button></div>'
        +'<button type="button" class="link delsm" id="delme">Delete my account</button>'
        +'<p class="hint" style="text-align:center"><a href="/privacy.html" data-ext="1" target="_blank" rel="noopener">Privacy</a> \u00b7 <a href="/terms.html" data-ext="1" target="_blank" rel="noopener">Terms</a>'+'</p>'+'<p class="ver">Version '+(function(){var b=Number(__BUILD__);if(!b)return 'dev';var t=new Date(b);return t.getDate()+' '+MN[t.getMonth()].slice(0,3)+' '+('0'+t.getHours()).slice(-2)+':'+('0'+t.getMinutes()).slice(-2)})()+(api.native?' \u00b7 iPhone app':' \u00b7 web')+'</p>');
    }else{
      if(!me.stays[trip]){sheet=null;renderSheet();return}
      openEdit(trip);return;
    }
    el.innerHTML=h+'</div>';el.classList.toggle('trip',sheet==='add'||sheet==='share');el.classList.toggle('full',sheet==='filter'||sheet==='hello'||onbS===2&&sheet==='add'||onbS===4&&sheet==='invite');el.classList.toggle('onbf',sheet==='hello');el.classList.toggle('onbi',sheet==='invreq'||sheet==='wacheck');
    if(sHist.length){var shd=el.querySelector('.shd');if(shd){shd.insertAdjacentHTML('afterbegin','<button type="button" class="bk" id="bk" aria-label="Back"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>');$('bk').onclick=function(){tap();goBack()}}}
    if($('x'))$('x').onclick=function(){if(sheet==='add')try{sessionStorage.removeItem('ov-say')}catch(e){}close()};
    if($('tmore'))$('tmore').onclick=function(e){e.stopPropagation();var m=$('tmenu'),o=m.hidden;m.hidden=!o;this.setAttribute('aria-expanded',String(o));tap()};
    if(!el._tm){el._tm=1;el.addEventListener('click',function(e){var m=$('tmenu');if(m&&!m.hidden&&!e.target.closest('#tmenu,#tmore'))m.hidden=true})}
    /* remove the trip straight from the day, with Undo */
    if(sheet==='day'&&$('dconf'))$('dconf').onclick=function(){var s=stayAt(0,selD);if(!s)return;tap();s.maybe=false;if(s.id)keep(api.updateTrip(s.id,s));index();close();renderAll();toast(s.city+' confirmed')};
    if(sheet==='day'&&$('dtrip'))$('dtrip').onclick=function(){var s=stayAt(0,selD);if(!s)return;var i=people[0].stays.indexOf(s);people[0].stays.splice(i,1);binAdd(s);if(s.id)keep(api.deleteTrip(s.id));index();close();renderAll();
      undoToast('Trip removed',function(){binUndo(s);var cp={city:s.city,a:s.a,b:s.b,e:s.e,note:s.note,priv:s.priv,close:s.close,nowork:s.nowork,maybe:s.maybe};addMine(cp);index();renderAll()})};
    if(sheet==='day'&&$('dedit'))$('dedit').onclick=function(){$('mine').click()};
    /* invite to this trip: open the trip with the With list already open */
    if(sheet==='day')document.querySelectorAll('#sheet [data-dinv]').forEach(function(el){el.onclick=function(e){e.stopPropagation();dInv()}});
    function dInv(){tap();$('mine').click();setTimeout(function(){var w=document.querySelector('#sheet [data-lr="w"]');if(!w)return;var sm=document.querySelector('#sheet .sumchg,#sumchg');if(w.offsetParent===null&&sm)sm.click();if(!w.classList.contains('open'))w.click();try{w.scrollIntoView({behavior:'smooth',block:'start'})}catch(e){}},120)}
    if(sheet==='day')document.querySelectorAll('#sheet [data-myt]').forEach(function(b){b.onclick=function(){tap();openEdit(+b.getAttribute('data-myt'))}});
    if(sheet==='day'&&$('mine'))$('mine').onclick=function(){
      
      var s=stayAt(0,selD);
      if(s){openEdit(people[0].stays.indexOf(s));return}
      openAdd(selD);
    };
    if(sheet==='day'&&$('addday'))$('addday').onclick=function(){tap();openAdd(selD)};
    if(sheet==='mineday'){
      $('trip1').onclick=function(){openAdd(selD)};
      $('home1').onclick=function(){sheet='home';renderSheet()};
    }
    if(sheet==='add'){
      if(edit!==null&&me.stays[edit])$('fc').value=me.stays[edit].city;
      /* a new trip starts with the city you travel to most; tap the field and type to change it */
      else if(edit===null&&!trip){var cnt={},top='';me.stays.forEach(function(x){if(x.city&&x.city!==me.home)cnt[x.city]=(cnt[x.city]||0)+1});for(var c in cnt)if(!top||cnt[c]>cnt[top])top=c;
        /* the city starts empty (a guessed city looked already chosen); the most used ones are offered as chips */ void top}
      $('save').onclick=saveTrip;renderPick();tcSetup();if($('onbskip'))$('onbskip').onclick=function(){tap();log('onb_skip',2);sheet=null;renderSheet()};
      /* a message from saving (a clash, a missing day) shows right above the button, never under it */
      try{new MutationObserver(function(){if($('err')&&$('err').textContent){var sh=$('err').closest('.sheet');if(sh)sh.scrollTo({top:sh.scrollHeight,behavior:'smooth'})}}).observe($('err'),{childList:true,characterData:true,subtree:true})}catch(e){}
      if($('say')){var sayR=null,sayT=null;
        /* what the sentence set is remembered, so typing something else takes it back */
        var sayGot={with:[],vis:false,note:''};
        var setVis=function(v){visSel=v;[].forEach.call($('fvis').children,function(x){x.classList.toggle('on',x.getAttribute('data-v')===v)})};
        var sayFill=function(){var nb=$('fnote');
          if(sayR.note){if(nb&&(!nb.value||nb.value===sayGot.note))nb.value=sayR.note;sayGot.note=sayR.note}
          else if(sayGot.note){if(nb&&nb.value===sayGot.note)nb.value='';sayGot.note=''}
          if(sayR.vis&&$('fvis').querySelector('[data-v="'+sayR.vis+'"]')){setVis(sayR.vis);sayGot.vis=true}else if(sayGot.vis){setVis('all');sayGot.vis=false}
          sayGot.with.forEach(function(id){if((sayR.with||[]).indexOf(id)<0){var k=wfSel.indexOf(id);if(k>=0)wfSel.splice(k,1);var b=document.querySelector('[data-wf="'+id+'"]');if(b)b.classList.remove('on')}});
          sayGot.with=[];
          (sayR.with||[]).forEach(function(id){var b=document.querySelector('[data-wf="'+id+'"]');if(b&&!b.disabled){if(wfSel.indexOf(id)<0)wfSel.push(id);b.classList.add('on');sayGot.with.push(id)}})};
        window.__sayVis=function(){sayGot.vis=false;var x=$('sayvis');if(x)x.textContent={all:'All friends',close:'Only Besties',me:'Only me'}[visSel]||'All friends'};
        var sayTop=function(){var sh=$('sheet');if(sh){sh.scrollTop=0;setTimeout(function(){sh.scrollTop=0},350)}};
        var sayFull=false;
        /* Or just say it: the box opens under the calendar, ready to type or speak */
        /* tapping it puts the box at the top on its own (no jump): the calendar comes back once the trip is understood, or with Choose dates */
        var sayMode=function(on){var f=$('sayw').parentNode;f.classList.toggle('saying',on);$('sayw').classList.toggle('sayc',!on);var sh=$('sheet');if(sh)sh.scrollTop=0;if(on)try{$('say').focus({preventScroll:true})}catch(e){}if(on&&api.isIOS&&shotOn())kbCue()};
        /* the pink mic and its language are gone: the keyboard's mic does it, in the keyboard's language */
        var kbOn=api.isIOS&&shotOn();if(kbOn){$('sayw').classList.add('kbm')}
        if($('saypill'))$('saypill').onclick=function(){tap();sayMode(true)};
        if($('saybk'))$('saybk').onclick=function(){tap();sayMode(false)};
        var fOpen=function(){if(!$('fbody').hidden)return;$('fbody').hidden=false;$('save').hidden=false;if($('topsave'))$('topsave').hidden=false;$('sayman').hidden=true;sayTop()};
        /* fill it in yourself: the sentence box goes away, the form opens; it reacts on touch down, before the keyboard closes and moves the button */
        var manOpen=function(e){if(e){e.preventDefault();e.stopPropagation()}if(!$('fbody').hidden)return;tap();var sw=$('sayw');if(sw)sw.hidden=true;var sr=$('sayres');if(sr)sr.hidden=true;fOpen();var h=document.querySelector('#sheet .shd .hd');if(h)h.textContent='New trip';if(ra&&rb)setTimeout(function(){try{$('fc').focus()}catch(x){}},30)};
        $('sayman').addEventListener('pointerdown',manOpen);$('sayman').addEventListener('touchstart',manOpen,{passive:false});$('sayman').onclick=function(e){manOpen(e)};
        /* not everyone wants to speak or type: the calendar and the place show right under the box, with no keyboard at the start */
        if(addMan){addMan=false;manOpen()}else fOpen();
        var sayShow=function(keep){var v=$('say').value.trim(),box=$('sayres');if(!keep){sayR=v?sayPlus(v,T):null;if(sayR)sayR.city=sayCity(sayR.city)}
          if(!sayR){box.innerHTML='<p class="sayl sayno">To dictate, tap the mic and say where and when, like \u201cVenice 12 to 15 Dec\u201d</p>';return}
          if(!sayR.ask){var sf=$('sayw')&&$('sayw').parentNode;if(sf)sf.classList.remove('saying');fOpen();if(!sayFull)$('fbody').classList.add('saydone');sayFill();$('fc').value=sayR.city;try{$('fc').dispatchEvent(new Event('input'))}catch(e){}ra=sayR.a;rb=sayR.b;var p1=parts(ra);ry=p1.y;rm=p1.m;renderPick()}
          var n=Math.round((new Date(sayR.b+'T12:00:00')-new Date(sayR.a+'T12:00:00'))/864e5)+1;
          var wn=sayR.withN||[],vl={all:'All friends',close:'Only Besties',me:'Only me'}[visSel]||'All friends';
          box.innerHTML=sayR.ask?'<div class="saycard"><p class="sayq">'+esc(sayR.city)+', '+rangeY(sayR.a,sayR.b)+'?</p><div class="sayb"><button type="button" class="sayok" id="sayyes">Yes</button><button type="button" id="saychg">Change dates</button></div></div>'
            :sayFull?'':'<div class="sumc"><button type="button" class="sumx" id="sumchg">Change</button><b>'+esc(sayR.city)+'</b><span>'+rangeY(sayR.a,sayR.b)+' \u00b7 '+n+(n===1?' day':' days')+' \u00b7 <em id="sayvis">'+vl+'</em>'+(wn.length&&visSel!=='me'?' \u00b7 with '+esc(wn.join(', ')):'')+(sayR.note?' \u00b7 '+esc(sayR.note):'')+'</span></div>'+($('fbody').classList.contains('saymore')?'':'<button type="button" class="summore" id="summore">+ Note, friends, who sees it</button>');
          if($('sumchg'))$('sumchg').onclick=function(){tap();sayFull=true;$('fbody').classList.remove('saydone','saymore');sayShow(true)};
          if($('summore'))$('summore').onclick=function(){tap();$('fbody').classList.add('saymore');this.remove()};
          if($('sayyes'))$('sayyes').onclick=function(){sayR.ask=false;tap();fOpen();sayShow(true)};
          if($('sayok'))$('sayok').onclick=function(){tap();$('fc').value=sayR.city;if(sayR.note&&$('fnote'))$('fnote').value=sayR.note;ra=sayR.a;rb=sayR.b;saveTrip()};
          if($('saychg'))$('saychg').onclick=function(){tap();$('fc').value=sayR.city;if(sayR.note&&$('fnote'))$('fnote').value=sayR.note;ra=sayR.a;rb=sayR.b;var p0=parts(ra);ry=p0.y;rm=p0.m;pkHide=false;document.querySelector('.pk').hidden=false;$('chg').hidden=true;renderPick();$('err').textContent='';setTimeout(function(){document.querySelector('.pk').scrollIntoView({behavior:'smooth',block:'center'})},50)};
        };
        /* the mic: in the new iPhone app the phone listens itself; in older versions and the website, the keyboard's mic does it */
        var micOn=false,micBase='';
        var micStop=function(){micOn=false;var b=$('saymic');if(b)b.classList.remove('rec');var x=$('say');if(x&&x.value.trim()){sayShow();sayTop()}};
        window.__ovSpeech=function(d){if(!d||sheet!=='add')return;var x=$('say');if(!x)return;
          if(d.kind==='result'){x.value=(micBase?micBase+' ':'')+d.text;x.dispatchEvent(new Event('input'));if(d.final)micStop();else $('sayres').innerHTML='<p class="sayl sayno">Listening\u2026</p>'}
          else if(d.kind==='end'){if(micOn)micStop()}
          else if(d.kind==='error'){micOn=false;var b=$('saymic');if(b)b.classList.remove('rec');if(d.error==='not-allowed')toast('Allow the microphone for Overlap in iPhone Settings, Overlap.');else if(d.error!=='no-speech'&&d.error!=='aborted')toast('Could not hear you. Try again.')}};
        $('saymic').onclick=function(e){e.preventDefault();
          if(!(window.OverlapNative&&window.OverlapNative.speech&&window.ReactNativeWebView)){$('say').focus();toast('Use the mic on your keyboard \u2193');return}
          tap();if(micOn){window.ReactNativeWebView.postMessage(JSON.stringify({type:'listen-stop'}));micStop();return}
          micOn=true;micBase=$('say').value.trim();$('say').blur();this.classList.add('rec');$('sayres').innerHTML='<p class="sayl sayno">Listening\u2026 say where and when</p>';
          window.ReactNativeWebView.postMessage(JSON.stringify({type:'listen-start',lang:SAYL[sayLang()][0]}))};
        if($('saylg'))$('saylg').onclick=function(){tap();var o=Object.keys(SAYL),k=o[(o.indexOf(sayLang())+1)%o.length];lsSet('ov-saylang',k);this.textContent=k.toUpperCase();toast('Speak in '+SAYL[k][1])};
        $('saytop').onclick=function(){tap();var w=$('sayw');w.hidden=!w.hidden;if(!w.hidden){$('say').focus();toast('Tap the mic on your keyboard and say it')}};
        $('say').addEventListener('input',function(){clearTimeout(sayT);if(kbOn){var sv=this.value.trim(),sg=sv?sayPlus(sv,T):null;$('sayres').innerHTML=sg&&sg.city&&sg.a&&!sg.ask?'<button type="button" class="saylive" id="saygo"><b>'+esc(sayCity(sg.city))+'</b><span>'+rangeY(sg.a,sg.b)+'</span><em>Next</em></button>':''}else $('sayres').innerHTML=this.value.trim()?api.native?'<p class="sayl sayno">Tap \u2713 on the keyboard when you\u2019re done</p>':'<button type="button" class="add hd" id="saygo">Next</button>':'';try{sessionStorage.setItem('ov-say',JSON.stringify({v:this.value,t:Date.now()}))}catch(e){}});
        /* computers and Android: a button on screen (pointerdown, so it works before the box loses focus) */
        $('sayres').addEventListener('pointerdown',function(e){if(!e.target.closest('#saygo'))return;e.preventDefault();tap();clearTimeout(sayT);sayShow();$('say').blur()});
        $('sayres').addEventListener('click',function(e){if(e.target.closest('#saygo')){sayShow();$('say').blur()}});
        try{var dr=JSON.parse(sessionStorage.getItem('ov-say')||'null');if(dr&&dr.v&&Date.now()-dr.t<6e5){$('say').value=dr.v;setTimeout(sayShow,50)}}catch(e){}
        /* New trip fills the screen: just the box, no city suggestions (removed Dec 2026, they were confusing) */
        if(ntFull())$('sheet').classList.add('full');
        var sayGrow=function(){var x=$('say');x.style.height='auto';x.style.height=Math.min(x.scrollHeight+2,160)+'px'};$('say').addEventListener('input',sayGrow);setTimeout(sayGrow,60);
        $('say').addEventListener('blur',function(){clearTimeout(sayT);if(this.value.trim()){sayShow();sayTop()}});
        $('say').addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();clearTimeout(sayT);sayShow();this.blur()}});
      }
      if($('wfs'))$('wfs').onclick=function(){tap();var l=$('wfql');l.hidden=!l.hidden;this.classList.toggle('on',!l.hidden);if(!l.hidden)$('wfq').focus();else{$('wfq').value='';$('wfq').oninput()}};
      if($('wfq'))$('wfq').oninput=function(){var q=fold(this.value);[].forEach.call(document.querySelectorAll('.wfl [data-wn]'),function(b){b.hidden=!!q&&b.getAttribute('data-wn').indexOf(q)<0})};
      if($('wfnew'))$('wfnew').onclick=function(){var t=tripInviteText();if(api.canShare)api.shareText(t);else api.openExternal('https://wa.me/?text='+encodeURIComponent(t))};
      document.querySelectorAll('[data-wf]').forEach(function(b){b.onclick=function(){var id=b.getAttribute('data-wf'),k=wfSel.indexOf(id);if(k>=0)wfSel.splice(k,1);else wfSel.push(id);b.classList.toggle('on',k<0)}});
      if($('grp1'))$('grp1').onclick=function(){tap();planTrip=me.stays[edit];planCode=plansMap()[planTrip.id]||'';planData=null;sheet='plan';renderSheet()};
      if($('share1'))$('share1').onclick=function(){var t=oneTripText(me.stays[edit]);if(api.canShare)api.shareText(t);else api.openExternal('https://wa.me/?text='+encodeURIComponent(t))};
      $('pktd').onclick=function(){ry=n0.getFullYear();rm=n0.getMonth();renderPick()};
      $('pkp').onclick=function(){rm--;if(rm<0){rm=11;ry--}renderPick()};
      $('pkn').onclick=function(){rm++;if(rm>11){rm=0;ry++}renderPick()};
      $('pkg').onclick=function(e){
        var b=e.target.closest('button');if(!b||b.disabled)return;
        var d=b.getAttribute('data-d');
        if(!ra||rb||d<ra){ra=d;rb=null}else{rb=d}
        $('err').textContent='';renderPick();
        /* dates done: go straight to the place */
        if(rb&&edit===null&&!$('fc').value.trim())setTimeout(function(){try{$('fc').focus()}catch(x){}},150);
      };
      if($('frep'))$('frep').onclick=function(e){var b=e.target.closest('button');if(!b)return;[].forEach.call(this.children,function(x){x.classList.toggle('on',x===b)});$('rephint').hidden=b.getAttribute('data-r')==='0'};
      if($('fmaybe'))$('fmaybe').onclick=function(e){e.stopPropagation();tap();mbSel=!mbSel;this.setAttribute('aria-checked',String(mbSel));this.querySelector('.sw').classList.toggle('on',mbSel)};
      if($('fcal'))$('fcal').onclick=function(){calOn=!calOn;this.classList.toggle('on',calOn);this.setAttribute('aria-checked',String(calOn));$('calk').hidden=!calOn};
      if($('calk'))$('calk').onclick=function(e){var x=e.target.closest('[data-k]');if(!x)return;var p=calPref();p.k=x.getAttribute('data-k');calPref(p);[].forEach.call(this.children,function(y){y.classList.toggle('on',y===x)})};
      $('fvis').onclick=function(e){var b=e.target.closest('[data-v]');if(!b)return;visSel=b.getAttribute('data-v');tap();[].forEach.call(this.children,function(x){x.classList.toggle('on',x===b)});if(window.__sayVis)window.__sayVis()};
      $('chg').onclick=function(){pkHide=false;document.querySelector('.pk').hidden=false;$('chg').hidden=true};
      /* rows: tap to open, the value on the right says what is chosen */
      var lrVal=function(){if($('lrn'))$('lrn').textContent=($('fnote')&&$('fnote').value.trim())||'Add';
        if($('lrw'))$('lrw').textContent=wfSel&&wfSel.length?wfSel.length+(wfSel.length===1?' friend':' friends'):'Just me';
        if($('lrv'))$('lrv').textContent={all:'All friends',close:'Only Besties',me:'Only me'}[visSel]||'All friends';
        var ok=!!(String(($('fc')&&$('fc').value)||'').trim()&&ra&&rb);if($('topsave'))$('topsave').classList.toggle('off',!ok);if($('save'))$('save').classList.toggle('off',!ok)};
      lrVal();clearInterval(window.__lrT);window.__lrT=setInterval(function(){if(sheet==='add'&&document.querySelector('.lrows'))lrVal();else clearInterval(window.__lrT)},500);
      document.querySelectorAll('#sheet [data-lr]').forEach(function(b){b.onclick=function(){tap();var pnl=$('lrp'+b.getAttribute('data-lr'));pnl.hidden=!pnl.hidden;b.classList.toggle('open',!pnl.hidden);if(!pnl.hidden&&b.getAttribute('data-lr')==='n'){try{$('fnote').focus()}catch(e){}}}});
      if($('deltrip'))$('deltrip').onclick=function(){if($('del'))$('del').click()};
      if($('topsave'))$('topsave').onclick=function(){if(this.classList.contains('off')){var c=String(($('fc')&&$('fc').value)||'').trim();$('err').textContent=!c?'Type where you\u2019ll be.':'Tap your first and last day.';return}$('save').click()};
      /* the city suggestions show only while you type a place */
      if($('fc')&&$('sug')){var sg=$('sug');sg.classList.add('edsug');$('fc').addEventListener('focus',function(){sg.classList.add('show')});$('fc').addEventListener('blur',function(){setTimeout(function(){sg.classList.remove('show')},200)})}
      if(edit===null&&$('sug'))$('sug').classList.add('sugl');
      citySug($('fc'),$('sug'),tripCities,function(){$('err').textContent=''});
      $('fc').addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();if(!ra){try{$('fc').blur()}catch(x){}tcOpen('d')}else saveTrip()}});
    }
    if(sheet==='home'||sheet==='more'){
      if($('moreb'))$('moreb').onclick=function(){tap();sheet='more';renderSheet()};
      if($('moreback'))$('moreback').onclick=function(){sheet='home';renderSheet()};
      if($('pinvb'))$('pinvb').onclick=function(){tap();sheet='pinv';renderSheet()};
      if($('hidfb'))$('hidfb').onclick=function(){tap();sheet='muted';renderSheet()};
      if($('newinv'))$('newinv').onclick=function(){var b=this,L=b.querySelector('.stx')||b,R=b.querySelector('i');
        if(!b.dataset.sure){b.dataset.sure='1';L.textContent='Tap again to confirm';if(R)R.textContent='Old links stop working';return}
        b.disabled=true;api.newInviteCode().then(function(c){if(c)myCode=c;L.textContent='New invite link ready';if(R)R.textContent='';tap('success');toast('New invite link ready. Old links no longer work.')},function(){b.disabled=false;L.textContent='New invite link';delete b.dataset.sure;toast('Could not change it, try again.')})};
      /* only for the person who runs Overlap: who opened the app lately and who added trips */
      if(sheet==='more'&&api.adminUsage)api.adminUsage().then(function(l){var bx=$('usebox');if(!bx||!l.length)return;
        var act=l.filter(function(r){return r.days_ago!==null&&r.days_ago<=7}).length,none=l.filter(function(r){return !r.trips}).length,upc=l.filter(function(r){return r.upcoming>0}).length;
        /* the one number to watch: how many have at least one trip coming up */
        bx.innerHTML='<p class="sgl">Usage · only you see this</p><div class="usebig"><b>'+upc+' of '+l.length+'</b><span>have a trip coming up</span></div>'+(function(){var w=l.filter(function(r){return r.added_7d>0}).sort(function(x,y){return y.added_7d-x.added_7d});return '<p class="snote snb" style="margin-top:0"><b>This week:</b> '+(w.length?w.map(function(r){return esc(String(r.name||'No name').split(' ')[0])+' '+r.added_7d}).join(', ')+' added trips':'nobody added a trip')+'</p>'})()+'<p class="snote snb" style="margin-top:0">'+l.length+' people · '+act+' opened Overlap in the last 7 days · '+none+' with no trips yet</p><div class="sgrp">'
          +l.map(function(r){var d=r.days_ago===null?'never':r.days_ago===0?'today':r.days_ago===1?'yesterday':r.days_ago+' days ago';return '<div class="srow urow"><span class="stx">'+esc(r.name||'No name')+'<small>'+d+'</small></span><i>'+r.trips+(r.trips===1?' trip':' trips')+(r.added_7d?' (+'+r.added_7d+' this week)':'')+' · '+r.friends+(r.friends===1?' friend':' friends')+'</i></div>'}).join('')+'</div>'},function(){});
      /* people you blocked: listed only when there are some, each with Unblock */
      api.myBlocks().then(function(list){var bx=$('blkbox');if(!bx||!list.length)return;
        bx.innerHTML='<p class="sgl">Blocked</p><div class="sgrp">'+list.map(function(b){return '<div class="srow"><span class="stx">'+esc(b.name||'Someone')+'</span><button type="button" class="pillb" data-unb="'+esc(b.id)+'">Unblock</button></div>'}).join('')+'</div><p class="snote snb">After unblocking, add each other again from Friends.</p>';
        bx.onclick=function(e){var u=e.target.closest('[data-unb]');if(!u)return;u.disabled=true;
          api.unblockUser(u.getAttribute('data-unb')).then(function(){tap('success');toast('Unblocked');renderSheet();reload()},function(){u.disabled=false;toast('Could not unblock. Check your connection and try again.')})}});
      if($('edith'))$('edith').onclick=function(){setEdit=true;renderSheet();var f=$('fn');if(f)f.focus()};
      [].forEach.call(document.querySelectorAll('[data-pvo]'),function(b){b.onclick=function(){tap();pvKey=b.getAttribute('data-pvo');sheet='pv';renderSheet()}});

      if($('holrow'))$('holrow').onclick=function(){tap();sheet='hol';renderSheet()};
      if($('holcs'))$('holcs').onclick=function(e){if(e.target.closest('[data-holx]')){tap();holAll=true;$('holcs').innerHTML=holBtns();return}var b=e.target.closest('[data-hol]');if(!b)return;tap();var cc=b.getAttribute('data-hol'),l=holSel(),i=l.indexOf(cc);if(i>=0)l.splice(i,1);else l.push(cc);holSave(l);b.classList.toggle('on',i<0);holLoad();renderAll()};
      if($('pals'))$('pals').onclick=function(e){var b=e.target.closest('button[data-p]');if(!b)return;setPal(b.getAttribute('data-p'));[].forEach.call($('pals').querySelectorAll('[data-p]'),function(x){x.classList.toggle('on',x===b)})};
      if($('saveh')){$('saveh').onclick=saveHome;userLive();citySug($('fh'),$('hsug'),homeList,null,true)}
      if($('pon'))$('pon').onclick=function(){turnOnAlerts().then(function(){renderSheet()})};
      if($('pchoose'))$('pchoose').onclick=function(){tap();sheet='alerts';renderSheet()};
      if($('poff'))$('poff').onclick=function(){api.disablePush().then(function(){toast('Alerts off');renderAll()},function(){toast('Could not turn alerts off. Try again.')})};
      if($('phow'))$('phow').onclick=function(){sheet='install';renderSheet()};
      if($('sugg'))$('sugg').onclick=function(){var b=this,on=!suggestOn;suggestOn=on;b.classList.toggle('on',on);b.setAttribute('aria-checked',String(on));tap();
        api.setSuggestable(people[0].id,on).then(function(){toast(on?'Friends of friends can find you':'Hidden from friends of friends')},function(){suggestOn=!on;b.classList.toggle('on',!on);toast('Could not save')})};
      if($('dgst'))$('dgst').onclick=function(){var b=this,on=!digestOn;digestOn=on;b.classList.toggle('on',on);b.setAttribute('aria-checked',String(on));tap();
        api.setDigest(people[0].id,on).then(function(){toast(on?'Sunday summary on':'Sunday summary off')},function(){digestOn=!on;b.classList.toggle('on',!on);toast('Could not save')})};
      if($('delme'))$('delme').onclick=function(){sheet='delete';renderSheet()};
      if($('out'))$('out').onclick=function(){var go=function(){try{localStorage.removeItem('ov-cache')}catch(e){}location.replace('/')};api.disablePush().catch(function(){}).then(api.signOut).then(go,go)};
    }
    if(sheet==='year'){
      $('ypr').onclick=function(){yv--;renderSheet()};$('ynx').onclick=function(){yv++;renderSheet()};
      document.querySelectorAll('[data-ym]').forEach(function(b){b.onclick=function(){var a=b.getAttribute('data-ym').split('-');var y=+a[0],m=+a[1];goMonth(y,m);if(y===n0.getFullYear()&&m===n0.getMonth())top0()}});
    }
    if(sheet==='invite'){
      /* just the App Store link: almost everyone has an iPhone, so no Android link */
      var invUrl=INV_LINK&&myCode?myInvLink():api.APPSTORE, invMsg=(IM[plang]||IM.en)[0]+'\n'+invUrl+(myShort()&&!INV_LINK?'\n'+(IC[plang]||IC.en)+myShort():'');
      /* just the App Store link, nothing else */
      if($('icopy'))$('icopy').onclick=function(){tap();log('inv_copy');try{navigator.clipboard.writeText(invUrl).then(function(){toast('Link copied')},function(){toast('Could not copy')})}catch(x){toast('Could not copy')}};
      if($('ishare'))$('ishare').onclick=function(){tap();if(api.canShare)api.shareText(invMsg);else{try{navigator.clipboard.writeText(invMsg).then(function(){toast('Invite copied. Paste it in any chat')})}catch(x){}}};
      var iwaU=function(){return 'https://wa.me/?text='+encodeURIComponent(invMsg)};$('iwa').onclick=function(){api.openExternal(iwaU())};$('iwas').onclick=function(){viaSms(iwaU())};
      if($('ivon'))$('ivon').onclick=function(){tap();close();findContacts()};
      /* the contacts list stays folded until you open it or search */
      /* From your contacts opens a contacts view: the dropdown and the search box move to the top,
         the rest steps aside; the window keeps its height, so typing never moves anything */
      function ivSet(o){var sh=$('sheet');if(o&&sh&&!ivOpen)sh.style.minHeight=sh.offsetHeight+'px';ivOpen=o;var l=$('ivlist'),t=$('ivtog'),sl=$('ivsl');if(l)l.hidden=!o;if(sl)sl.hidden=!o;if(t){t.classList.toggle('on',o);t.setAttribute('aria-expanded',o)}
        if(sh){sh.classList.toggle('ivc',o);if(o)sh.scrollTop=0;else{sh.style.minHeight='';if($('ivq')){$('ivq').value='';ivQ='';if(l)l.innerHTML=ivRows()}}}}
      if($('ivtog')){$('sheet').classList.toggle('ivc',ivOpen)}
      if($('ivtog'))$('ivtog').onclick=function(){tap();ivSet(!ivOpen)};
      if($('ivq'))$('ivq').oninput=function(){ivQ=this.value;$('ivlist').innerHTML=ivRows()};
      /* the search box sits right under the title and never moves: results appear just below it,
         everything else below steps aside while you search; the bottom bar hides while typing */
      /* the window keeps its height while you search, so the box does not slide down when the list gets shorter */
      if($('ivlist'))$('ivlist').onclick=function(e){var b=e.target.closest('[data-ivs]');if(!b)return;var c=ivList[+b.getAttribute('data-ivs')];if(!c)return;tap();
        var ph=bestPhone(c.p[0]),d=ph?ph.replace(/\D/g,''):'';api.openExternal('https://wa.me/'+d+'?text='+encodeURIComponent(invMsg));log('invite_contact');
        var m=ivSent();m[c.n]=Date.now();try{localStorage.setItem('ov-ivsent',JSON.stringify(m))}catch(x){}
        b.outerHTML='<span class="ivdone">Sent</span>'};
      /* contacts are read only now, when this sheet opens (the iPhone asks the first time) */
      if(api.contactNamesSupported&&ivList===null){ivList=[];askPeople().then(function(r){
        if(!r||r.state!=='granted'){ivMsg=r&&r.state==='denied'?'To invite from your contacts, allow Contacts for Overlap in iPhone Settings.':'Could not read your contacts.';if($('ivlist'))$('ivlist').innerHTML=ivRows();return}
        var ppl=r.people||[],nums=[];ppl.forEach(function(c){nums.push.apply(nums,c.p)});
        /* Contacts syncing off: no number leaves the phone, the list just shows everyone */
        return privNow().then(function(P){return P&&P.contacts_sync!==false?api.numbersOnOverlap(nums.slice(0,10000)):[]}).then(function(on){var set={};(on||[]).forEach(function(n){set[n]=1});
          var mine=String(people[0].phone||'').replace(/\D/g,'').slice(-9),seen={};
          ivList=ppl.filter(function(c){if(seen[c.n])return false;seen[c.n]=1;return !c.p.some(function(n){return set[n]||(mine&&n.replace(/\D/g,'').slice(-9)===mine)})})
            .sort(function(x,y){return x.n.localeCompare(y.n)});
          ivMsg=ivList.length?'':'Everyone in your contacts is already on Overlap, or nobody has a number yet.';
          if($('ivlist'))$('ivlist').innerHTML=ivRows();
          if((on||[]).length)onovLoad(nums.slice(0,10000))})}).catch(function(){ivMsg='Could not read your contacts.';if($('ivlist'))$('ivlist').innerHTML=ivRows()})}
    }
    if(sheet==='friend'&&$('fmute'))$('fmute').onclick=function(){var id=people[selF].id,n=people[selF].n.split(' ')[0];tap();close();setCalH(id,true);toast(n+' is hidden from your calendar. They still see your plans')};
    if(sheet==='friend'&&$('fhide'))$('fhide').onclick=function(){var b=this,id=people[selF].id,n=people[selF].n.split(' ')[0],on=hidIds.indexOf(id)<0;tap();b.classList.toggle('on',!on);
      if(on)hidIds.push(id);else hidIds=hidIds.filter(function(x){return x!==id});renderFriends();
      api.setHidden(people[0].id,id,on).then(function(){toast(on?n+' can\u2019t see you now':n+' sees your plans again')},function(){b.classList.toggle('on',on);if(on)hidIds=hidIds.filter(function(x){return x!==id});else hidIds.push(id);renderFriends();toast('Could not save')})};
    if(sheet==='start'){document.querySelectorAll('[data-st]').forEach(function(b){b.onclick=function(){var k=b.getAttribute('data-st');tap();log('start_'+k);sheet=null;renderSheet();
        if(k==='cal')setTimeout(firstTrip,200);else if(k==='con')findContacts();else{sheet='invite';renderSheet()}}});
      $('stlater').onclick=function(){close()}}
    if(sheet==='grp')document.querySelectorAll('[data-gset]').forEach(function(b){b.onclick=function(){var g=b.getAttribute('data-gset');setGrp(gPick,g);close()}});
    if(sheet==='grp')document.querySelectorAll('[data-goff]').forEach(function(b){b.onclick=function(){var id=gPick;tap();close();setMute(id,true);toast('Switched off. You don\u2019t see each other now')}});
    if(sheet==='friend'&&$('fof')&&api.friendsOfFriend){var fid=people[selF].id,fnm=people[selF].n.split(' ')[0];
      api.friendsOfFriend(fid).then(function(list){if(!$('fof')||sheet!=='friend'||people[selF].id!==fid)return;fofList=list;fofName=fnm;if(!list.length)return;
        $('fof').innerHTML='<p class="flbl">'+esc(fnm)+'\u2019s friends you may know</p><div class="fofg">'+list.slice(0,4).map(fofTile).join('')+'</div>'
          +(list.length>4?'<button type="button" class="fofall" id="fofall">See all '+list.length+'</button>':'');
        if($('fofall'))$('fofall').onclick=function(){tap();sheet='fof';renderSheet()}},function(){})}
    if((sheet==='friend'||sheet==='fof'||sheet==='invite')&&$('sheet'))$('sheet').onclick=function(e){var b=e.target.closest('[data-fadd]');if(!b||b.disabled||b.classList.contains('done'))return;tap();var id=b.getAttribute('data-fadd');b.disabled=true;
      api.requestUser(id).then(function(st){[fofList,pymk].forEach(function(l){(l||[]).forEach(function(x){if(x.id===id)x.status=st==='friend'?'friend':'sent'})});b.textContent=st==='friend'?'Friends!':'Requested';b.classList.add('done');b.disabled=false;log('fof_add');if(st==='friend')reload()},function(){b.disabled=false;toast('Could not send, try again.')})};
    if(sheet==='friend'){if($('fask'))$('fask').onclick=function(){askPlans(selF)};document.querySelectorAll('[data-fft]').forEach(function(b){b.onclick=function(){tap();selT=UP[+b.getAttribute('data-fft')];if(selT){sheet='ftrip';renderSheet()}}})}
    if(sheet==='friend'&&$('fgrp'))$('fgrp').onclick=function(){tap();gPick=people[selF].id;sheet='grp';renderSheet()};
    if(sheet==='friend'&&$('fclose'))$('fclose').onclick=function(){var b=this,on=!b.classList.contains('on'),id=people[selF].id;b.classList.toggle('on',on);
      if(on)closeIds.push(id);else closeIds=closeIds.filter(function(x){return x!==id});
      api.setClose(people[0].id,id,on).then(function(){toast(on?'Added to Besties':'Moved to All friends')},function(){b.classList.toggle('on',!on);toast('Could not save. Check your connection and try again.')})};
    /* a tap anywhere on a friend's row in the day sheet opens it, like its arrow */
    if(sheet==='day')document.querySelectorAll('#sheet .dfs').forEach(function(r){r.addEventListener('click',function(e){if(e.target.closest('button'))return;var g=r.querySelector('.ovgo');if(g)g.click()})});
    if(sheet==='day')document.querySelectorAll('[data-meet]').forEach(function(b){b.onclick=function(){var k=+b.getAttribute('data-meet'),r=overlaps(true,selD).filter(function(x){return x.p===k&&x.a<=selD&&selD<=x.b})[0];if(!r)return;
      meetF=k;meetD=selD;meetC=r.km?(r.fc||r.city):r.city;meetA=r.a;meetB=r.b;meetW=-1;meetPlain=false;sheet='meet';renderSheet()}});
    /* opening a list in the small day window makes it full height, so the list is easy to read */
    var dayBig=function(){var a=$('livd'),b=$('doth'),big=(a&&!a.hidden)||(b&&!b.hidden);$('sheet').classList.toggle('big',!!big)}
    $('sheet').classList.remove('big');
    if(sheet==='day'&&$('livb'))$('livb').onclick=function(){tap();var d=$('livd');d.hidden=!d.hidden;this.classList.toggle('on',!d.hidden);this.setAttribute('aria-expanded',!d.hidden);dayBig()};
    if(sheet==='day'&&$('dothb'))$('dothb').onclick=function(){tap();var d=$('doth');d.hidden=!d.hidden;this.classList.toggle('on',!d.hidden);this.setAttribute('aria-expanded',!d.hidden);dayBig()};
    if(sheet==='day')document.querySelectorAll('[data-dwa]').forEach(function(b){b.onclick=function(){var k=+b.getAttribute('data-dwa'),r=dayOv[k];if(!r)return;tap();log('ov_msg');api.openExternal('https://wa.me/'+String(people[k].phone||'').replace(/\D/g,'')+'?text='+encodeURIComponent(waText(r)))}});
    if(sheet==='day')document.querySelectorAll('[data-dm]').forEach(function(b){b.onclick=function(){tap();openMsg(dayOv[+b.getAttribute('data-dm')])}});
    if(sheet==='msg'&&msgR&&$('mlg'))$('mlg').onclick=function(){tap();plang=PLO[(PLO.indexOf(plang)+1)%PLO.length];lsSet('ov-plang',plang);this.textContent=PL[plang].n;$('mbub').value=waText(msgR,plang)};
    if(sheet==='msg'&&msgR){var ph=(people[msgR.p].phone||'').replace(/[^\d+]/g,''), MT=function(){return String($('mbub').value||'').trim()||waText(msgR)};
      $('mwa').onclick=function(){log('ov_msg');api.openExternal('https://wa.me/'+ph.replace(/\D/g,'')+'?text='+encodeURIComponent(MT()));close()};
      $('msms').onclick=function(){log('ov_msg');api.openExternal('sms:'+ph+'&body='+encodeURIComponent(MT()));close()};
      if($('mcopy'))$('mcopy').onclick=function(){var mt=MT();log('ov_msg');try{navigator.clipboard.writeText(mt).then(function(){toast('Copied')},function(){toast('Could not copy')})}catch(e){toast('Could not copy')}};
      if($('mmore'))$('mmore').onclick=function(){log('ov_msg');api.shareText(MT())};
    }
    if(sheet==='home'&&$('binb'))$('binb').onclick=function(){binMsg='';binAsk=-1;tap();sheet='bin';renderSheet()};
    if(sheet==='pinv'){$('pinvback').onclick=function(){sheet='home';renderSheet()}}
    if(sheet==='bin'){$('binback').onclick=function(){sheet='home';renderSheet()};
      document.querySelectorAll('[data-rs]').forEach(function(b){b.onclick=function(){var k=+b.getAttribute('data-rs'),bl=binList(),t=bl[k];if(!t)return;tap();var rc=clashes(t.a,t.b,[]);
        if(rc.length&&binAsk!==k){binAsk=k;binMsg=clashTxt(rc)+' Put '+esc(t.city)+' back on '+range(t.a,t.b)+'?<span class="clb"><button type="button" data-rs="'+k+'">Replace those days</button><button type="button" id="binno">Keep as it is</button></span>';renderSheet();return}
        binAsk=-1;binMsg='';makeRoom(t.a,t.b,null);bl=binList();var j=-1;bl.forEach(function(x,q){if(j<0&&x.city===t.city&&x.a===t.a&&x.b===t.b&&x.del===t.del)j=q});
        addMine({city:t.city,a:t.a,b:t.b,e:t.e,note:t.note,priv:t.priv,close:t.close,nowork:t.nowork,maybe:t.maybe});if(j>=0)bl.splice(j,1);binSave(bl);index();renderAll();toast(t.city+' restored');sheet='bin';renderSheet()}});
      if($('binno'))$('binno').onclick=function(){tap();binAsk=-1;binMsg='';renderSheet()}}
    if(sheet==='plan'&&planTrip){
      var plLink=function(){return location.origin+'/?e='+encodeURIComponent(planCode)};
      if(planCode&&!planData)api.planInfo(planCode).then(function(d){if(d&&sheet==='plan'){planData=d;renderSheet()}});
      if($('plmake'))$('plmake').onclick=function(){var t=String($('pltitle').value||'').trim();if(!t){$('err').textContent='Give the plan a name.';return}
        var b=this;b.disabled=true;b.textContent='Making it\u2026';
        api.makePlan(t,planTrip.city,planTrip.a,planTrip.b,planTrip.id).then(function(code){planCode=code;var m=plansMap();if(planTrip.id){m[planTrip.id]=code;plansSave(m)}planData={title:t,people:[]};log('plan_make');tap('success');renderSheet()},
          function(){b.disabled=false;b.textContent='Make the link';$('err').textContent='Could not make the link. Check your connection and try again.'})};
      if($('plcopy'))$('plcopy').onclick=function(){copyText(plLink(),$('plcopyl'),'Copy link')};
      if($('plshare'))$('plshare').onclick=function(){var t=(planData?planData.title:planTrip.city)+', '+planTrip.city+', '+range(planTrip.a,planTrip.b)+'. Are you in? '+plLink();if(api.canShare)api.shareText(t);else api.openExternal('https://wa.me/?text='+encodeURIComponent(t))};
    }
    if(sheet==='planjoin'&&planData){
      if($('x2'))$('x2').onclick=function(){close()};
      if($('plin'))$('plin').onclick=function(){var b=this;b.disabled=true;joinPlanNow(planCode,planData).then(function(){close()},function(){b.disabled=false;toast('Could not join. Try again.')})};
      if($('plleave'))$('plleave').onclick=function(){api.leavePlan(planCode).then(function(){planData.joined=false;toast('You left the plan. Remove the trip too if you\u2019re not going.');renderSheet()},function(){toast('Could not save')})};
    }
    if(sheet==='wacheck'){$('x').onclick=function(){tap();if(welPend){sheet='hello';renderSheet();return}afterWelcome()};
      $('wayes').onclick=function(){tap('success');log('wa_ok');welSave();afterWelcome()};
      $('wafix').onclick=function(){tap();log('wa_fix');if(welPend){sheet='hello';renderSheet();return}setEdit=true;sheet='home';selD=null;renderSheet()}}
    if(sheet==='invreq'){
      $('invl').onclick=function(e){if(e.target.closest('[data-rg]')){reqClick(e);return}var y=e.target.closest('[data-yes]'),n=e.target.closest('[data-no]');if(!y&&!n)return;reqClick(e);
        var id=(y||n).getAttribute(y?'data-yes':'data-no');requests=requests.filter(function(r){return r.id!==id});renderReqs();
        if(!requests.length){close();setTimeout(firstTrip,400)}};
      $('invdone').onclick=function(){close();setTimeout(firstTrip,300)};
    }
    if(sheet==='muted')document.querySelectorAll('[data-calshow]').forEach(function(b){b.onclick=function(){tap();setCalH(b.getAttribute('data-calshow'),false);toast('Back on your calendar');if(!Object.keys(CALH).length&&!allF.some(function(f){return MUTE[f.id]}))close();else renderSheet()}});
    if(sheet==='muted')document.querySelectorAll('[data-unm]').forEach(function(b){b.onclick=function(){tap();setMute(b.getAttribute('data-unm'),false);toast('Back on your calendar')}});
    if(sheet==='addfr'){$('afinv').onclick=function(){sheet='invite';renderSheet()};$('afcon').onclick=function(){close();findContacts()}}
    if(sheet==='contacts'){
      $('cinv').onclick=function(){sheet='invite';renderSheet()};
      document.querySelectorAll('[data-creq]').forEach(function(b){b.onclick=function(){b.disabled=true;var id=b.getAttribute('data-creq');
        api.requestUser(id).then(function(st){contFound.forEach(function(x){if(x.id===id)x.status=st==='friend'?'friend':'sent'});b.textContent=st==='friend'?'Friends!':'Requested';b.classList.add('done');b.disabled=false;log('contact_add');if(st==='friend')reload()},function(){b.disabled=false;toast('Could not send that. Try again.')})}});
    }
    if(sheet==='meet'){
      var upd=function(){if(!mEdited)$('mbub').value=meetText()};
      $('mbub').oninput=function(){mEdited=true};
      if($('mclr'))$('mclr').onclick=function(){tap();var t=$('mbub');t.value='';mEdited=true;t.focus()};
      if($('mdays'))$('mdays').onclick=function(e){var b=e.target.closest('[data-md]');if(!b)return;tap();var v=b.getAttribute('data-md')||null;meetD=meetD===v?null:v;[].forEach.call(this.children,function(x){x.classList.toggle('on',(x.getAttribute('data-md')||null)===meetD)});upd()};
      if($('mwhat'))$('mwhat').onclick=function(e){var b=e.target.closest('[data-mw]');if(!b)return;tap();var k=+b.getAttribute('data-mw');meetW=k<0?-1:meetW===k?-1:k;[].forEach.call(this.children,function(x){x.classList.toggle('on',+x.getAttribute('data-mw')===meetW)});upd()};
      $('mlg').onchange=function(){plang=this.value;lsSet('ov-plang',plang);mEdited=false;upd()};
      var mph=(people[meetF].phone||'').replace(/[^\d+]/g,''), MT=function(){return String($('mbub').value||'').trim()||meetText()};
      /* ask inside Overlap: they get an alert and answer Yes or No in the app */
      if($('mov'))$('mov').onclick=function(){var b=this;if(b.disabled)return;tap();b.disabled=true;var mr2=meetR(),d=meetD||(mr2?(mr2.a<T?T:mr2.a):(meetA<T?T:meetA)),w=meetW>=0&&MWHAT[meetW]?MWHAT[meetW][1]:'';
        api.proposeMeetup(people[meetF].id,d,meetC,w).then(function(){log('meet_app');toast('Sent to '+people[meetF].n.split(' ')[0]+' in Overlap');close();reload()},function(){b.disabled=false;toast('Could not send. Try again.')})};
      $('mwa').onclick=function(){log('ov_msg');api.openExternal('https://wa.me/'+mph.replace(/\D/g,'')+'?text='+encodeURIComponent(MT()));close()};
      /* Me too: add the same place and dates to your own calendar */
      if($('mtoo'))$('mtoo').onclick=function(){tap();log('me_too');var c=meetC,a=meetA,b=meetB;addMan=true;openRange(a,b);var f=$('fc');if(f){f.value=c;f.dispatchEvent(new Event('input',{bubbles:true}))}};
      $('msms').onclick=function(){log('ov_msg');api.openExternal('sms:'+mph+'&body='+encodeURIComponent(MT()));close()};
      if($('mcopy'))$('mcopy').onclick=function(){var mt=MT();log('ov_msg');try{navigator.clipboard.writeText(mt).then(function(){toast('Copied')},function(){toast('Could not copy')})}catch(e){toast('Could not copy')}};
      if($('mmore'))$('mmore').onclick=function(){log('ov_msg');api.shareText(MT())};
    }
    if(sheet==='friend'&&!fMore){
      var fp=people[selF];
      $('fmore').onclick=function(){tap();fMore=true;renderSheet()};
      $('fmsg').onclick=function(){tap();var ph=(fp.phone||'').replace(/\D/g,'');api.openExternal('https://wa.me/'+ph+'?text='+encodeURIComponent('Hi '+fp.n.split(' ')[0]+'!'));log('fr_msg')};
      if($('fmeet'))$('fmeet').onclick=function(){tap();var t=UP.filter(function(u){return u.p===selF&&u.b>=T&&shared(u)})[0]||UP.filter(function(u){return u.p===selF&&u.b>=T})[0];
        meetF=selF;meetC=t?t.city:(fp.home||people[0].home||'');meetA=t?(t.a<T?T:t.a):T;meetB=t?t.b:addDays(T,6);meetD=null;meetW=-1;meetPlain=false;sheet='meet';renderSheet()};
      $('fsee').onclick=function(){var i=selF;sheet=null;selP=i;selC=null;selD=null;tab='cal';jump();renderAll();top0()};
    }
    if(sheet==='friend'&&fMore){
      $('unf').onclick=function(){
        var f=people[selF];if(!f)return;
        if(!this.dataset.sure){this.dataset.sure='1';this.textContent='Remove '+f.n+'? You would both have to add each other again. Tap to confirm';this.classList.add('sure');return}
        api.unfriend(f.id).then(function(){close();reload()},function(){toast('Could not remove, try again.')});
      };
      $('fblock').onclick=function(){
        var f=people[selF];if(!f)return;
        if(!this.dataset.sure){this.dataset.sure='1';this.textContent='Tap again to block '+f.n;return}
        api.blockUser(f.id).then(function(){close();toast('Blocked');reload()},function(){toast('Could not block. Check your connection and try again.')});
      };
      $('frep').onclick=function(){$('repbox').hidden=false;$('repwhy').focus()};
      $('repsend').onclick=function(){
        var f=people[selF];if(!f)return;this.disabled=true;
        api.reportUser(f.id,$('repwhy').value).then(function(){close();toast('Thanks, we got your report');reload()},function(){toast('Could not send. Check your connection and try again.')});
      };
    }
    if(sheet==='install')$('ok').onclick=close;
    if(sheet==='filter'){
      if($('fhid'))$('fhid').onclick=function(){tap();sheet='muted';renderSheet()};
      if($('fallf'))$('fallf').onclick=function(){tap();[].forEach.call(document.querySelectorAll('.fav.fmore'),function(b){b.classList.remove('fmore')});this.remove()};
      if($('fallc'))$('fallc').onclick=function(){tap();[].forEach.call(document.querySelectorAll('#fcty .fmore'),function(b){b.classList.remove('fmore')});this.remove()};
      if($('fq'))$('fq').oninput=function(){var q=this.value.trim().toLowerCase(),fq=fold(q),n=0;
        /* a search looks through every friend and every city; clearing it brings back the short lists */
        [['#favs','fallf'],['#fcty','fallc']].forEach(function(g){var box=document.querySelector(g[0]),m=0;if(!box)return;
          [].forEach.call(box.querySelectorAll('[data-n]'),function(b){var nm=b.getAttribute('data-n'),ok=!q||nm.indexOf(q)>=0||(!!fq&&fold(nm).indexOf(fq)>=0);b.hidden=!ok;if(ok)m++});
          box.classList.toggle('fq',!!q);if($(g[1]))$(g[1]).hidden=!!q;n+=m;box.hidden=!m;box.previousElementSibling.hidden=!m});
        if($('fnone'))$('fnone').hidden=!!n||!q};
      [].forEach.call(document.querySelectorAll('.fchips'),function(pk){pk.onclick=function(e){var b=e.target.closest('.fchip');if(!b||!(b.hasAttribute('data-c')||b.hasAttribute('data-p')))return;tap();
        onlyMe=false;if(b.getAttribute('data-c')){selC=b.getAttribute('data-c');selP=null;sheet=null;jump()}else{selP=+b.getAttribute('data-p');selC=null;sheet=null}
        selD=null;renderAll()}});
    }
    if(sheet==='delete'){
      $('delno').onclick=function(){sheet='home';renderSheet()};
      $('delyes').onclick=function(){var b=this;b.disabled=true;b.textContent='Deleting\u2026';
        api.deleteAccount().then(function(){try{localStorage.clear();sessionStorage.clear()}catch(e){}location.replace('/?deleted=1')},function(){b.disabled=false;b.textContent='Yes, delete my account';toast('Could not delete, try again.')})};
    }
    if(sheet==='reorder'){
      var mv=function(n,d){var l=shownOrder.filter(function(id){return pidx(id)>0}),m=n+d;if(m<0||m>=l.length)return;var t=l[n];l[n]=l[m];l[m]=t;tap();shownOrder=l;saveOrder(l.slice());renderSheet();renderFriends()};
      document.querySelectorAll('[data-up]').forEach(function(b){b.onclick=function(){mv(+b.getAttribute('data-up'),-1)}});
      document.querySelectorAll('[data-dn]').forEach(function(b){b.onclick=function(){mv(+b.getAttribute('data-dn'),1)}});
      $('orddone').onclick=function(){tap();sheet=null;renderSheet();renderFriends()};
      if($('ordreset'))$('ordreset').onclick=function(){tap();saveOrder([]);renderFriends();renderSheet()};
    }
    if(sheet==='alerts'){
      if($('pon'))$('pon').onclick=function(){turnOnAlerts().then(function(){renderSheet()})};
      if($('poff'))$('poff').onclick=function(){api.disablePush().then(function(){toast('Alerts off');renderSheet();renderAlerts()},function(){toast('Could not turn alerts off. Try again.')})};
      document.querySelectorAll('[data-ak]').forEach(function(b){b.onclick=function(){var k=b.getAttribute('data-ak'),on=!b.classList.contains('on');tap();b.classList.toggle('on',on);b.setAttribute('aria-checked',String(on));
        if(k==='digest'){digestOn=on;api.setDigest(people[0].id,on).then(function(){},function(){toast('Could not save')});return}
        var l=(alertsOff||[]).filter(function(x){return x!==k});if(!on)l.push(k);alertsOff=l;
        api.setAlertsOff(people[0].id,l).then(function(){},function(){toast('Could not save. Try again.')})}});
    }

    if(sheet==='pv'&&$('pvl'))$('pvl').onclick=function(e){var b=e.target.closest('[data-pvi]');if(!b)return;tap();var k=pvKey,v=PVDEF[k].o[+b.getAttribute('data-pvi')][0],old=pvVal(k);
      var needC=k==='contacts_sync'&&v===true&&!cOn(),askC=function(){if(!api.contactsSupported){toast('Contacts work in the iPhone app');return}var was=cPerm();askNums().then(function(x){if(x&&x.state==='denied'&&was==='denied')toast('Allow it in iPhone Settings, Overlap, Contacts');else if(x&&x.state==='granted'&&api.findByPhones)api.findByPhones(x.numbers||[]).then(function(l){contFound=l||[]},function(){});if(sheet==='pv')renderSheet()},function(){toast('Could not read your contacts')})};
      if(v===old){if(needC)askC();return}
      PRIV=PRIV||{};PRIV[k]=v;if(k==='suggestable')suggestOn=v;[].forEach.call(this.children,function(x){x.classList.toggle('on',x===b)});
      api.setPrivacy(people[0].id,k,v).then(function(){toast('Saved');if(k==='photo_public'&&v===false)moveAv(true);if(k==='contacts_sync'&&sheet==='pv')renderSheet();if(needC)askC()},function(){PRIV[k]=old;if(k==='suggestable')suggestOn=old;toast('Could not save');renderSheet()})};
    if(sheet==='hol'&&$('sntb'))$('sntb').onclick=function(){tap();var on=!saintsOn();try{localStorage.setItem('ov-saints',on?'1':'0')}catch(e){}this.classList.toggle('on',on)};
    if(sheet==='hol'&&$('holl'))$('holl').onclick=function(e){var b=e.target.closest('[data-hol]');if(!b)return;tap();var cc=b.getAttribute('data-hol'),l=holSel(),i=l.indexOf(cc);if(i>=0)l.splice(i,1);else l.push(cc);holSave(l);b.classList.toggle('on',i<0);holLoad();try{renderGrid()}catch(x){}};
    if(sheet==='mtg'&&$('mgx')){
      var g=meetups.filter(function(m){return m.id===selM})[0],gk=pidx(g.from_user===people[0].id?g.to_user:g.from_user),gp=people[gk];
      var mgwaU=function(){return 'https://wa.me/'+(gp.phone||'').replace(/\D/g,'')+'?text='+encodeURIComponent(plang==='en'||!WT[plang]?'Hi '+gp.n.split(' ')[0]+'! '+(g.note?g.note.split(' \u00b7 ')[0]+' on ':'Shall we meet on ')+day(g.day)+' in '+g.city+'? I sent you the invite on Overlap too.':fillT({it:'Ciao {w}! Ci vediamo {d} a {c}? Ti ho mandato l\u2019invito anche su Overlap.',de:'Hallo {w}! Treffen wir uns {d} in {c}? Ich habe dir auch auf Overlap eine Einladung geschickt.',fr:'Coucou {w} ! On se voit {d} à {c} ? Je t\u2019ai aussi envoyé l\u2019invitation sur Overlap.',es:'¡Hola {w}! ¿Nos vemos {d} en {c}? También te mandé la invitación en Overlap.'}[plang],{w:gp.n.split(' ')[0],d:rangeL(g.day,g.day,plang),c:cityL(g.city,plang)}))};$('mgwa').onclick=function(){api.openExternal(mgwaU())};if($('mgwas'))$('mgwas').onclick=function(){viaSms(mgwaU())};
      $('mgchg').onclick=function(){var t=UP.filter(function(u){return u.p===gk&&u.a<=g.day&&u.b>=g.day})[0];meetF=gk;meetC=g.city;meetA=t?(t.a<T?T:t.a):g.day;meetB=t?t.b:addDays(g.day,6);meetD=g.day;meetW=-1;meetPlain=false;sheet='meet';renderSheet()};
      $('mgx').onclick=function(){var b=this;b.disabled=true;
        api.cancelMeetup(g.id).then(function(){meetups=meetups.filter(function(m){return m.id!==g.id});mSorry={k:gk,d:g.day,c:g.city};selM=null;sheet='mtgsorry';renderAll()},
          function(){b.disabled=false;toast('Could not cancel. Check your connection and try again.')})};
    }
    if(sheet==='mtgsorry'&&mSorry){var ms=mSorry,mp=people[ms.k];
      $('msya').onclick=function(){api.openExternal('https://wa.me/'+(mp.phone||'').replace(/\D/g,'')+'?text='+encodeURIComponent(plang==='en'||!WT[plang]?'Hi '+mp.n+', I\u2019m so sorry but I can\u2019t make it on '+day(ms.d)+' in '+ms.c+' \ud83d\ude4f Can we find another day?':fillT({it:'Ciao {w}, scusami tanto ma non riesco {d} a {c} \ud83d\ude4f Troviamo un altro giorno?',de:'Hallo {w}, es tut mir so leid, aber ich schaffe es {d} in {c} nicht \ud83d\ude4f Finden wir einen anderen Tag?',fr:'Coucou {w}, je suis vraiment désolée mais je ne peux pas {d} à {c} \ud83d\ude4f On trouve un autre jour ?',es:'Hola {w}, lo siento mucho pero no puedo {d} en {c} \ud83d\ude4f ¿Buscamos otro día?'}[plang],{w:mp.n,d:rangeL(ms.d,ms.d,plang),c:cityL(ms.c,plang)})));mSorry=null;close()};
      $('msyn').onclick=function(){mSorry=null;close()};
    }
    if(sheet==='ftrip'&&selT){
      var t0=selT,tp0=people[t0.p],sh0=shared(t0);
      var msg='Hi '+tp0.n+'! I saw on Overlap you\u2019ll be in '+t0.city+' '+range(t0.a,t0.b)+'.'+(sh0?' I\u2019ll be there too, shall we meet?':' How are you?');
      var ftwaU=function(){return 'https://wa.me/'+(tp0.phone||'').replace(/\D/g,'')+'?text='+encodeURIComponent(msg)};$('ftwa').onclick=function(){api.openExternal(ftwaU())};if($('ftwas'))$('ftwas').onclick=function(){viaSms(ftwaU())};
      if($('ftmeet'))$('ftmeet').onclick=function(){meetF=t0.p;meetC=t0.city;meetA=t0.a<T?T:t0.a;meetB=t0.b;meetD=null;meetW=-1;meetPlain=false;sheet='meet';renderSheet()};
    }
    if(sheet==='share'){
      $('plg').onchange=function(){plang=this.value;lsSet('ov-plang',plang);renderSheet()};
      if($('phm'))$('phm').onclick=function(){tap();phome=!phome;lsSet('ov-phome',phome?'1':'0');renderSheet()};
      $('pem').onclick=function(){tap();pemo=!pemo;lsSet('ov-pemo',pemo?'1':'');renderSheet()};
      var tx=plainPlans(plang);$('ptx').value=tx;$('ptxv').textContent=tx.split('\n\n').filter(function(b){return b.indexOf('http')<0}).join('\n\n');
      shFit();
      document.querySelectorAll('#sheet [data-sho]').forEach(function(b){b.onclick=function(){tap();var k=b.getAttribute('data-sho');shoOpen=shoOpen===k?null:k;renderSheet()}});
      if($('pgw'))$('pgw').onclick=function(e){var b=e.target.closest('[data-pg]');if(!b)return;tap();pgrp=b.getAttribute('data-pg');lsSet('ov-pgrp',pgrp);renderSheet()};

      /* the PDF is made as soon as the sheet opens, so the tap shares it at once (iPhone only allows sharing straight from a tap) */
      var pdfC=null,pdfKey=pgrp+plang+phome;planImage().then(function(c){if(sheet==='share'&&pgrp+plang+phome===pdfKey)pdfC=c},function(){});
      $('ppdf').onclick=function(){tap();log('plan_pdf');if(pdfC){sharePdf(pdfC);return}
        toast('One moment\u2026');planImage().then(function(c){pdfC=c;toast('Ready: tap PDF again')},function(){toast('Could not make the PDF')})};
      $('copy').onclick=function(){
        var b=$('copyl'),done=function(){b.textContent='Copied ✓';setTimeout(function(){if(b.isConnected)b.textContent='Copy'},1800)};
        var old=function(){var t=$('ptx');t.focus();t.select();t.setSelectionRange(0,tx.length);var ok=false;try{ok=document.execCommand('copy')}catch(e){}t.blur();if(ok)done();else b.textContent='Select and copy'};
        try{navigator.clipboard.writeText(tx).then(done,old)}catch(e){old()}
      };
      if($('nshare'))$('nshare').onclick=function(){api.shareText(tx)};
      if($('calt'))$('calt').onclick=function(){var l=$('calls'),o=l.hidden;l.hidden=!o;this.setAttribute('aria-expanded',String(o));this.classList.toggle('open',o);var c=document.querySelector('.shc'),sp=this.previousElementSibling;if(c)c.hidden=o;if(sp&&sp.classList.contains('sep'))sp.hidden=o;var sh=$('sheet');if(sh&&sh.scrollTo)sh.scrollTo(0,0)};
      var nwaU=function(){return 'https://wa.me/?text='+encodeURIComponent(tx)};$('nwa').onclick=function(){api.openExternal(nwaU())};if($('nwas'))$('nwas').onclick=function(){viaSms(nwaU())};
    }
    if(sheet==='hello'){
      if(welPend){$('fn').value=welPend.n;$('fw').value=welPend.c;$('fp').value=phoneNice(welPend.ph)}
      if(!$('fw').value)$('fw').value=tzCity();
      var pfx=prefixFrom($('fw'),$('fp'));
      citySug($('fw'),$('wsug'),homeList,function(){$('err').textContent='';pfx()},true);
      $('fw').addEventListener('input',function(){$('err').textContent=''});
      $('fw').addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();saveWelcome()}});
      $('savew').onclick=saveWelcome;userLive();
      /* the username follows the name until the person changes it */
      if($('fu')&&$('fn')){var uTouched=false;$('fu').addEventListener('input',function(e){if(e.isTrusted)uTouched=true});
        $('fn').addEventListener('input',function(){if(uTouched)return;var sl=slug(String(this.value||'').trim().split(' ')[0]);if(sl.length>=3){$('fu').value=sl;$('fu').dispatchEvent(new Event('input'))}})}
      if($('wout'))$('wout').onclick=function(){var go=function(){try{localStorage.removeItem('ov-cache');localStorage.removeItem('ov-email')}catch(e){}location.replace('/')};api.signOut().then(go,go)};
      if($('pals'))$('pals').onclick=function(e){var b=e.target.closest('button[data-p]');if(!b)return;tap();setPal(b.getAttribute('data-p'));[].forEach.call($('pals').querySelectorAll('[data-p]'),function(x){x.classList.toggle('on',x===b)})};
    }
    if(sheet==='add'&&$('del'))$('del').onclick=function(){var s=people[0].stays.splice(edit,1)[0];if(s)binAdd(s);if(s&&s.id)keep(api.deleteTrip(s.id));edit=null;index();close();renderAll();
      if(s)undoToast('Trip removed',function(){binUndo(s);var cp={city:s.city,a:s.a,b:s.b,e:s.e,note:s.note,priv:s.priv,close:s.close,nowork:s.nowork,maybe:s.maybe};addMine(cp);index();renderAll()})};
  }
  /* suggestions: your own past cities first, then where friends are going, then a few common ones */
  /* a flag next to each city in the trip list (Dec 2026) */
  var CCC={Florence:'it',Milan:'it',Rome:'it',Venice:'it',Naples:'it',Turin:'it',Bologna:'it',Genoa:'it',London:'gb',Paris:'fr',Nice:'fr',Barcelona:'es',Madrid:'es',Ibiza:'es',Mallorca:'es',Lisbon:'pt',Amsterdam:'nl',Berlin:'de',Munich:'de',Vienna:'at',Prague:'cz',Copenhagen:'dk',Stockholm:'se',Athens:'gr',Brussels:'be',Dublin:'ie',Budapest:'hu',Zurich:'ch',Geneva:'ch',Basel:'ch',Lugano:'ch','New York':'us','Los Angeles':'us',Miami:'us',Dubai:'ae',Marrakech:'ma',Istanbul:'tr',Tokyo:'jp',Bali:'id','Costa Rica':'cr',Oslo:'no',Helsinki:'fi',Warsaw:'pl'};
  function cFlag(c){var cc=(GEO[c]&&GEO[c][2])||CCC[c]||(CTRY&&CTRY[fold(c)])||'';cc=String(cc).toLowerCase();if(!/^[a-z]{2}$/.test(cc))return '\ud83d\udccd';return String.fromCodePoint(127397+cc.toUpperCase().charCodeAt(0),127397+cc.toUpperCase().charCodeAt(1))}
  var COMMON=['Florence','Milan','Rome','Venice','Naples','London','Paris','Barcelona','Madrid','Lisbon','Amsterdam','Berlin','Munich','Vienna','Prague','Copenhagen','Stockholm','Athens','Brussels','Dublin','Budapest','Zurich','Geneva','Nice','Ibiza','Mallorca','New York','Los Angeles','Miami','Dubai','Marrakech','Istanbul','Tokyo','Bali'];
  var KNOWN=['Zurich','Geneva','Basel','Bern','Venice','Turin','Naples','Bologna','Madrid','Berlin','Vienna','Amsterdam','New York','Los Angeles','Bali','Athens','Copenhagen','Stockholm','Brussels','Prague','Dublin','Edinburgh','Nice','Monaco','Genoa','Verona','Pisa','Siena','Lucca','Como','Palermo','Bari','Cagliari'];
  function tripCities(){
    var count={}, list=[], seen={};
    people[0].stays.forEach(function(s){if(!count[s.city]){count[s.city]=0;list.push(s.city)}count[s.city]++});
    list.sort(function(x,y){return count[y]-count[x]});
    UP.forEach(function(s){if(s.p>0)list.push(s.city)});
    return list.concat(COMMON).filter(function(c){var k=c.toLowerCase();if(seen[k]||c===people[0].home)return false;seen[k]=1;return true});
  }
  /* one calendar for both dates: first tap is the arrival, second tap is the last day */
  var ra=null, rb=null, ry=n0.getFullYear(), rm=n0.getMonth(), edit=null;
  /* tapping your own day opens the same calendar, already filled in, so a trip can be moved, renamed or removed */
  /* add a trip to the phone's own calendar: Google Calendar link, or an .ics file for Apple and Outlook */
  /* my upcoming trips into Google Calendar (one by one) or Apple Calendar (all at once) */
  function icsOf(list){
    var ev=list.map(function(st,i){var a=st.a.replace(/-/g,''),b=next(st.b).replace(/-/g,'');
      return 'BEGIN:VEVENT\r\nUID:'+a+i+st.city.replace(/\W/g,'')+'@overlap\r\nDTSTAMP:'+a+'T000000Z\r\nDTSTART;VALUE=DATE:'+a+'\r\nDTEND;VALUE=DATE:'+b+'\r\nSUMMARY:'+st.city+(st.note?' ('+st.note.replace(/[\r\n,;]/g,' ')+')':'')+'\r\nEND:VEVENT\r\n'}).join('');
    return 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Overlap//EN\r\n'+ev+'END:VCALENDAR\r\n';
  }
  function myTripsCal(){
    var st=people[0].stays.filter(function(x){return x.b>=T}).sort(function(x,y){return x.a<y.a?-1:1});
    if(!st.length)return '';
    var h='<div class="sep"></div><button type="button" class="calt" id="calt" aria-expanded="false"><span>Add to calendar</span><i>›</i></button><div class="gcl2" id="calls" hidden>';
    st.forEach(function(x){var a=x.a.replace(/-/g,''),b=next(x.b).replace(/-/g,''),em=x.e||emoFor(0,x.city);
      var b64=btoa(unescape(encodeURIComponent(icsOf([x])))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
      h+='<div class="crow"><span>'+esc(x.city)+' <i>'+range(x.a,x.b)+'</i></span><span class="cbt">'
        +'<a class="ca" data-ext="1" target="_blank" rel="noopener" href="'+location.origin+'/ics.html#'+b64+'">Apple</a>'
        +'<a class="cg" data-ext="1" target="_blank" rel="noopener" href="https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent(x.city)+'&dates='+a+'/'+b+'&details='+encodeURIComponent(x.note||'Added from Overlap')+'">Google</a></span></div>'});
    return h+'</div>';
  }
  /* add to the phone's calendar: off every time a trip window opens */
  var calOn=false;
  function calPref(v){
    if(v){try{localStorage.setItem('ovcal',JSON.stringify(v))}catch(e){}return v}
    /* off every time: only the choice of Apple or Google is remembered */
    var d={on:false,k:'apple'};try{var j=JSON.parse(localStorage.getItem('ovcal')||'null');if(j)d={on:false,k:j.k==='google'?'google':'apple'}}catch(e){}return d;
  }
  function calOpen(st,k){
    var a=st.a.replace(/-/g,''),b=next(st.b).replace(/-/g,''),t=st.city,u;
    if(k==='google')u='https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent(t)+'&dates='+a+'/'+b+'&details='+encodeURIComponent(st.note||'Added from Overlap');
    else u=location.origin+'/ics.html#'+btoa(unescape(encodeURIComponent(icsOf([st])))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
    if(api.native)api.openExternal(u);else window.open(u,'_blank','noopener');
  }
  function calLinks(st){
    if(!st)return '';
    var a=st.a.replace(/-/g,''), b=next(st.b).replace(/-/g,''), t=st.city;
    var g='https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent(t)+'&dates='+a+'/'+b+'&details='+encodeURIComponent('Added from Overlap');
    var ics='BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Overlap//EN\r\nBEGIN:VEVENT\r\nUID:'+a+st.city.replace(/\W/g,'')+'@overlap\r\nDTSTAMP:'+a+'T000000Z\r\nDTSTART;VALUE=DATE:'+a+'\r\nDTEND;VALUE=DATE:'+b+'\r\nSUMMARY:'+t+'\r\nEND:VEVENT\r\nEND:VCALENDAR';
    return '<div class="cal2"><a href="'+g+'" target="_blank" rel="noopener" data-ext="1">Add to Google Calendar</a><a href="data:text/calendar;charset=utf-8,'+encodeURIComponent(ics)+'" download="overlap-trip.ics">Add to Apple Calendar</a></div>';
  }
  $('sheet').addEventListener('click',function(e){var a=e.target.closest('a[data-ext]');if(a&&api.native){e.preventDefault();api.openExternal(a.href)}});
  /* Terms and Privacy on the sign-in screen open in Safari, so the sign-in stays where it was */
  if($('gate'))$('gate').addEventListener('click',function(e){var a=e.target.closest('a[data-ext]');if(a&&api.native){e.preventDefault();api.openExternal(a.href)}});
  var edMore=false;
  function openEdit(i){
    var s=people[0].stays[i];if(!s)return;
    edit=i;trip=null;ra=s.a;rb=s.b;pkHide=true;mbSel=!!s.maybe;
    var p=parts(s.a);ry=p.y;rm=p.m;
    wfSel=[];sheet='add';renderSheet();
  }
  /* a trip from a screenshot of the booking: read on the phone, then the form fills in by itself.
     It starts from the Screenshot button under the city, or from Share > Overlap in another app (window.__ovShot).
     Off for everyone until it is tried on a real iPhone: /test-screenshot.html switches it on for one phone. SHOT_ON=true is for all */
  var SHOT_ON=false;function shotOn(){return SHOT_ON||lsGet('ov-shot')==='1'}
  var SHIC='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="3.5"/><circle cx="9" cy="9.8" r="1.6"/><path d="M4 17l4.800-4.200 3.400 2.900 3.300-3.200 4.700 4.300"/></svg>';
  var shotRun=0;
  /* Say it uses the keyboard's own mic (ours often heard nothing). No sentence to read: a small picture of the keyboard with
     its mic pulsing, until the first word arrives. Tapping the picture slides it onto the real keyboard (2 Jan 2027) */
  var kbT=null;
  function kbPic(old){var k=function(x,y,w,c){return '<rect class="'+(c||'k')+'" x="'+x+'" y="'+y+'" width="'+w+'" height="22" rx="5"/>'},o='',n;
    for(n=0;n<10;n++)o+=k(8+n*24.6,10,20.6);for(n=0;n<9;n++)o+=k(20.3+n*24.6,38,20.6);
    o+=k(8,66,29);for(n=0;n<7;n++)o+=k(44.9+n*24.6,66,20.6);o+=k(221,66,29)+k(8,94,29);
    /* iPhones with a Home button: no row below, and the mic sits left of the space bar */
    var H=old?126:160,X=old?84:229,Y=old?105:134;
    o+=old?k(41,94,25)+k(103,94,89):k(41,94,29)+k(74,94,118);o+=k(196,94,54,'g');
    if(!old)o+='<g class="w" transform="translate(18,125)"><circle cx="9" cy="9" r="8"/><ellipse cx="9" cy="9" rx="3.5" ry="8"/><path d="M1 9h16"/></g>';
    return '<svg width="258" height="'+H+'" viewBox="0 0 258 '+H+'"><rect class="b" width="258" height="'+H+'" rx="20"/>'+o
      +'<g transform="translate('+X+','+Y+')"><circle class="r" r="19"/><g class="m"><circle r="'+(old?16:19)+'"/><path d="M-3-6a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0zM-7-1a7 7 0 0 0 14 0M0 6v3"/></g></g></svg>'}
  function kbCue(){clearInterval(kbT);var go=function(){var x=$('say'),f=x&&x.closest('.f'),vv=window.visualViewport,c=$('kbmic');
      var on=sheet==='add'&&f&&f.classList.contains('saying')&&vv;
      if(!on){clearInterval(kbT);if(c)c.remove();return}
      var bot=vv.offsetTop+vv.height,top=$('sayw').getBoundingClientRect().bottom+14,old=screen.height<=736,h=old?126:160,z=Math.min(1,(bot-top-24)/h);
      if(document.activeElement!==x||x.value.trim()||screen.height-vv.height<=200||z<.5){if(c)c.remove();return}
      if(!c){c=document.createElement('div');c.id='kbmic';c.setAttribute('aria-hidden','true');c.innerHTML=kbPic(old);document.body.appendChild(c);
        /* the box keeps the focus, so the keyboard stays open */
        var hold=function(e){e.preventDefault();if(c.classList.contains('go'))return;tap();c.classList.add('go');setTimeout(function(){c.classList.remove('go')},1500)};
        c.addEventListener('touchstart',hold,{passive:false});c.addEventListener('mousedown',hold)}
      c.style.left=Math.round(vv.width/2)+'px';c.style.top=Math.round((top+bot)/2)+'px';c.style.setProperty('--z',z.toFixed(2));c.style.setProperty('--dy',Math.round(bot-(top+bot)/2+h*z/2)+'px')};
    kbT=setInterval(go,200);go()}
  function prefill(o){if(!$('fc'))return;$('shotres').innerHTML='';$('fc').value=o.city;ra=o.a;rb=o.b||null;var p=parts(ra);ry=p.y;rm=p.m;try{$('fc').dispatchEvent(new Event('input'))}catch(e){}renderPick();try{tcSum()}catch(e){}tap('success');
    if(!o.city){tcOpen('w');toast('Add the city')}else if(!o.b){tcOpen('d');toast('Tap the day you leave')}else tcOpen('')}
  function shotRead(files){if(!files.length||!$('fc'))return;var run=++shotRun,box=document.querySelector('#sheet .tcin'),res=$('shotres'),all=[],back=false;
    tcOpen('w');res.innerHTML='';$('fc').blur();var w=box.querySelector('.shotw');if(w)w.remove();
    w=document.createElement('div');w.className='shotw';w.setAttribute('role','status');w.innerHTML='<i class="mlspin"></i><span>Reading your screenshot\u2026</span>';box.appendChild(w);
    var live=function(){return run===shotRun&&sheet==='add'&&w.isConnected};
    files.slice(0,4).reduce(function(p,f){return p.then(function(){return readShot(f)}).then(function(t){readBooking(t,T,people[0].home,true).forEach(function(x){if(x.back)back=true;else if(!all.some(function(y){return y.city===x.city&&y.a===x.a}))all.push(x)})})},Promise.resolve()).then(function(){
      if(!live())return;w.remove();log(all.length?'shot_ok':'shot_none');
      if(all.length===1)return prefill(all[0]);
      if(!all.length){res.innerHTML='<p class="shotno">'+(back?'That\u2019s your way home, so there\u2019s nothing to add.':'No trip found. Try a screenshot with the city and the dates.')+'</p>';return}
      res.innerHTML='<p class="shotno">Which one?</p>'+all.map(function(x,k){return '<button type="button" class="shotp" data-sp="'+k+'"><b>'+esc(x.city||'Trip')+'</b><span>'+(x.b?range(x.a,x.b):'from '+range(x.a,x.a))+'</span></button>'}).join('');
      res.querySelectorAll('[data-sp]').forEach(function(b){b.onclick=function(){tap();prefill(all[+b.getAttribute('data-sp')])}})
    },function(){if(!live())return;w.remove();log('shot_fail');res.innerHTML='<p class="shotno">Couldn\u2019t read that picture. Check your connection and try again.</p>'})}
  function shotBind(){var i=$('shotin');if(!i)return;
    i.onchange=function(){var f=[].slice.call(this.files||[]);this.value='';tap();shotRead(f)};
    i.parentNode.addEventListener('touchstart',function(){warmShot()},{passive:true});
    $('shotsay').onclick=function(){$('tcmic').click()}}
  /* a picture or PDF shared from another app: wait until the calendar is on screen, then open New trip and read it */
  window.__ovShot=function(d,n){var go=0,f;try{var m=/^data:([^;,]+);base64,(.*)$/.exec(d),b=atob(m[2]),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);f=new File([u],n||'shared',{type:m[1]})}catch(e){return false}
    (function wait(){if(ready&&uid&&people[0]&&people[0].home&&!$('tour')){lsSet('ov-shot','1');sheet=null;openAdd(null);setTimeout(function(){shotRead([f])},350)}else if(go++<240)setTimeout(wait,500)})();return true};
  function openAdd(d){calOn=false;mbSel=false;
    edit=null;trip=null;wfSel=[];ra=d||null;rb=null;
    var p=parts(ra||T);ry=p.y;rm=p.m;
    sheet='add';renderSheet();
  }
  /* New trip like Airbnb (Dec 2026): Where, When, Who as cards, one open at a time; each shows its answer when closed */
  var shoOpen=null,tcCur=null,hideSel=[],mbSel=false;
  function hideUI(){var b=$('tcvb');if(!b)return;var box=$('hidebox');if(!box){box=document.createElement('div');box.id='hidebox';b.appendChild(box)}
    var sel=box.getAttribute('data-open')==='1'||hideSel.length;
    var ids=people.map(function(q,i){return i}).slice(1).filter(function(i){return people[i].id});
    box.innerHTML='<button type="button" class="hidet'+(sel?' on':'')+'" id="hidet">'+(sel?'Hidden from':'Hide from someone')+(hideSel.length?' <b>'+hideSel.length+'</b>':'')+' \u203a</button>'
      +(sel?'<div class="hdlst">'+ids.map(function(i){var on=hideSel.indexOf(people[i].id)>=0;return '<button type="button" class="wfb hidef'+(on?' on':'')+'" data-hf="'+people[i].id+'">'+face(i,34,false)+'<b>'+esc(String(people[i].n).split(' ')[0])+'</b></button>'}).join('')+'</div>':'');
    $('hidet').onclick=function(){tap();box.setAttribute('data-open',box.getAttribute('data-open')==='1'?'0':'1');hideUI()};
    box.querySelectorAll('[data-hf]').forEach(function(x){x.onclick=function(){tap();var id=x.getAttribute('data-hf'),k=hideSel.indexOf(id);if(k>=0)hideSel.splice(k,1);else hideSel.push(id);box.setAttribute('data-open','1');hideUI();tcSum()}})}
  function tcSum(){if(!$('tcw'))return;var c=$('fc')&&$('fc').value.trim();$('tcw').textContent=c||'Add a city';$('tcw').classList.toggle('ph',!c);
    $('tcd').textContent=ra?range(ra,rb||ra):'Add dates';$('tcd').classList.toggle('ph',!ra);
    var w=(typeof wfSel!=='undefined'&&wfSel&&wfSel.length)?wfSel.length+(wfSel.length===1?' friend':' friends'):'Just me',v={close:'Only Besties',me:'Only me'}[visSel];
    $('tcp').textContent=w;if($('tcv'))$('tcv').textContent=(v||'All friends')+(hideSel.length&&visSel!=='me'?' \u00b7 '+hideSel.length+' hidden':'');var nt=document.querySelector('#tcnb input,#tcnb textarea');if($('tcn')){$('tcn').textContent=nt&&nt.value.trim()?nt.value.trim():'No notes'}}
  function tcOpen(k){tcCur=k;if(k==='d'){var pk=document.querySelector('#sheet .pk');if(pk&&pk.hidden){pk.hidden=false;pkHide=false;try{renderPick()}catch(e){}}}document.querySelectorAll('#sheet .tcard').forEach(function(c){c.classList.toggle('open',c.getAttribute('data-tc')===k)});tcSum()}
  function tcSetup(){if(!document.querySelector('#sheet .tcard'))return;
    var st0=edit!==null?people[0].stays[edit]:null;hideSel=(st0&&st0.hide||[]).slice();
    var cP=document.querySelector('#sheet .tcard[data-tc=p]'),cV=document.querySelector('#sheet .tcard[data-tc=v]');if(cP&&cV)cP.after(cV);
    /* Who: "Just me" first, so you do not have to add anyone */
    var wl=document.querySelector('#lrpw .wfl, #lrpw [class*=wf]')||$('lrpw');if(wl&&!$('wfme')){var jm=document.createElement('button');jm.type='button';jm.id='wfme';jm.className='wfb wfme'+(wfSel.length?'':' on');jm.innerHTML='<span class="wfmei">Me</span><b>Just me</b>';var f0=$('lrpw').querySelector('[data-wf]');if(f0)f0.parentNode.insertBefore(jm,f0);else wl.appendChild(jm);
      jm.onclick=function(){tap();wfSel.length=0;document.querySelectorAll('#sheet [data-wf]').forEach(function(b){b.classList.remove('on')});jm.classList.add('on');tcSum()};
      document.querySelectorAll('#sheet [data-wf]').forEach(function(b){b.addEventListener('click',function(){setTimeout(function(){jm.classList.toggle('on',!wfSel.length);tcSum()},10)})})}
    var pn=$('lrpn'),pv=$('lrpv');if(pn&&$('tcnb'))$('tcnb').appendChild(pn);if(pv&&$('tcvb')){$('tcvb').appendChild(pv);hideUI();var tg=document.querySelector('#sheet .tcard[data-tc=p] .tgl');if(tg)$('tcvb').appendChild(tg)}
    tcOpen(edit!==null?null:!($('fc')&&$('fc').value.trim())?'w':!ra?'d':null);
    document.querySelectorAll('#sheet .tch').forEach(function(b){b.onclick=function(){tap();tcOpen(b.parentNode.getAttribute('data-tc'))}});
    var sg=$('sug');if(sg)sg.addEventListener('click',function(e){if(e.target.closest('button'))setTimeout(function(){tcSum();if(tcCur==='w')tcOpen(ra?null:'d')},30)});
    var dA=ra,dB=rb;$('sheet').addEventListener('click',function(e){if(!e.target.closest('.tcard[data-tc=d]'))return;setTimeout(function(){var done=ra&&rb&&rb!==ra&&(ra!==dA||rb!==dB);dA=ra;dB=rb;if(done&&tcCur==='d')setTimeout(function(){tcOpen(null)},350)},40)},true);
    if($('fc'))$('fc').addEventListener('input',tcSum);if($('tcnb'))$('tcnb').addEventListener('input',tcSum);
    $('sheet').addEventListener('click',function(){setTimeout(tcSum,40)});
    shotBind();
    if($('tcmic'))$('tcmic').onclick=function(){tap();if($('saypill'))$('saypill').click();else if($('saytop'))$('saytop').click();if($('fbody')&&$('sayw')&&!$('sayw').hidden)$('fbody').hidden=true};
    if($('tcclr'))$('tcclr').onclick=function(){tap();if($('fc'))$('fc').value='';ra=null;rb=null;try{renderPick()}catch(x){}tcOpen('w');try{$('fc').dispatchEvent(new Event('input'))}catch(x){}}}
  function renderPick(){
    var lead=(new Date(ry,rm,1).getDay()+6)%7, n=new Date(ry,rm+1,0).getDate(), h='', i;
    'MTWTFSS'.split('').forEach(function(x){h+='<em>'+x+'</em>'});
    for(i=0;i<lead;i++)h+='<span></span>';
    for(i=1;i<=n;i++){
      var d=iso(ry,rm,i), end=rb||ra, cls=[];
      if(ra&&d===ra)cls.push('a');
      if(ra&&d===end)cls.push('b');
      if(ra&&rb&&d>ra&&d<rb)cls.push('in');
      if(ra&&rb&&ra!==rb&&(d===ra||d===rb))cls.push('has');
      var bz=people[0].stays.filter(function(x,j){return j!==edit&&x.a<=d&&d<=x.b})[0];
      if(bz)cls.push('busy');if(d<T)cls.push('pst');
      h+='<button type="button" data-d="'+d+'"'+(cls.length?' class="'+cls.join(' ')+'"':'')+(bz?' title="'+esc(bz.city)+'"':'')+'>'+i+(false?'<i class="bz">'+(bz.e||emoFor(0,bz.city))+'</i>':'')+'</button>';
    }
    $('pkg').innerHTML=h;$('pkl').textContent=MN[rm]+' '+ry;
    $('pktd').hidden=ry===n0.getFullYear()&&rm===n0.getMonth();
        $('when').classList.toggle('hint',!rb);$('when').textContent=!ra?(edit===null?'Tap your first and last day':'Pick your first and last day'):!rb?'From '+day(ra)+'. Tap your last day, or the same day again for one day':rangeY(ra,rb)+(function(){var n=Math.round((new Date(rb)-new Date(ra))/864e5)+1;return ' \u00b7 '+(n===1?'1 day':n+' days')})();
  }

  /* ---------- one name per city ----------
     Cities come from a free world list (Photon, OpenStreetMap), always in English, so
     "Zurigo", "Zürich" and "zurich" all become "Zurich". Each city's position is kept on
     this phone so nearby cities (under NEAR km) also count as an overlap. */
  var NEAR=30, GEO={};
  /* whole countries, by name in English, Italian, German, French and Spanish: "Costa Rica", "Svizzera", "Schweiz" -> CH */
  var CTRY={}, CTRYN={};
  (function(){try{var dn=['en','it','de','fr','es'].map(function(l){return new Intl.DisplayNames([l],{type:'region'})}),A='ABCDEFGHIJKLMNOPQRSTUVWXYZ',bad={EU:1,EZ:1,UN:1,QO:1,XA:1,XB:1,ZZ:1,AC:1,CP:1,DG:1,EA:1,IC:1,TA:1,AQ:1,BU:1,TP:1,ZR:1,YU:1,CS:1,DD:1,SU:1,AN:1,FX:1,NT:1,HK:1,MO:1,SG:1,GI:1,VA:1,MC:1,SM:1,LU:1};
    for(var i=0;i<26;i++)for(var j=0;j<26;j++){var c=A[i]+A[j];if(bad[c])continue;var en=dn[0].of(c);if(!en||en===c||/unknown/i.test(en))continue;CTRYN[c]=en.replace(/\s*\([^)]*\)/g,'').replace(/ SAR China/,'').replace(/ & /g,' and ').replace(/^St\. /,'Saint ');dn.forEach(function(d){var nm=d.of(c);if(nm&&nm!==c)CTRY[fold(nm)]=c})}
  }catch(e){}
  [['usa','US'],['us','US'],['america','US'],['stati uniti','US'],['united states','US'],['uk','GB'],['england','GB'],['inghilterra','GB'],['scotland','GB'],['scozia','GB'],['holland','NL'],['olanda','NL']].forEach(function(x){CTRY[x[0]]=x[1]});
  ['djibouti','kuwait','panama','mexico','guatemala','georgia','granada','grenade','santa lucia','san martin','santa elena','jersey','guernsey','victoria','sao tome','andorra'].forEach(function(k){delete CTRY[k]});
  })();
  function ctryOf(c){return c?CTRY[fold(c)]||null:null}
  /* the country a city is in, from the world list (kept on this phone once found) */
  function ccOf(c){var x=ctryOf(c);if(x)return x;var g=GEO[c];if(g&&g[2])return g[2];
    if(!ccOf.busy[c]){ccOf.busy[c]=1;photon(c,1).then(function(r){if(!r[0])return;var g2=GEO[r[0].c];if(!g2||!g2[2])return;if(!GEO[c])GEO[c]=g2.slice();else GEO[c][2]=g2[2];saveGeo();renderAll()})}
    return null}
  ccOf.busy={};
  /* two places: the same city however it is written, a city nearby (NEAR km), or one of them a whole country the other is in */
  function area(L,W){
    if(!L||!W)return null;if(L===W||fold(L)===fold(W)||ckey(L)===ckey(W))return {k:'same',km:0};
    var cl=ctryOf(L),cw=ctryOf(W);
    if(cl||cw){var a=cl||ccOf(L),b=cw||ccOf(W);return a&&b&&a===b?{k:'country',cc:a,km:0}:null}
    var d=km(L,W);return d<=nearFor(L)?{k:d?'near':'same',km:d}:null;
  }
  /* the further a place is from your home, the wider "close by" gets: 30 km near home, 80 km within 2000 km, 200 km further */
  function nearFor(L){var h=people[0]&&people[0].home;if(!h||!L)return NEAR;var d=km(h,L);return d>=1e9?NEAR:d<300?30:d<2000?80:200}
  /* nearby or country overlaps count when one of you travels; the same city always counts */
  function meets(L,W,trav){var r=area(L,W);return r&&(r.k==='same'||trav)?r:null}
  try{GEO=JSON.parse(localStorage.getItem('ovgeo')||'{}')||{}}catch(e){GEO={}}
  /* places the map search gets wrong: Cortina is Cortina d'Ampezzo, not a village in Spain */
  (function(){var F={Cortina:[46.54,12.14,'it'],"Cortina d'Ampezzo":[46.54,12.14,'it']};for(var c in F)if(!GEO[c]||GEO[c][2]!==F[c][2])GEO[c]=F[c]})();
  function saveGeo(){try{localStorage.setItem('ovgeo',JSON.stringify(GEO))}catch(e){}}
  function fold(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,' ').trim()}
  /* one key per city in any language: "Milano", "Mailand" and "Milan" are the same place */
  function ckey(s){var f=fold(s),a=SAY_ALIAS[String(s||'').trim().toLowerCase()]||SAY_ALIAS[f];return a?fold(a):f}
  var SKIP={country:1,state:1,region:1,province:1,county:1,continent:1,archipelago:1,ocean:1,sea:1,municipality:0};
  function photon(q,n){
    var ac=typeof AbortController!=='undefined'?new AbortController():null,tm=ac?setTimeout(function(){ac.abort()},6000):0;
    return fetch('https://photon.komoot.io/api/?q='+encodeURIComponent(q)+'&limit='+(n||6)+'&lang=en&osm_tag=place',ac?{signal:ac.signal}:undefined)
      .then(function(r){clearTimeout(tm);return r})
      .then(function(r){return r.json()}).then(function(j){
        var out=[],seen={};
        (j.features||[]).forEach(function(f){
          var p=f.properties||{}, nm=p.name;
          var c=f.geometry&&f.geometry.coordinates;
          /* a region typed by its exact name (Patagonia, Tuscany, Sardinia) is kept aside, so it can be a trip too */
          if(nm&&SKIP[p.osm_value]&&!(out.area&&out.area[fold(nm)])){(out.area||(out.area={}))[fold(nm)]=nm;if(c&&!GEO[nm]){GEO[nm]=[c[1],c[0],p.countrycode||''];saveGeo()}}
          if(!nm||SKIP[p.osm_value]||seen[fold(nm)])return;seen[fold(nm)]=1;
          if(c){var e0=GEO[nm];if(!e0){GEO[nm]=[c[1],c[0],p.countrycode||''];saveGeo()}else if(!e0[2]&&p.countrycode){e0[2]=p.countrycode;saveGeo()}}
          out.push({c:nm,w:p.state&&p.state!==nm?p.state:(p.country||'')});
        });
        return out;
      }).catch(function(){var e=[];e.offline=true;return e});
  }
  function lev(a,b){var m=a.length,n=b.length,d=[],i,j;for(i=0;i<=m;i++)d[i]=[i];for(j=0;j<=n;j++)d[0][j]=j;
    for(i=1;i<=m;i++)for(j=1;j<=n;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return d[m][n]}
  /* text typed -> one canonical city name, or '' when nothing real matches */
  function nice(t){return String(t).trim().replace(/\s+/g,' ').split(' ').map(function(w){return w.charAt(0).toUpperCase()+w.slice(1)}).join(' ')}
  function resolveCity(t){
    var f=fold(t);if(!f)return Promise.resolve('');if(CTRY[f]&&CTRYN[CTRY[f]])return Promise.resolve(CTRYN[CTRY[f]]);
    var mine=cities().concat(COMMON,KNOWN,Object.keys(GEO)), hit=mine.filter(function(k){return fold(k)===f})[0];
    if(hit)return Promise.resolve(hit);
    var close=mine.filter(function(k){return f.length>3&&lev(fold(k),f)<=Math.min(2,Math.floor(f.length/4))})[0];
    /* if the city service cannot be reached, trust what the person typed instead of blocking them */
    function tryQ(q,left){return photon(q,1).then(function(r){if(r.offline)return nice(t);var ex=r.filter(function(x){return fold(x.c)===fold(t)})[0];if(ex)return ex.c;if(r.area&&r.area[fold(t)])return r.area[fold(t)];return r[0]?r[0].c:left>0&&q.length>4?tryQ(q.slice(0,-1),left-1):''})}
    return tryQ(t.trim(),3).then(function(c){return c||close||''});
  }
  /* never correct a city silently: if the list knows it under another name, ask first */
  function checkCity(inp,t,go){
    /* a slow connection: say what is happening instead of a button that seems dead */
    var slow=setTimeout(function(){var e0=$('err');if(e0&&!e0.textContent)e0.textContent='Checking the city\u2026'},500);
    resolveCity(t).then(function(r){
      clearTimeout(slow);var e=$('err');if(e&&e.textContent==='Checking the city\u2026')e.textContent='';
      /* after a dictated trip only the summary card shows: open the form so the message and the place box are seen */
      var show=function(){var fb=$('fbody');if(fb&&fb.classList.contains('saydone')&&$('sumchg'))$('sumchg').click();setTimeout(function(){try{e.scrollIntoView({behavior:'smooth',block:'center'})}catch(x){}},60)};
      /* every place in the world can be a trip: a name the map does not know (a park, a valley, a small island) is kept as typed */
      if(!r)return go(nice(t));
      if(fold(r)===fold(t))return go(r);
      show();
      e.innerHTML='Did you mean <b>'+esc(r)+'</b>? <button type="button" class="ghost" id="cyes" style="margin:8px 0 0">Yes, '+esc(r)+'</button>';
      $('cyes').onclick=function(){inp.value=r;e.textContent='';go(r)};
    });
  }
  function geo(c){
    if(GEO[c])return GEO[c];
    if(!geo.busy[c]){geo.busy[c]=1;photon(c,1).then(function(r){
      if(r[0]&&!GEO[c]&&GEO[r[0].c]){GEO[c]=GEO[r[0].c];saveGeo()}
      if(GEO[c])renderAll();
    })}
    return null;
  }
  geo.busy={};
  function km(a,b){
    if(a===b)return 0;if(ctryOf(a)||ctryOf(b))return 1e9;var p=geo(a),q=geo(b);if(!p||!q)return 1e9;
    var r=Math.PI/180,x=Math.sin((q[0]-p[0])*r/2),y=Math.sin((q[1]-p[1])*r/2);
    return Math.round(12742*Math.asin(Math.sqrt(x*x+Math.cos(p[0]*r)*Math.cos(q[0]*r)*y*y)));
  }
  /* live suggestions under a city box: your own cities first, then the world list */
  /* ---------- quicker ways to add trips ---------- */
  function addDays(d,n){var p=parts(d);var x=new Date(p.y,p.m,p.d+n);return iso(x.getFullYear(),x.getMonth(),x.getDate())}

  var SHARE_I='<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="margin-right:6px;vertical-align:-3px"><path d="M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>';
  /* friends you can bring on a trip: tap their faces, they get an invite to Join */
  /* the typed sentence: friends named in it, who sees it, then dates, place and note */
  function sayPlus(v,T){
    var t=' '+v+' ',vis=null,ids=[],names=[];
    var VR=[[/\b(?:only|just|solo|soltanto|nur|seulement|sólo)\s+(?:for\s+|per\s+|a\s+|alle?\s+|le\s+|my\s+|mie\s+|für\s+|meine\s+|pour\s+|mes\s+|para\s+|mis\s+)*(?:besties|bestie|best friends|migliori amiche|migliori amici|amiche del cuore)\b/i,'close'],
      [/\b(?:only me|just me|solo io|solo per me|nur ich|nur für mich|seulement moi|juste moi|solo yo|privat[eo]?|private)\b/i,'me'],
      [/\b(?:per\s+le\s+|for\s+my\s+|for\s+)?besties\b/i,'close']];
    VR.forEach(function(x){if(!vis&&x[0].test(t)){vis=x[1];t=t.replace(x[0],' ')}});
    var list=(allF.length?allF:people.slice(1));
    /* friends only after "with", "con", "mit"..., so a name like Al or Mar never eats a date ("dal 3 al 5") */
    var wm=t.match(/\s(?:with|con|insieme a|assieme a|mit|avec|together with)\s/i),wi=wm?wm.index:-1;
    if(wi<0)list=[];
    list.forEach(function(f){var nm=String(f.n||'').trim();if(!nm)return;var first=nm.split(' ')[0];
      [nm,first].some(function(q){var e=q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');var re=new RegExp('(?:\\s*(?:,|\\b(?:with|con|insieme a|assieme a|mit|avec|and|e|ed|y|et|und|plus)\\b))*\\s*\\b'+e+'\\b','i');
        var mm=re.exec(t);if(q.length>1&&mm&&mm.index+mm[0].length>wi+1){ids.push(f.id);names.push(first);t=t.slice(0,mm.index)+' '+t.slice(mm.index+mm[0].length);return true}})});
    t=t.replace(/\s+(?:with|con|insieme|mit|avec)\s*$/i,' ');
    var r=sayParse(t.trim(),T);if(!r)return null;r.vis=vis;r.with=ids;r.withN=names;return r}
  function withFriends(){
    if(!invOk)return '';
    var st=edit!==null?people[0].stays[edit]:null, g={};
    if(st&&st.id)guests.forEach(function(x){if(x.trip_id===st.id)g[x.to_user]=x.status});
    /* friends you can bring along: not the ones switched off, unless already invited to this trip */
    var h='<div class="wf"><div class="tlb">With</div><label class="ivsrch wfq" id="wfql" hidden><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="5" stroke="currentColor" stroke-width="2" fill="none"/><path d="M11 11l3 3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><input id="wfq" type="search" placeholder="Type a name" autocomplete="off" aria-label="Type a friend\u2019s name"></label><div class="wfl">';
    var list=(allF.length?allF:people.slice(1)).filter(function(f){return !MUTE[f.id]||g[f.id]});
    /* already invited first (on the left), then everyone else; a search circle opens a box to type a name */
    list=list.filter(function(f){return g[f.id]}).concat(list.filter(function(f){return !g[f.id]}));
    h+='<button type="button" class="wfb wfs" id="wfs" aria-label="Search friends"><span class="wfplus"><svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="5" stroke="currentColor" stroke-width="2" fill="none"/><path d="M11 11l3 3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></span><b>Search</b></button>';
    list.forEach(function(f){var id=f.id,stt=g[id],k=pidx(id);
      h+='<button type="button" class="wfb'+(stt?' done':wfSel.indexOf(id)>=0?' on':'')+'" data-wf="'+id+'" data-wn="'+esc(fold(f.n))+'"'+(stt?' disabled':'')+'>'+(k>0?face(k,34,false):initials(f,34))+'<b>'+esc(f.n)+'</b>'+(stt?'<i>'+(stt==='accepted'?'joined':stt==='declined'?'not now':'invited')+'</i>':'')+'</button>'});
    return h+'<button type="button" class="wfb wfnew" id="wfnew" aria-label="Invite a new friend"><span class="wfplus">+</span><b>Invite</b></button></div></div>';
  }
  function sendInvites(tripId,ids,city){
    if(!ids.length||!tripId)return;
    api.inviteToTrip(tripId,ids).then(function(){
      ids.forEach(function(u){guests.push({trip_id:tripId,to_user:u,status:'pending'})});
      toast(ids.length===1?'Invite sent':'Invites sent')},function(){toast('Could not send the invite. Check your connection and try again.')});
  }
  /* invite someone who is not on Overlap yet to the trip being added */
  var fMore=false, justSent=false;
  var planTrip=null, planCode='', planData=null, contFound=[], contN=0;
  /* Invite sheet: phone contacts not on Overlap (read once per app start), a search, and who was already sent an invite */
  var ivList=null, ivQ='', ivMsg='';
  function ivSent(){try{return JSON.parse(localStorage.getItem('ov-ivsent')||'{}')}catch(e){return {}}}
  function ivIni(n){var w=String(n||'').trim().split(/\s+/);return ((w[0]||'').charAt(0)+(w.length>1?w[w.length-1].charAt(0):'')).toUpperCase()}
  var ivOpen=false;
  /* contacts already on Overlap, shown first in Invite friends with Add: no title, just the people */
  function onovRows(){if(!contFound.length){try{var c=JSON.parse(localStorage.getItem('ov-onov')||'null');if(c&&Date.now()-c.t<432e5)contFound=c.list||[]}catch(e){}}
    var ids={};people.forEach(function(p){if(p.id)ids[p.id]=1});
    var L=contFound.filter(function(x){return x.status!=='friend'&&!ids[x.id]}),todo=L.filter(function(x){return x.status!=='sent'}).length;
    if(!L.length)return '';
    /* same look as People you may know: a header with the count and an arrow, then friend cards; closed shows the first 3 */
    var card=function(x){var b=x.status==='sent'?'<button type="button" class="padd done" data-creq="'+esc(x.id)+'">Requested</button>':'<button type="button" class="padd" data-creq="'+esc(x.id)+'">'+(x.status==='asked you'?'Accept':'Add')+'</button>';
      return '<div class="ivr">'+fofAv(x,40)+'<b>'+esc(String(x.name||''))+'</b>'+b+'</div>'};
    /* simple list: a title, three friends, then See all */
    return '<p class="ivsh">Already on Overlap</p>'+(ivAll?L:L.slice(0,3)).map(card).join('')
      +(L.length>3&&!ivAll?'<button type="button" class="ivmore" id="ivx">See all '+L.length+' <span>\u25be</span></button>':'')
      +(ivAll&&todo>1?'<button type="button" class="ivmore" id="ivall">Add all '+todo+'</button>':'')}
  var ivAll=false;
  document.addEventListener('click',function(e){if(!e.target.closest('#ivx'))return;tap();ivAll=!ivAll;if($('ivonl'))$('ivonl').innerHTML=onovRows()});
  /* names come from a lookup the server allows only 3 times a day, so the answer is kept for 12 hours */
  function onovLoad(nums){try{var c=JSON.parse(localStorage.getItem('ov-onov')||'null');if(c&&Date.now()-c.t<432e5){contFound=c.list||[];if($('ivonl'))$('ivonl').innerHTML=onovRows();return}}catch(e){}
    if(!api.findByPhones||PRIV&&PRIV.contacts_sync===false)return;api.findByPhones(nums).then(function(list){if(!list||!list.length)return;contFound=list;try{localStorage.setItem('ov-onov',JSON.stringify({t:Date.now(),list:list}))}catch(e){}if($('ivonl'))$('ivonl').innerHTML=onovRows()},function(){})}
  document.addEventListener('click',function(e){if(e.target.closest('#ivall')){e.target.closest('#ivall').remove();document.querySelectorAll('#ivonl .padd:not(.done)').forEach(function(x){x.click()});return}});
  document.addEventListener('click',function(e){var b=e.target.closest('#ivonl .padd:not(.done)');if(!b)return;tap();b.disabled=true;var id=b.getAttribute('data-creq');
    api.requestUser(id).then(function(st){contFound.forEach(function(x){if(x.id===id)x.status=st==='friend'?'friend':'sent'});try{localStorage.setItem('ov-onov',JSON.stringify({t:Date.now(),list:contFound}))}catch(x){}b.textContent=st==='friend'?'Friends!':'Requested';b.classList.add('done');b.disabled=false;log('contact_add');if(st==='friend')reload()},function(){b.disabled=false;toast('Could not send that. Try again.')})});
  function ivRows(){if(ivList===null||(!ivList.length&&!ivMsg))return '<p class="ivhint">Looking at your contacts\u2026</p>';if(ivMsg&&!ivList.length)return '<p class="ivhint">'+esc(ivMsg)+'</p>';
    var q=fold(ivQ.trim()),sent=ivSent(),out=[];
    ivList.forEach(function(c,i){if(out.length>=80||(q&&fold(c.n).indexOf(q)<0))return;
      out.push('<div class="ivr"><span class="ivav ivc'+(i%4)+'">'+esc(ivIni(c.n))+'</span><span class="ivn">'+esc(c.n)+'</span>'+(sent[c.n]?'<span class="ivdone">Sent</span>':'<button type="button" class="ivsend" data-ivs="'+i+'">Send</button>')+'</div>')});
    return out.length?out.join(''):'<p class="ivhint">No contact called \u201c'+esc(ivQ)+'\u201d</p>'}
  /* contacts: the iPhone app reads the numbers, the server says who is on Overlap */
  function findContacts(){if(PRIV&&PRIV.contacts_sync===false){toast('Contacts syncing is off. Turn it on in Settings, More settings.');return}var b=null;if(b){b.disabled=true;b.textContent='Looking\u2026'}
    var done=function(){if(b){b.disabled=false;b.textContent='Find friends in your contacts'}};
    askNums().then(function(r){
      if(!r||r.state!=='granted'){done();toast(r&&r.state==='denied'?'Overlap can\u2019t see your contacts. Allow it in iPhone Settings, Overlap, Contacts.':'Could not read your contacts'+(r&&r.msg?' ('+r.msg+')':''));return}
      contN=(r.numbers||[]).length;return api.findByPhones(r.numbers||[]).then(function(list){done();contFound=list;log('contacts',list.length);sheet='contacts';selD=null;renderSheet()},function(e){done();var m=String(e&&(e.message||e.code)||'').slice(0,90);try{if(api.logError)api.logError('contacts: '+m,'contacts',__BUILD__)}catch(x){}toast('Could not check'+(m?' ('+m+')':'')+'. Try again.')});
    },function(){done();toast('Could not read your contacts')});
  }
  function plansMap(){try{return JSON.parse(localStorage.getItem('ov-plans')||'{}')}catch(e){return {}}}
  function plansSave(m){try{localStorage.setItem('ov-plans',JSON.stringify(m))}catch(e){}}
  /* say "I'm in" to a group plan: it becomes one of my trips (unless I already have one there) */
  function joinPlanNow(code,d){return api.joinPlan(code).then(function(){log('plan_join');
    if(!people[0].stays.some(function(s){return s.a<=d.b&&s.b>=d.a}))addMine({city:d.city,a:d.a,b:d.b,e:'',note:String(d.title||'').slice(0,200)});
    index();renderAll();tap('success');toast('You\u2019re in: '+d.title);reload()})}
  /* an invite link that carries the trip, so the friend can say "I'll be there too" before signing up */
  function tripLink(c,a,b){var l=location.origin+'/?i='+encodeURIComponent(myCode)+(people[0].user?'&u='+encodeURIComponent(people[0].user):'');if(c&&a)l+='&c='+encodeURIComponent(c)+'&a='+a+'&b='+(b||a);return l}
  function tripInviteText(){
    var c=String(($('fc')&&$('fc').value)||'').trim(), link=tripLink(c,ra,rb);
    var when=ra?(rb?range(ra,rb):day(ra)):'';
    /* written as the person inviting: "I'm going to Florence, 21 to 24 Jan. Come with me?" */
    var trip0=c||when?'I\u2019m going to '+(c?c:'')+(c&&when?', ':'')+(when||'')+'. Come with me? ':'';
    return trip0+'Tap to say you\u2019re coming, and we\u2019ll always see when we\u2019re in the same city: '+link;
  }
  function oneTripText(st){
    var link=tripLink(st.city,st.a,st.b);
    if(WT[plang])return fillT({it:'Sarò a {c} {r}.{n} Vieni anche tu? {l}',de:'Ich bin {r} in {c}.{n} Kommst du auch? {l}',fr:'Je serai à {c} {r}.{n} Tu viens aussi ? {l}',es:'Estaré en {c} {r}.{n} ¿Vienes tú también? {l}'}[plang],{c:cityL(st.city,plang),r:rangeL(st.a,st.b,plang),n:st.note?' '+st.note:'',l:link});
    return 'I’ll be in '+st.city+', '+range(st.a,st.b)+'.'+(st.note?' '+st.note:'')+' Coming too? '+link;
  }
  function initials(f,size){if(f.av)return '<img class="avimg" src="'+esc(f.av)+'" alt="'+esc(f.n)+'" style="width:'+size+'px;height:'+size+'px">';return '<span class="ini" style="width:'+size+'px;height:'+size+'px">'+esc(String(f.n||'?').slice(0,2))+'</span>'}
  function pidx(id){for(var k=0;k<people.length;k++)if(people[k].id===id)return k;return -1}
  /* the privacy choices, read first when they are not known yet (null when they cannot be read) */
  function privNow(){if(PRIV)return Promise.resolve(PRIV);if(!api.getPrivacy)return Promise.resolve(null);return api.getPrivacy(people[0].id).then(function(v){if(v&&!PRIV)PRIV=v;return PRIV},function(){return null})}
  /* a trip added without the New trip page (calendar, Me too, a group plan, an invite) follows "New trips seen by";
     when that choice cannot be read it stays private, never the other way round */
  function visOf(ns,P){if(ns.priv!==undefined||ns.close!==undefined)return;var v=P?P.default_vis||'all':'me';ns.priv=v==='me';ns.close=v==='close'}
  function addMine(ns){var known=ns.priv!==undefined||ns.close!==undefined||PRIV;if(known)visOf(ns,PRIV);people[0].stays.push(ns);
    var pr=(known?api.addTrip(ns):privNow().then(function(P){visOf(ns,P);return api.addTrip(ns)})).then(function(id){ns.id=id;placeSoon();return id});keep(pr);return pr}
  function homePlace(){var h=placeInfo(people[0].home);if(h&&!h.whole&&api.setHomePlace)api.setHomePlace(people[0].id,h).catch(function(){});else placeSoon()}
  function placeSoon(){clearTimeout(placeSoon.t);placeSoon.t=setTimeout(syncPlaces,2000)}
  /* colour palettes: each person picks their own, kept on this phone */
  var PALS={"lampone": ["Lampone", "#FFF6F9", "#FF8FB8", "#FFE14D"], "neutro": ["Cielo", "#F3F6FA", "#9EBBE0", "#FFE14D"]};
  function curPal(){var p=document.documentElement.getAttribute('data-pal');return PALS[p]?p:'lampone'}
  function setPal(p){document.documentElement.setAttribute('data-pal',p);try{localStorage.setItem('ovpal',p)}catch(e){}
    var m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content',PALS[p][1]);if(window.ovTheme)window.ovTheme()}
  /* public holidays: a small dark dot on the day, the name in the day sheet; which countries is chosen in Settings (kept on this phone) */
  var HOLC=[['IT','Italy'],['CH','Switzerland'],['DE','Germany'],['AT','Austria'],['FR','France'],['ES','Spain'],['PT','Portugal'],['GB','UK'],['NL','Netherlands'],['BE','Belgium'],['IE','Ireland'],['LU','Luxembourg'],['LI','Liechtenstein'],['DK','Denmark'],['SE','Sweden'],['NO','Norway'],['FI','Finland'],['IS','Iceland'],['PL','Poland'],['CZ','Czechia'],['SK','Slovakia'],['HU','Hungary'],['SI','Slovenia'],['HR','Croatia'],['GR','Greece'],['MT','Malta'],['RO','Romania'],['BG','Bulgaria'],['EE','Estonia'],['LV','Latvia'],['LT','Lithuania'],['US','USA'],['CA','Canada'],['MX','Mexico'],['BR','Brazil'],['AR','Argentina'],['AU','Australia'],['NZ','New Zealand'],['JP','Japan'],['ZA','South Africa']], HOL={}, holAll=false;
  /* holidays: the countries chosen in Settings; if none, the country you live in, and the one your phone's clock is set to */
  var TZC={'Europe/Zurich':'CH','Europe/Rome':'IT','Europe/Berlin':'DE','Europe/Paris':'FR','Europe/London':'GB','Europe/Madrid':'ES','Europe/Vienna':'AT','Europe/Amsterdam':'NL','Europe/Brussels':'BE','Europe/Lisbon':'PT','Europe/Dublin':'IE','Europe/Stockholm':'SE','Europe/Oslo':'NO','Europe/Copenhagen':'DK','Europe/Warsaw':'PL','Europe/Prague':'CZ','Europe/Athens':'GR','Europe/Monaco':'MC','Europe/Luxembourg':'LU','America/New_York':'US','America/Chicago':'US','America/Los_Angeles':'US','America/Denver':'US','America/Toronto':'CA'};
  function holSel(){try{var v=JSON.parse(localStorage.getItem('ov-hol')||'null');if(Array.isArray(v)&&v.length)return v}catch(e){}
    var h=people[0]&&people[0].home,g=h&&GEO[fold(h)],cc=g&&g[2]?String(g[2]).toUpperCase():(h&&ctryOf(h)),tz='';try{tz=TZC[Intl.DateTimeFormat().resolvedOptions().timeZone]||''}catch(e){}
    return [cc,tz].filter(function(c,i,a){return c&&a.indexOf(c)===i&&HOLC.some(function(x){return x[0]===c})})}
  function holSave(l){try{localStorage.setItem('ov-hol',JSON.stringify(l))}catch(e){}}
  /* holidays follow your home country: wait until your profile (and home) has loaded, otherwise none would show */
  var holTry=0;
  function holLoad(){var sel=holSel(),y=n0.getFullYear(),jobs=[];if((!sel.length||!(people[0]&&people[0].home))&&holTry++<20){setTimeout(holLoad,1500);return}HOL={};
    sel.forEach(function(cc){[y,y+1].forEach(function(yr){var k='ov-hd-'+cc+yr,c=null;try{c=JSON.parse(localStorage.getItem(k)||'null')}catch(e){}
      if(c&&Date.now()-c.t<30*864e5){holAdd(cc,c.l);return}
      jobs.push(fetch('https://date.nager.at/api/v3/PublicHolidays/'+yr+'/'+cc).then(function(r){return r.ok?r.json():[]}).then(function(l){
        l=(l||[]).filter(function(x){return x.global!==false}).map(function(x){return [x.date,x.name]});try{localStorage.setItem(k,JSON.stringify({t:Date.now(),l:l}))}catch(e){}holAdd(cc,l)},function(){}))})});
    if(jobs.length)Promise.all(jobs).then(function(){try{renderAll()}catch(e){}});else if(Object.keys(HOL).length&&booted)try{renderAll()}catch(e){}}
  function holAdd(cc,l){(l||[]).forEach(function(x){var a=HOL[x[0]]||(HOL[x[0]]=[]),f=a.filter(function(o){return o.n===x[1]})[0];if(f){if(f.c.indexOf(cc)<0)f.c.push(cc)}else a.push({n:x[1],c:[cc]})})}
  /* saint of the day, small under the holiday; switched on in Public holidays (kept on this phone) */
  function saintsOn(){try{return localStorage.getItem('ov-saints')==='1'}catch(e){return false}}
  function saintHtml(d){if(!saintsOn())return '';var n=saintOf(d);return n?'<p class="hday hsnt">'+esc(n)+'</p>':''}
  function holHtml(d){var a=HOL[d];if(!a||!a.length)return '';return '<p class="hday">'+a.map(function(o){return esc(o.n)+' <i>'+o.c.join(', ')+'</i>'}).join(' · ')+'</p>'}
  /* public holidays: only the countries chosen, plus Other to open the full list */
  function holBtns(){var sel=holSel();return HOLC.filter(function(x){return holAll||sel.indexOf(x[0])>=0}).sort(function(a,b){return (sel.indexOf(b[0])>=0)-(sel.indexOf(a[0])>=0)}).map(function(x){return '<button type="button" data-hol="'+x[0]+'"'+(sel.indexOf(x[0])>=0?' class="on"':'')+'><b class="hck">\u2713</b>'+x[1]+'</button>'}).join('')+(holAll?'':'<button type="button" class="holx" data-holx="1">'+(sel.length?'Other\u2026':'Choose countries')+'</button>')}
  function holPicker(){holAll=false;return '<label class="palsl">Public holidays</label><div class="holcs" id="holcs">'+holBtns()+'</div>'}
  function palPicker(first){var c=curPal();return '<label class="palsl">Colours</label><div class="pals" id="pals">'+Object.keys(PALS).map(function(k){var v=PALS[k];
    return '<button type="button" data-p="'+k+'"'+(k===c?' class="on"':'')+'><i><b style="background:'+v[2]+'"></b><b style="background:'+v[3]+'"></b></i>'+v[0]+'</button>'}).join('')+(first?'':'<button type="button" class="nsw" id="nsw" role="switch" aria-label="Night" aria-checked="'+isNight()+'"><span>'+NSUN+'</span><span>'+NMOON+'</span></button>')+'</div>'}
  function isNight(){return document.documentElement.getAttribute('data-theme')==='dark'}
  document.addEventListener('click',function(e){var b=e.target.closest('#nsw');if(!b)return;tap();var on=!isNight();try{localStorage.setItem('ov-night',on?'1':'0')}catch(x){}if(window.ovTheme)window.ovTheme();b.setAttribute('aria-checked',String(on))});
  var NSUN='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400"/></svg>',NMOON='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.200A8.200 8.200 0 1 1 9.800 4a6.600 6.600 0 0 0 10.200 10.200z"/></svg>';
  /* night mode: a sun and moon switch on the Colours row; until it is touched Overlap follows the iPhone's light or dark setting, then it keeps the choice on this phone */
  /* privacy choices, each behind its own page like Instagram, so nobody changes them by mistake */
  var PVKEYS=['default_vis','contacts_sync','suggestable','photo_public'];
  var PVDEF={
    default_vis:{t:'New trips seen by',n:'Who sees a trip when you add it. You can still change it on each trip.',o:[['all','All friends','All your friends'],['close','Only Besties','Friends in Besties'],['me','Only me','Nobody else']]},
    contacts_sync:{t:'Contacts syncing',n:'Overlap checks which of your contacts are already on it, and tells you when one joins. Names stay on your phone; numbers are kept only as scrambled codes.',o:[[true,'On','Find friends from your contacts'],[false,'Off','Codes are deleted and nothing is checked']]},
    suggestable:{t:'Suggest me to friends of friends',n:'Friends of your friends can see you in People you may know. They see your name, photo and city, never your trips.',o:[[true,'On','Easier for friends to find you'],[false,'Off','You are not suggested']]},
    photo_public:{t:'Profile photo',n:'People you may know are friends of your friends, and people who have your number.',o:[[true,'Friends and people you may know','So people recognise you'],[false,'Only friends','Others see your initials']]}
  };
  /* under the photo: the real choice from Settings, More settings, Profile photo (nothing until it is known) */
  function photoSeen(){return !PRIV?'':pvVal('photo_public')?'Friends and people you may know see it':'Only your friends see it'}
  /* the phone's own answer about contacts, remembered each time Overlap asks ('granted', 'denied', '' = never asked here) */
  function cPerm(){return lsGet('ov-cperm')||(lsGet('ov-onov')?'granted':'')}
  function cKeep(x){if(x&&(x.state==='granted'||x.state==='denied'))lsSet('ov-cperm',x.state);return x}
  function askNums(){return api.contactNumbers().then(cKeep)}
  function askPeople(){return api.contactPeople().then(cKeep)}
  /* syncing is on only when the person wants it AND the phone gave access */
  function cOn(){return pvVal('contacts_sync')&&!!api.contactsSupported&&cPerm()==='granted'}
  function cLabel(){return !api.contactsSupported?'In the iPhone app':!pvVal('contacts_sync')?'Off':cOn()?'On':cPerm()==='denied'?'No access':'Allow access'}
  function pvVal(k){var P=PRIV||{};if(k==='default_vis')return P.default_vis||'all';if(k==='suggestable'&&suggestOn===false)return false;return P[k]!==false}
  /* small icons for the Settings list (shown only in the icon version) */
  var SIC={eye:'<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18"/><path d="M10.6 6.1A9.8 9.8 0 0 1 12 6c5.5 0 9 6 9 6a15 15 0 0 1-2.6 3.3M6.6 7.6C4.3 9.1 3 12 3 12s3.5 6 9 6c1.6 0 3-.4 4.2-1"/></svg>',clock:'<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',help:'<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14"/><path d="M12 17h.01"/></svg>',trash:'<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>',send:'<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/></svg>',more:'<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg>',info:'<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>',out:'<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l-4-4 4-4M6 12h10"/></svg>'};
  /* city from the phone's time zone (Europe/Zurich -> Zurich), no location needed */
  function tzCity(){try{var z=Intl.DateTimeFormat().resolvedOptions().timeZone||'';var c=z.split('/').pop().replace(/_/g,' ');return /^[A-Z]/.test(c)&&z.indexOf('/')>0&&!/^Etc/.test(z)?c:''}catch(e){return ''}}
  function homeList(){var t=tzCity();return (t?[t]:[]).concat(COMMON.filter(function(c){return c!==t}))}
  /* one-off: ask the phone where it is and turn that into a city name */
  function locate(btn,done){
    var e=$('err'),old=btn.textContent;
    if(!navigator.geolocation){e.textContent='Location is not available here. Tap a city instead.';return}
    btn.textContent='📍 Finding you…';
    navigator.geolocation.getCurrentPosition(function(p){
      var la=p.coords.latitude,lo=p.coords.longitude;
      fetch('https://photon.komoot.io/reverse?lat='+la+'&lon='+lo+'&lang=en').then(function(r){return r.json()}).then(function(j){
        var f=(j.features||[])[0],q=f&&f.properties||{},c=q.city||q.town||q.village||(q.osm_key==='place'?q.name:'');
        btn.textContent=old;
        if(!c){e.textContent='Could not tell your city. Tap one instead.';return}
        GEO[c]=GEO[c]||[la,lo,q.countrycode||''];if(!GEO[c][2]&&q.countrycode)GEO[c][2]=q.countrycode;saveGeo();e.textContent='';done(c);
      }).catch(function(){btn.textContent=old;e.textContent='Could not tell your city. Tap one instead.'});
    },function(){btn.textContent=old;e.textContent='Location is off for Overlap. Tap a city instead.'},{timeout:10000,maximumAge:600000});
  }
  function citySug(inp,box,local,pick,loc){
    var tm=null, n=0;
    function chips(list){box.setAttribute('data-h',inp.value?'Cities':'Recent');box.innerHTML=(loc?'<button type="button" class="loc" data-loc="1" aria-label="Use my location"><svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21 3 3 10.5l7.2 2.3L12.5 20z"/></svg>My location</button>':'')+(box.classList.contains('sugl')&&list.length?'<p class="sugh">'+(inp.value?'Cities':'Suggestions')+'</p>':'')+list.slice(0,inp.value?8:box.classList.contains('sugl')?6:40).map(function(o){return '<button type="button" data-c="'+esc(o.c)+'"'+(fold(o.c)===fold(inp.value)?' class="on"':'')+'>'+(box.classList.contains('sugl')?'<i class="sfl">'+cFlag(o.c)+'</i>':'')+esc(o.c)+(o.w?' <small>'+esc(o.w)+'</small>':'')+'</button>'}).join('')}
    function run(){
      var v=fold(inp.value), all=local(), exact=all.some(function(c){return fold(c)===v}), base=all.filter(function(c){return !v||exact||fold(c).indexOf(v)===0}).map(function(c){return {c:c}});
      var cn=v.length>2&&CTRY[v]&&CTRYN[CTRY[v]];if(cn){base=base.filter(function(o){return fold(o.c)!==fold(cn)});base.unshift({c:cn,w:'Country'})}
      var alv=SAY_ALIAS[String(inp.value).trim().toLowerCase()]||SAY_ALIAS[v];if(alv&&!base.some(function(o){return fold(o.c)===fold(alv)}))base.unshift({c:alv});
      chips(base);clearTimeout(tm);
      if(v.length<2||exact)return;
      var my=++n;
      tm=setTimeout(function(){photon(inp.value.trim(),6).then(function(r){
        if(my!==n)return;var seen={};base.forEach(function(o){seen[fold(o.c)]=1});
        chips(base.concat(r.filter(function(o){return !seen[fold(o.c)]})));
      })},250);
    }
    inp.addEventListener('input',run);
    box.onclick=function(e){var b=e.target.closest('button');if(!b)return;
      if(b.getAttribute('data-loc')){locate(b,function(c){inp.value=c;run();if(pick)pick()});return}
      inp.value=b.getAttribute('data-c');run();if(pick)pick()};
    run();
  }
  /* your trips that share real days with a..b (arriving the day you leave another place is not a clash) */
  function clashes(a,b,skip){return people[0].stays.filter(function(x){return skip.indexOf(x)<0&&((x.a<b&&x.b>a)||(x.a===a&&x.b===b))}).sort(function(x,y){return x.a<y.a?-1:1})}
  function clashTxt(cls){return cls.length===1?'You\u2019re in '+esc(cls[0].city)+' on '+range(cls[0].a,cls[0].b)+'.':'You\u2019re in '+cls.slice(0,2).map(function(x){return esc(x.city)+' ('+range(x.a,x.b)+')'}).join(' and ')+(cls.length>2?' and '+(cls.length-2)+' more places':'')+' on some of these days.'}
  /* one place at a time (Dec 2026): the new trip takes a..b, the others make room. Cut short, split in two around it, or, if fully covered, moved to Deleted trips */
  function makeRoom(a,b,own){var me=people[0];clashes(a,b,own?[own]:[]).forEach(function(x){var L=x.a<a,R=x.b>b;
    if(!L&&!R){var i=me.stays.indexOf(x);if(i>=0)me.stays.splice(i,1);binAdd(x);if(x.id)keep(api.deleteTrip(x.id));return}
    if(L&&R){var rest={city:x.city,a:addDays(b,1),b:x.b,e:x.e,note:x.note,priv:x.priv,close:x.close,nowork:x.nowork,maybe:x.maybe};x.b=addDays(a,-1);if(x.id)keep(api.updateTrip(x.id,x));addMine(rest);return}
    /* the old trip ends the day before and starts again the day after, so the new place keeps all its days */
    if(L)x.b=addDays(a,-1);else x.a=addDays(b,1);if(x.id)keep(api.updateTrip(x.id,x))})}
  var binMsg='',binAsk=-1;
  var alKeep='';
  function saveTrip(){
    var c=cap($('fc').value), a=ra||'', b=rb||a;
    /* a city written in another language (Atene, Parigi, Monaco di Baviera): ask once if it means the English name (Dec 2026) */
    var al=c&&(SAY_ALIAS[String(c).trim().toLowerCase()]||SAY_ALIAS[fold(c)]);
    if(al&&al!==c&&alKeep!==c){var er=$('err');er.innerHTML='<span class="alq">Did you mean <b>'+esc(al)+'</b>?</span><span class="alb"><button type="button" class="padd" id="alyes">Yes, '+esc(al)+'</button><button type="button" class="ghost nn" id="alno">Keep \u201c'+esc(c)+'\u201d</button></span>';
      $('alyes').onclick=function(){tap();$('fc').value=al;er.textContent='';try{tcSum()}catch(e){}saveTrip()};$('alno').onclick=function(){tap();alKeep=c;er.textContent='';saveTrip()};return}
    /* something missing: open the card that needs it instead of a message (Dec 2026) */
    if(!c){if(document.querySelector('#sheet .tcard')){tcOpen('w');try{$('fc').focus()}catch(e){}return}$('err').textContent='Add a city.';return}
    if(!ISO.test(a)){if(document.querySelector('#sheet .tcard')){tcOpen('d');return}$('err').textContent='Tap the day you arrive in the calendar.';return}
    if(!ISO.test(b)||b<a){$('err').textContent='The last day is before the first one.';return}
    /* a clash is only real days shared: arriving on the day you leave another place is a normal travel day */
    var eid=edit!==null&&people[0].stays[edit]?people[0].stays[edit].id:null;
    var cls=clashes(a,b,people[0].stays.filter(function(x,j){return j===edit||(eid&&x.id===eid)})),clash=cls[0];
    if(clash&&!saveTrip.ok){
      /* say every trip it clashes with, close the keyboard so nothing covers it, and make it blink so a second tap on Add is never silent */
      try{if(document.activeElement&&document.activeElement.blur)document.activeElement.blur()}catch(e){}
      $('err').innerHTML='<span class="clash">'+clashTxt(cls)+'<span class="clb"><button type="button" id="clyes">Replace those days</button><button type="button" id="clno">Change dates</button></span></span>';
      var cb=$('err').firstChild;cb.classList.remove('blink');void cb.offsetWidth;cb.classList.add('blink');
      $('clyes').onclick=function(){tap();var own=edit!==null?people[0].stays[edit]:null;makeRoom(a,b,own);if(own)edit=people[0].stays.indexOf(own);saveTrip.ok=true;saveTrip();saveTrip.ok=false};
      try{$('err').scrollIntoView({behavior:'smooth',block:'center'})}catch(e){}
      $('clno').onclick=function(){$('err').textContent='';if($('chg'))$('chg').click()};
      return;
    }
    var bt=$('save');
    bt.disabled=false;
    /* a double tap while the city is being checked must not save the trip twice: only the last tap counts */
    var tok=saveTrip.tok=(saveTrip.tok||0)+1;
    checkCity($('fc'),c,function(r){if(tok!==saveTrip.tok||sheet!=='add')return;
    c=r;
    var e=emoFor(0,c), ns={city:c,a:a,b:b,e:e,note:String($('fnote').value||'').trim().slice(0,200),priv:visSel==='me',close:visSel==='close',nowork:visSel==='friends',maybe:mbSel}, old=edit!==null?people[0].stays[edit]:null;
    var inv=ns.priv?[]:wfSel.slice();wfSel=[];mbSel=false;
    ns.hide=hideSel.slice();
    if(old){ns.id=old.id;var ei=edit;people[0].stays[ei]=ns;keep(api.updateTrip(old.id,ns).then(placeSoon));if(String(old.hide||[])!==String(ns.hide))keep(api.setTripHidden(old.id,ns.hide));sendInvites(old.id,inv,c);
      undoToast('Trip saved',function(){var k=people[0].stays.indexOf(ns);if(k<0)return;people[0].stays[k]=old;keep(api.updateTrip(old.id,old));index();renderAll()})}
    else{
      var ron=$('frep')&&$('frep').querySelector('.on'), every=ron?+ron.getAttribute('data-r'):0;
      try{sessionStorage.removeItem('ov-say')}catch(e){}
      var made=addMine(ns);made.then(function(id){sendInvites(id,inv,c);if(id&&ns.hide.length)keep(api.setTripHidden(id,ns.hide))});
      var cp0=calPref();if(calOn)calOpen(ns,cp0.k);calOn=false;
      undoToast('Trip added',function(){var k=people[0].stays.indexOf(ns);if(k>=0)people[0].stays.splice(k,1);made.then(function(id){if(id)keep(api.deleteTrip(id))});index();renderAll()});
      if(every){var lim=addDays(a,92);for(var k=every;addDays(a,k)<=lim;k+=every){var cp={city:c,a:addDays(a,k),b:addDays(b,k),e:e,note:ns.note,priv:ns.priv,close:ns.close,nowork:ns.nowork,maybe:ns.maybe};if(clashes(cp.a,cp.b,[]).length)continue;addMine(cp)}}
    }
    
    edit=null;index();
    selC=null;selP=null;sheet=null;selD=null;var p=parts(a);vy=p.y;vm=p.m;tab='cal';renderAll();
    requestAnimationFrame(function(){var c=document.querySelector('#grid .cell[data-d="'+a+'"]');if(c)window.scrollTo({top:Math.max(0,c.getBoundingClientRect().top+window.scrollY-stickH()-60),behavior:'smooth'});else top0()});
    });
  }
  /* username is required once the database has the column; returns true when nothing is left to save */
  /* while you type a username: free, or taken with a free one to tap instead */
  var unT=null,unTaken={};
  function userLive(){var i=$('fu'),o=$('fus');if(!i||!o||!people[0].userCol)return;
    var run=function(){clearTimeout(unT);var un=String(i.value||'').trim().replace(/^@/,'').toLowerCase();
      if(un!==i.value.replace(/^@/,''))i.value=un;
      if(!un||un===(people[0].user||'')){o.className='ust';o.textContent='';return}
      if(!/^[a-z0-9._]{3,20}$/.test(un)){o.className='ust no';o.textContent=un.length<3?'At least 3 letters':'Only letters, numbers, dots and underscores';return}
      o.className='ust';o.textContent='Checking\u2026';
      unT=setTimeout(function(){api.searchPeople(un).then(function(list){if(i.value!==un)return;
        var used={};list.forEach(function(x){if(x.username)used[String(x.username).toLowerCase()]=1});
        if(!used[un]&&!unTaken[un]){o.className='ust ok';o.innerHTML='\u2713 @'+esc(un)+' is available';return}
        var alt=[un+'_',un+'.'+(String(people[0].home||'').toLowerCase().replace(/[^a-z]/g,'').slice(0,6)||'x'),un+'1',un+'2',un+'_1'].filter(function(x){return x.length<=20&&/^[a-z0-9._]{3,20}$/.test(x)&&!used[x]&&!unTaken[x]})[0];
        o.className='ust no';o.innerHTML='@'+esc(un)+' is already taken'+(alt?'. <button type="button" class="ualt" data-u="'+esc(alt)+'">Use @'+esc(alt)+'</button>':'');
        var b=o.querySelector('.ualt');if(b)b.onclick=function(){tap();i.value=b.getAttribute('data-u');run()}},function(){o.className='ust';o.textContent=''})},350)};
    i.addEventListener('input',run);if(i.value&&i.value!==(people[0].user||''))run()}
  function userOk(again){
    if(!$('fu')||!people[0].userCol)return true;
    var un=String($('fu').value||'').trim().replace(/^@/,'').toLowerCase();
    if(un===(people[0].user||'')&&un)return true;
    if(!/^[a-z0-9._]{3,20}$/.test(un)){$('err').textContent='Pick a username: 3 to 20 letters, numbers, dots or underscores.';return false}
    if($('fus')&&/\bno\b/.test($('fus').className)){$('err').textContent='Pick another username first.';try{$('fu').focus()}catch(e){}return false}
    /* the button says it is working, and a slow connection ends in a clear message instead of nothing */
    if(userOk.busy)return false;userOk.busy=true;var btn=$('savew')||$('saveh'),lbl=btn&&(btn.id==='savew'?'Start':btn.textContent),fin=false,end=function(){fin=true;userOk.busy=false;if(btn&&btn.isConnected){btn.disabled=false;btn.textContent=lbl}};
    if(btn){btn.disabled=true;btn.textContent='One moment\u2026'}
    setTimeout(function(){if(!fin){end();if($('err'))$('err').textContent='Overlap could not be reached. Check your connection and tap again.'}},15000);
    api.setUsername(uid,un).then(function(){if(fin)return;end();people[0].user=un;again()},function(e){if(fin)return;end();$('err').textContent=e&&e.code==='23505'?(unTaken[un]=1,$('fu')&&$('fu').dispatchEvent(new Event('input')),'@'+un+' is already taken. Pick another.'):'Could not save the username. Try again.'});
    return false;
  }
  function welUser(n,again){var base=slug(n).replace(/^[._]+|[._]+$/g,'');if(base.length<3)base=(base+'friend').slice(0,12);
    var tries=[base,base+(10+Math.floor(Math.random()*89)),base+(100+Math.floor(Math.random()*899)),base+'.'+(1000+Math.floor(Math.random()*8999))],btn=$('savew');
    if(btn){btn.disabled=true;btn.textContent='One moment\u2026'}
    var go=function(k){if(k>=tries.length){if(btn){btn.disabled=false;btn.textContent='Start'}$('err').textContent='Could not finish. Tap Start again.';return}
      api.setUsername(uid,tries[k]).then(function(){people[0].user=tries[k];if(btn){btn.disabled=false;btn.textContent='Start'}again()},function(e){if(e&&e.code==='23505')go(k+1);else{if(btn){btn.disabled=false;btn.textContent='Start'}$('err').textContent='Overlap could not be reached. Check your connection and tap again.'}})};
    go(0)}
  function saveWelcome(){
    /* a brand new account: no 'we updated our privacy policy', and old notices start as read */
    lsSet('ov-pp1220','1');if(!lsGet('ov-fresh'))lsSet('ov-fresh',String(Date.now()));
    var n=String($('fn').value||'').trim().slice(0,40), c=cap($('fw').value);
    /* photo optional at sign-up (was required, Dec 2026) */
    if(false){var wa=document.querySelector('#sheet .welav');if(wa){wa.classList.remove('need');void wa.offsetWidth;wa.classList.add('need')}var wt=document.querySelector('#sheet .welavt');if(wt)wt.textContent='Add a photo to start';$('err').textContent='Add a photo first, so friends know it\u2019s you.';try{wa.scrollIntoView({block:'center'})}catch(e){}return}
    if(!n){fieldErr('fn','Add your name, so friends know who you are.');return}
    if(!c){fieldErr('fw','Type your city or tap one above.');return}
    var raw=$('fp')&&$('fp').value;
    if(String(raw||'').replace(/\D/g,'').length<7){fieldErr('fp','Add your WhatsApp number, so friends can message you.');return}
    var ph=myPhone(raw,cityCC[fold(c)]);if(!ph){fieldErr('fp','Check the number and its country code, like +41 79 123 45 67.');return}
    if($('fp'))$('fp').value=phoneNice(ph);
    if(!userOk(saveWelcome))return;
    welPend={n:n,c:c,ph:ph};
    /* no username asked: made from the name (lucia, lucia27...), changeable later in Settings */
    if(people[0].userCol&&!people[0].user){welUser(n,saveWelcome);return}
    lsSet('ov-born',T);
    /* nothing is saved yet: the number is shown first, and saved when the person says it is theirs */
    checkCity($('fw'),c,function(r){welPend={n:n,c:r,ph:ph};sheet='wacheck';selD=null;renderSheet()});
  }
  function welSave(){var w=welPend;if(!w)return;welPend=null;
    people[0].home=w.c;people[0].full=w.n;people[0].phone=w.ph;keep(api.saveProfile(uid,{name:w.n,home:w.c,phone:w.ph}).then(homePlace));index();
      /* straight to the first trip: with one trip in, the first overlap can show up at once */
      askAlertsOnce(true);
      /* new people start on Friends, to add the friend who invited them; a request already waiting opens first */
  }
  /* after the welcome form: the number is confirmed with one tap, then Friends */
  var welPend=null;
  /* the welcome window asks for a photo: tap the face to add one */
  function welAv(){var has=!!people[0].av;return '<label class="avbig avpick avtap welav" aria-label="'+(has?'Change photo':'Add a photo')+'">'+(has?face(0,96,false):'<svg class="welsil" viewBox="0 0 64 64" width="96" height="96" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="#E7E1E4"/><circle cx="32" cy="25" r="11" fill="#fff"/><path d="M12 54c3-10 11-15 20-15s17 5 20 15" fill="#fff"/></svg>')+(has?'':'<span class="avplus">+</span>')+'<input class="avin" type="file" accept="image/*" hidden></label><span class="welavt">'+(has?'Looking good':'Add a photo')+'</span>'}
  /* first launch in 3 steps (Dec 2026): 1 you (name, city, number), 2 the first trip, 3 friends.
     Before them, tour(): how Overlap works, on an example calendar */
  var onbS=0;
  function onbDots(n){return '<div class="onbd">'+[1,2,3].map(function(k){return '<span class="'+(k===n?'on':k<n?'done':'')+'"></span>'}).join('')+'<i>'+n+' of 3</i></div>'}
  function afterWelcome(){sheet=null;renderSheet();tab='cal';var nb=$('newbie');if(nb)nb.hidden=true;renderAll();top0();log('onb',2);
    setTimeout(function(){onbS=2;try{$('add').click()}catch(e){onbS=3;onbFriends()}},250)}
  function onbEnd(){onbS=0;tab='cal';renderAll();top0();if(showReqs())onbS=4}
  /* step 3: a page of our own before the iPhone asks, so people know why and what to tap */
  function onbFriends(){log('onb',3);
    var next=function(){welFriends(function(found){if(found){onbEnd();return}
      /* nobody found: invite them, with the code */
      tab='cal';renderAll();onbS=4;sheet='invite';selD=null;renderSheet()})};
    if(!(api.contactsSupported&&api.contactNumbers&&!(PRIV&&PRIV.contacts_sync===false))||lsGet('ov-conask')){next();return}
    var inv=requests.length?esc(String(requests[0].from_name||'').split(' ')[0]):'';
    var el=document.createElement('div');el.className='welfr onbc';el.id='welfr';
    el.innerHTML=onbDots(3)+'<b class="welh">Find your friends</b><i class="welp">'+(inv?inv+' invited you. Your other friends are probably in your phone too.':'Most of your friends are already in your phone. Overlap shows you who is here, in one tap.')+'</i>'
      +'<div class="welfl"><p class="onbt"><b>Nobody is messaged.</b> Overlap never writes to your contacts.</p><p class="onbt"><b>Names stay on your phone.</b> Only numbers are checked, as scrambled codes.</p><p class="onbt"><b>On the next screen tap \u201cAllow Full Access\u201d</b> to find them all.</p></div>'
      +'<button type="button" class="add hd" id="onbgo">Continue</button><button type="button" class="ghost nn" id="onbno">Not now</button>';
    document.body.appendChild(el);
    el.addEventListener('click',function(e){var go=e.target.closest('#onbgo'),no=e.target.closest('#onbno');if(!go&&!no)return;tap();lsSet('ov-conask','1');log(go?'onb_contacts_go':'onb_contacts_no','');el.remove();
      if(go){next();return}
      tab='cal';renderAll();onbS=4;sheet='invite';selD=null;renderSheet()})}
  /* how Overlap works, before anything is asked: the real calendar with an example trip, all dark except the part being explained.
     The example is drawn by the calendar's own code and copied into a layer on top, so it always looks like the app and never touches the person's data */
  function tourPage(){
    var t0=new Date(T+'T12:00'),mon=addDays(T,7-(t0.getDay()+6)%7);
    /* a week that sits inside one month, so the trip is one single band */
    while(addDays(mon,1).slice(0,7)!==addDays(mon,4).slice(0,7))mon=addDays(mon,7);
    var a=addDays(mon,1),b=addDays(mon,4),keep=[people,onlyMe,selP,selC,selD,tab,UP,sheet,sHist.slice(),sLast],km=[meetF,meetC,meetA,meetB,meetD,meetW,meetPlain,meetK,mEdited,pgrp,shoOpen];
    var fr=function(id,n,home){return {id:id,n:n,full:n,home:home,phone:'',av:'',stays:[]}};
    var c=null,shM=null,shS=null,fc=null,yo=null,mp=mePast,sn=lsGet('ov-ovseen');
    try{
      /* a lived-in calendar: home, a trip with one friend, a trip with another, a trip alone */
      people=[{id:'t0',n:'You',full:'Sofia Rossi',user:'sofia',home:'Zurich',av:'',stays:[{id:'t1',city:'Florence',a:a,b:b},{id:'t5',city:'Paris',a:addDays(mon,9),b:addDays(mon,11)},{id:'t6',city:'London',a:addDays(mon,18),b:addDays(mon,20)}]},Object.assign(fr('t2','Anna','Florence'),{stays:[{id:'t7',city:'Rome',a:addDays(mon,9),b:addDays(mon,12)},{id:'t8',city:'Madrid',a:addDays(mon,17),b:addDays(mon,20)}]}),fr('t3','Luca','Paris'),fr('t4','Giulia','Rome')];
      onlyMe=false;selP=selC=selD=null;tab='cal';index();renderPills();renderGrid();
      c=$('app').cloneNode(true);
      /* more of the real app, drawn by its own code: the message to a friend, your trips as a text, and one friend's calendar */
      var grab=function(){renderSheet();var x=$('sheet').cloneNode(true);x.hidden=false;
        ['#bk','#mdays','#mwhat','.mbar2','.shlg','.tch'].forEach(function(q){[].forEach.call(x.querySelectorAll(q),function(y){var t=y.closest('.tcard')||y;t.remove()})});return x};
      try{sHist=[];sLast=null;meetF=1;meetC='Florence';meetA=a;meetB=b;meetD=null;meetW=-1;meetPlain=false;sheet='meet';shM=grab()}catch(e){shM=null}
      try{sHist=[];sLast=null;pgrp='all';shoOpen=null;sheet='share';shS=grab()}catch(e){shS=null}
      try{sheet=null;selP=1;index();renderPills();renderGrid();fc=$('app').cloneNode(true)}catch(e){fc=null}
      /* sharing starts from the You page, so that page is behind it, with its share arrow ringed */
      try{selP=null;tab='me';mePast=false;index();renderTabs();renderMe();yo=$('app').cloneNode(true);var ya=yo.querySelector('#meshare');if(ya)ya.classList.add('tourring')}catch(e){yo=null}
    }catch(e){c=null}
    people=keep[0];onlyMe=keep[1];selP=keep[2];selC=keep[3];selD=keep[4];tab=keep[5];UP=keep[6];sheet=keep[7];sHist=[];sLast=null;
    meetF=km[0];meetC=km[1];meetA=km[2];meetB=km[3];meetD=km[4];meetW=km[5];meetPlain=km[6];meetK=km[7];mEdited=km[8];pgrp=km[9];shoOpen=km[10];mePast=mp;
    try{index();renderTabs();renderMe();if(sn)lsSet('ov-ovseen',sn);else localStorage.removeItem('ov-ovseen')}catch(e){}
    try{renderSheet()}catch(e){}
    sHist=keep[8];sLast=keep[9];
    try{renderPills();renderGrid()}catch(e){}
    if(!c)return null;
    [c,fc,yo].forEach(function(v){if(!v)return;
      ['#emtcal','#reqs','#onb','#getapp','#alerts','#ctip','#calconn','#list'].forEach(function(q){var x=v.querySelector(q);if(x)x.remove()});
      [].forEach.call(v.querySelectorAll('.badge,.bdg,.cnt'),function(x){x.remove()})});
    return {el:c,fc:fc,yo:yo,shM:shM,shS:shS,a:a,b:b,end:addDays(mon,27)}}
  function tour(){
    if(lsGet('ov-tour'))return;
    var pg=null;try{pg=tourPage()}catch(e){}
    if(!pg)return;lsSet('ov-tour','1');
    var el=document.createElement('div');el.className='tour';el.id='tour';el.setAttribute('role','dialog');el.setAttribute('aria-label','How Overlap works');
    var still=function(x,c){x.hidden=false;x.setAttribute('aria-hidden','true');x.classList.add(c);try{x.inert=true}catch(e){}el.appendChild(x)};
    [pg.el,pg.fc,pg.yo].forEach(function(x){if(x)still(x,'tourpg')});
    [pg.shM,pg.shS].forEach(function(x){if(x){x.style.cssText='';still(x,'toursh');x.hidden=true}});
    var hole=document.createElement('div'),box=document.createElement('div');hole.className='tourh';box.className='tourb';el.appendChild(hole);el.appendChild(box);
    document.body.appendChild(el);
    /* the days start right under the weekdays */
    [pg.el,pg.fc].forEach(function(v){if(!v)return;var hd=v.querySelector('.top .calstick'),cd=v.querySelector('#v-cal>.calcard');
      if(hd&&cd){cd.classList.add('fused');var g0=cd.getBoundingClientRect().top-hd.getBoundingClientRect().bottom;cd.style.marginTop=Math.round((parseFloat(getComputedStyle(cd).marginTop)||0)-g0)+'px'}});
    var all=function(q){return [].slice.call(pg.el.querySelectorAll(q))};
    /* first a hello that says this is a quick tour, in the middle of the screen with nothing lit, then the three parts */
    var S=[
      {hi:1,h:'Welcome to Overlap',t:'It shows when you and your friends will be in the same city, so you can meet.</p><p>Here\u2019s a quick tour.'},
      {q:function(){return all('#tadd')},p:6,r:30,h:'Add your trips',t:'Just the city and the dates. Only friends you accept can see them.'},
      {q:function(){return all('#grid .cell[data-d]').filter(function(x){var d=x.getAttribute('data-d');return d>=pg.a&&d<=pg.b})},p:5,r:18,h:'Yellow is an overlap',t:'You and your friend Anna are both in Florence on these days.'},
      {on:pg.shM,sh:1,q:function(){return [pg.shM]},p:0,r:26,h:'Message in one tap',t:'A direct link to WhatsApp, Messages and more.'},
      {on:pg.fc,pg:1,q:function(){return [].slice.call(pg.fc.querySelectorAll('#pills [data-pi="1"],#grid .cell[data-d]')).filter(function(x){var d=x.getAttribute('data-d');return !d||d<=pg.end})},p:6,r:26,h:'See a friend\u2019s calendar',t:'Tap a face, like Anna\u2019s, to see where they\u2019ll be.'},
      {on:pg.yo&&pg.shS,sh:1,you:1,q:function(){return [pg.shS]},p:0,r:26,h:'Share your trips as a text',t:'On the You page, tap the arrow. Friends don\u2019t need the app to read it.'}].filter(function(x){return !('on' in x)||x.on}),k=0;
    var place=function(){var W=window.innerWidth,H=window.innerHeight;
      if(S[k].hi){hole.style.cssText='left:'+W/2+'px;top:'+H/2+'px;width:0;height:0';box.style.bottom='auto';box.style.top=Math.round((H-box.offsetHeight)/2)+'px';return}
      var l=S[k].q();if(!l.length){return}
      var R=l.map(function(x){return x.getBoundingClientRect()}),x1=Math.min.apply(0,R.map(function(r){return r.left})),y1=Math.min.apply(0,R.map(function(r){return r.top})),x2=Math.max.apply(0,R.map(function(r){return r.right})),y2=Math.max.apply(0,R.map(function(r){return r.bottom})),p=S[k].p;
      x1=Math.max(6,x1-p);x2=Math.min(W-6,x2+p);y1-=p;y2+=p;
      hole.style.cssText='left:'+x1+'px;top:'+y1+'px;width:'+(x2-x1)+'px;height:'+(y2-y1)+'px;border-radius:'+S[k].r+'px';
      if((y1+y2)/2<H*.55){box.style.top=Math.min(y2+30,H-box.offsetHeight-28)+'px';box.style.bottom='auto'}else{box.style.top='auto';box.style.bottom=Math.min(H-y1+30,H-box.offsetHeight-24)+'px'}};
    var show=function(){var s=S[k],last=k===S.length-1;[pg.shM,pg.shS].forEach(function(x){if(x)x.hidden=x!==s.on});if(pg.fc)pg.fc.hidden=!s.pg;if(pg.yo)pg.yo.hidden=!s.you;pg.el.hidden=!!(s.pg||s.you);document.body.classList.toggle('oncal',!s.you);
      box.innerHTML='<b>'+s.h+'</b><p>'+s.t+'</p><div class="tourf"><span class="tourd">'+(s.hi?'':S.slice(1).map(function(x,i){return '<i'+(i+1===k?' class="on"':'')+'></i>'}).join(''))+'</span>'+(last?'':'<button type="button" class="tours" id="tourx">Skip</button>')+'<button type="button" class="tourn" id="tourn">'+(last?'Start':s.hi?'Show me':'Next')+'</button></div>';
      box.classList.remove('in');void box.offsetWidth;box.classList.add('in');place();log('tour',k)};
    var end=function(){window.removeEventListener('resize',place);el.remove();document.body.classList.toggle('oncal',tab==='cal')};
    el.addEventListener('click',function(e){if(e.target.closest('#tourx')){tap();log('tour_skip',k);end();return}if(e.target.closest('#tourn')){tap();if(k<S.length-1){k++;show()}else end()}});
    window.addEventListener('resize',place);show();setTimeout(place,350)}
  /* the first trip: with holidays coming, one question with one-tap answers ("Where are you for Christmas?"); otherwise New trip */
  function firstTripQ(){var w=holWins()[0];if(!w){try{$('add').click()}catch(e){}return}
    /* answers: home, the cities you or your friends know, topped up with the usual big cities, then Somewhere else */
    var chips=ftChips(w);
    var el=document.createElement('div');el.className='welq';el.id='welfr';
    el.innerHTML='<div class="hqc pop welqc"><button type="button" class="popx" id="ftno" aria-label="Not now">\u00d7</button><b class="welh">Where are you for '+esc(w.t)+'?</b><i class="welp">'+range(w.a,w.b)+'. Tap one, you can change it later.</i><div class="welfl hqch welch">'+chips+'</div></div>';
    document.body.appendChild(el);log('first_trip_q',w.k);
    var close=function(){el.remove();renderAll()};
    el.addEventListener('click',function(e){var t=e.target.closest('[data-hq],[data-hqo],#ftno');if(!t)return;tap();close();
      if(t.id==='ftno')return;
      if(t.hasAttribute('data-hqo')){addMan=true;openRange(w.a,w.b);return}
      var c=t.getAttribute('data-hc');lsSet('ov-hq-'+w.k,'1');if(!c){toast('Got it: '+w.t+' at home in '+people[0].home);return}
      quickTrip(c,w.a,w.b,w.t+' in '+c+' added')})}
  /* right after the account is made: one full page with the friends already on Overlap,
     the ones in their contacts; "Add all" in one tap. Nobody there: no page */
  function welFriends(done){
    var list=[],ids={},conSt='',finish=function(){
      /* only people in their own contacts; Bianca is suggested once, by the small card in Friends */
      people.forEach(function(p){if(p.id)ids[p.id]=1});
      list=list.filter(function(x){if(!x||!x.id||ids[x.id]||x.status==='friend'||(people[0]&&x.id===people[0].id))return false;ids[x.id]=1;return true});
      if(!list.length){done(false);return}
      var el=document.createElement('div');el.className='welfr';el.id='welfr';
      var row=function(x,k){var ini=esc(String(x.name||'?').trim().charAt(0).toUpperCase()||'?');
        return '<div class="pcard"><span class="pav">'+(x.avatar_url?'<img src="'+esc(x.avatar_url)+'" alt="">':ini)+'</span><span class="tx"><b>'+esc(String(x.name||'').split(' ')[0])+'</b><i>In your contacts</i></span><button type="button" class="padd" data-wf="'+k+'">Add</button></div>'};
      var n=list.length;
      el.innerHTML=(onbS===3?onbDots(3):'')+'<b class="welh">'+(n===1?'1 friend is<br>already here':n+' friends are<br>already here')+'</b><i class="welp">Add them and you\u2019ll see when you\u2019re in the same city.</i><div class="welfl">'+list.map(row).join('')+'</div>'
        +(conSt==='granted'&&contN<30?'<i class="welp welcn">Overlap can see only '+contN+' of your contacts. To find more friends: iPhone Settings, Overlap, Contacts, Full Access.</i>':conSt!=='granted'&&api.contactsSupported?'<i class="welp welcn">Overlap can\u2019t see your contacts, so friends in them don\u2019t show here. To find them: iPhone Settings, Overlap, Contacts, Full Access.</i>':'')
        +(n>1?'<button type="button" class="add hd" id="wfall">Add all '+n+'</button>':'<button type="button" class="add hd" id="wfall">Add</button>')+'<button type="button" class="ghost nn" id="wfno">Not now</button>';
      document.body.appendChild(el);log('welfr',n);
      var add=function(k,b){var x=list[k];if(!x||x.sent)return Promise.resolve();x.sent=true;if(b){b.textContent='Requested';b.classList.add('done');b.disabled=true}
        return api.requestUser(x.id).then(function(){},function(){x.sent=false;if(b){b.textContent='Add';b.classList.remove('done');b.disabled=false}})};
      var close=function(){el.remove();bia=null;biaAsk=false;reload();done(true)};
      el.addEventListener('click',function(e){var b=e.target.closest('[data-wf]');if(b){tap();add(+b.getAttribute('data-wf'),b);var nb=el.querySelector('#wfno');if(nb)nb.textContent='Done';if(list.every(function(x){return x.sent}))setTimeout(close,500);return}
        if(e.target.closest('#wfall')){tap('success');log('welfr_all',n);Promise.all(list.map(function(x,k){return add(k,el.querySelector('[data-wf="'+k+'"]'))})).then(function(){setTimeout(close,400)});return}
        if(e.target.closest('#wfno')){tap();close()}});
    };
    var wait=[];
    var er=function(m){try{if(api.logError)api.logError('welcome contacts: '+m,'welFriends')}catch(x){}};
    if(api.contactsSupported&&api.contactNumbers&&api.findByPhones&&!(PRIV&&PRIV.contacts_sync===false))
      wait.push(askNums().then(function(r){conSt=r&&r.state||'';if(!r||r.state!=='granted'){er('state '+conSt+(r&&r.msg?' '+r.msg:''));return}contN=(r.numbers||[]).length;log('welfr_contacts',contN);return api.findByPhones(r.numbers||[]).then(function(l){contFound=l||[];log('welfr_found',contFound.length);list=list.concat(contFound)},function(e){er('lookup '+String(e&&(e.message||e.code)||e).slice(0,120))})},function(e){er('read '+String(e&&(e.message||e)||'').slice(0,120))}));
    Promise.all(wait).then(finish,finish);
  }
  function phoneNice(p){try{var x=parsePhoneNumberFromString(p);return x?x.formatInternational():p}catch(e){return p}}
  /* friend requests in a window of their own, so nobody misses the friend who invited them */
  var reqShown=false;
  function showReqs(){if(reqShown||!requests.length||sheet)return false;var k=requests.map(function(r){return r.id}).sort().join(',')+'|'+T;if(lsGet('ov-reqw')===k)return false;lsSet('ov-reqw',k);reqShown=true;sheet='invreq';selD=null;renderSheet();return true}
  function firstTrip(){if(sheet||people[0].stays.some(function(x){return x.b>=T}))return;$('add').click();
    var h=document.querySelector('#sheet .shd .hd');if(h)h.textContent='Where are you going next?';
    var w=$('sayw');if(w){w.hidden=false;var x=$('say');if(x){x.placeholder='Florence from 12 to 15 March';try{x.focus()}catch(e){}}}}
  /* the first time someone opens the page without a home city, ask for it before anything else */
  var asked=false, ready=false, myEmail='';
  /* without a name or number the account is not finished: nobody is told you joined and contacts cannot find you, so Set my home city opens the full welcome */
  function homeSheet(){return notDone()?'hello':'home'}
  function welcome(){
    if(asked||!ready||(people[0].home&&people[0].full&&(people[0].user||!people[0].userCol)&&(people[0].phone||!people[0].phoneCol))||sheet)return;
    asked=true;sheet='hello';selD=null;renderSheet();tour();
  }
  /* your plans as plain text: home base, then every upcoming trip in date order */
  var PL={
    en:{n:'English',j:'Join me on Overlap',f:'',t:'My plans',h:'Home base: ',none:'No trips planned yet.',noneH:'No trips planned yet, so I am in {c}.',to:' to ',oth:'Otherwise in {c}.'},
    it:{n:'Italiano',j:'Raggiungimi su Overlap',f:'dal ',t:'I miei piani',h:'Base: ',none:'Ancora nessun viaggio.',noneH:'Ancora nessun viaggio, quindi sono a {c}.',to:' al ',oth:'Per il resto sono a {c}.'},
    de:{n:'Deutsch',j:'Komm zu Overlap',f:'',t:'Meine Pl\u00e4ne',h:'Zuhause: ',none:'Noch keine Reisen geplant.',noneH:'Noch keine Reisen, ich bin in {c}.',to:' bis ',oth:'Sonst bin ich in {c}.'},
    fr:{n:'Fran\u00e7ais',j:'Rejoins-moi sur Overlap',f:'du ',t:'Mes plans',h:'Chez moi : ',none:'Pas encore de voyage.',noneH:'Pas encore de voyage, je suis \u00e0 {c}.',to:' au ',oth:'Sinon je suis \u00e0 {c}.'},
    es:{n:'Espa\u00f1ol',j:'\u00danete a Overlap',f:'del ',t:'Mis planes',h:'En casa: ',none:'A\u00fan sin viajes.',noneH:'A\u00fan sin viajes, estoy en {c}.',to:' al ',oth:'Si no, estoy en {c}.'}
  };
  /* the title changes with who the plans are for */
  var PGT={en:{all:'Where I\u2019ll be',friends:'For my friends: where I\u2019ll be',best:'Just for my besties \ud83d\udc9b'},
    it:{all:'Dove sarò',friends:'Per i miei amici: dove sarò',best:'Solo per le mie besties \ud83d\udc9b'},
    de:{all:'Wo ich sein werde',friends:'Für meine Freunde: wo ich sein werde',best:'Nur für meine Besties \ud83d\udc9b'},
    fr:{all:'Où je serai',friends:'Pour mes amis : où je serai',best:'Rien que pour mes besties \ud83d\udc9b'},
    es:{all:'Dónde estaré',friends:'Para mis amigos: dónde estaré',best:'Solo para mis besties \ud83d\udc9b'}};
  var pgrp=lsGet('ov-pgrp')==='best'?'best':'all';
  function tripsFor(g){return people[0].stays.filter(function(s){return !s.priv&&(g==='best'||!s.close)&&(g!=='all'||!s.nowork)})}
  var PLO=['en','it','de','fr','es'], plang=PL[lsGet('ov-plang')]?lsGet('ov-plang'):'en', pemo=lsGet('ov-pemo')==='1', phome=lsGet('ov-phome')!=='0';
  /* the city where you live goes in the shared plans only if you leave it on */
  function mbW(s,lg){return s.maybe?' ('+({it:'forse',de:'vielleicht',fr:'peut-\u00eatre',es:'quiz\u00e1s',pt:'talvez'}[lg]||'maybe')+')':''}
  function shHome(){return phome?people[0].home:''}
  /* the plans card: the same look in the window, as an image and as a PDF */
  var IPIC='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="M20.5 16l-5-5-8 8.5"/></svg>';
  var IPDF='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>';
  function cardRows(){var lg=PL[plang]?plang:'en',me=people[0],out=[],st=[];
    tripsFor(pgrp).filter(function(s){return s.b>=T}).sort(function(x,y){return x.a<y.a?-1:x.a>y.a?1:0}).forEach(function(s){var l=st[st.length-1];if(l&&area(l.city,s.city)&&!l.maybe===!s.maybe&&s.a<=addDays(l.b,1)){if(s.b>l.b)l.b=s.b}else st.push({city:s.city,a:s.a,b:s.b,maybe:s.maybe})});
    st.forEach(function(s){out.push({c:(pemo?emoFor(0,s.city)+' ':'')+cityL(s.city,lg)+mbW(s,lg),d:rangeL(s.a,s.b,lg).replace(/^(il|dal|am|vom|le|du|el|del) /,'').replace(s.b<addDays(T,330)?/ \d{4}$/:/$^/,'')})});
    return out}
  function planTitle(){return (PGT[plang]||PGT.en)[pgrp]||PGT.en.all}
  function planCardHtml(){var r=cardRows(),me=people[0],more=r.length>9?r.length-8:0;if(more)r=r.slice(0,8);
    return '<div class="plh">'+face(0,48,false)+'<span><b class="hd">'+esc((me.full||me.n||'').split(' ')[0])+'</b><i>'+esc(planTitle())+'</i></span></div>'
      +'<div class="mechips plcs">'+(r.length?r.map(function(x){return '<span class="mechip"><b>'+esc(x.c)+'</b> <span class="pcd">'+esc(x.d)+'</span></span>'}).join(''):'<p class="pce">'+esc(shHome()?PL[plang].noneH.replace('{c}',cityL(me.home,plang)):PL[plang].none)+'</p>')
      +(more?'<span class="pce">+'+more+'</span>':'')+'</div>'
      +'<div class="pcf">'+document.querySelector('.brand svg').outerHTML+'<span><b class="hd">Overlap</b></span></div>'}
  function cssv(n){return getComputedStyle(document.documentElement).getPropertyValue(n).trim()||'#000'}
  /* every trip visible without scrolling: the text gets a little smaller, then goes in two columns */
  var shLv=0;
  function shFit(){var t=$('ptxv'),sh=$('sheet');if(!t||!sh)return;var set=function(l){t.classList.remove('sz1','sz2','sz3','sz4','sz5');if(l)t.classList.add('sz'+l)};
    if(shoOpen){set(shLv);return}for(shLv=0;shLv<=5;shLv++){set(shLv);if(sh.scrollHeight<=sh.clientHeight+1)return}shLv=5}
  function planImage(){
    /* every trip is on the page: with many the rows get smaller, and past 18 they go in two columns */
    var r=cardRows(),cols=r.length>18?2:1,per=Math.ceil(r.length/cols),rh=Math.max(64,Math.min(104,Math.floor(1150/Math.max(1,per)))),z=rh/104;
    var W=1080,H=Math.max(1080,340+Math.ceil(per*rh)+220),c=document.createElement('canvas');c.width=W;c.height=H;var x=c.getContext('2d');
    var fh='Figtree, "Trebuchet MS", sans-serif', fb='Figtree, "Trebuchet MS", sans-serif',me=people[0];
    var ld=function(src,cors){return new Promise(function(ok){var im=new Image();if(cors)im.crossOrigin='anonymous';im.onload=function(){ok(im)};im.onerror=function(){ok(null)};im.src=src})};
    var svg=document.querySelector('.brand svg').cloneNode(true);svg.setAttribute('width','96');svg.setAttribute('height','96');
    return Promise.all([document.fonts&&document.fonts.ready||Promise.resolve(),ld('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svg))),me.av?ld(me.av,true):Promise.resolve(null)]).then(function(a){
      var logo=a[1],av=a[2];
      var rr=function(X,Y,w,h,rad){x.beginPath();x.moveTo(X+rad,Y);x.arcTo(X+w,Y,X+w,Y+h,rad);x.arcTo(X+w,Y+h,X,Y+h,rad);x.arcTo(X,Y+h,X,Y,rad);x.arcTo(X,Y,X+w,Y,rad);x.closePath()};
      var g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,'#FFF6F9');g.addColorStop(1,'#FDE6EF');x.fillStyle=g;x.fillRect(0,0,W,H);
      var nm=(me.full||me.n||'').split(' ')[0];
      x.save();x.beginPath();x.arc(170,190,80,0,7);x.closePath();x.clip();
      if(av){try{var s0=Math.min(av.width,av.height);x.drawImage(av,(av.width-s0)/2,(av.height-s0)/2,s0,s0,90,110,160,160)}catch(e){av=null}}
      if(!av){x.fillStyle=cssv('--brand');x.fillRect(90,110,160,160);x.fillStyle='#fff';x.font='600 72px '+fh;x.textAlign='center';x.fillText(nm.charAt(0).toUpperCase(),170,215);x.textAlign='left'}
      x.restore();
      x.fillStyle=cssv('--ink');x.font='600 72px '+fh;x.fillText(nm,290,180);
      var t=planTitle(),fs=42;x.fillStyle=cssv('--soft');x.font='700 '+fs+'px '+fb;while(x.measureText(t).width>W-340&&fs>28){fs-=2;x.font='700 '+fs+'px '+fb}x.fillText(t,290,240);
      var y=340;
      if(!r.length){x.fillStyle=cssv('--soft');x.font='700 42px '+fb;x.fillText(shHome()?PL[plang].noneH.replace('{c}',cityL(me.home,plang)):PL[plang].none,90,y+60)}
      /* the place in bold, the dates lighter */
      r.forEach(function(o,i){var X=90+(cols>1?Math.floor(i/per)*460:0),max=(cols>1?440:900)-72*z,yy=y+(i%per)*rh,f=46*z,bh=86*z,cc=o.c,dd='  '+o.d,cf,df;
        var mw=function(){cf='600 '+f+'px '+fh;df='600 '+f*.92+'px '+fb;x.font=cf;var a=x.measureText(cc).width;x.font=df;return a+x.measureText(dd).width};
        if(cols>1)f=Math.min(f,26);while(mw()>max&&f>22)f-=1;
        while(mw()>max&&cc.length>4)cc=cc.slice(0,-2)+'\u2026';
        var w=mw()+72*z;x.fillStyle='#FBD3E2';rr(X,yy,w,bh,bh/2);x.fill();
        x.textBaseline='middle';x.font=cf;x.fillStyle=cssv('--ink');x.fillText(cc,X+36*z,yy+bh/2+2);var cw=x.measureText(cc).width;
        x.font=df;x.fillStyle=cssv('--soft');x.fillText(dd,X+36*z+cw,yy+bh/2+2);x.textBaseline='alphabetic'});
      if(logo)try{x.drawImage(logo,90,H-150,72,72)}catch(e){}
      x.fillStyle=cssv('--ink');x.font='600 44px '+fh;x.fillText('Overlap',178,H-98);
      x.fillStyle=cssv('--soft');x.font='700 28px '+fb;x.textAlign='right';x.fillText('See when we’re in the same city',W-90,H-100);x.textAlign='left';
      return c})}
  /* a one page PDF holding the card as a JPEG: no library needed */
  function pdfFrom(c){var j=atob(c.toDataURL('image/jpeg',0.92).split(',')[1]),W=c.width,H=c.height,pw=595,ph=Math.round(595*H/W);
    var parts=[],off=[],len=0,add=function(s){off.push(len);parts.push(s);len+=s.length};
    var head='%PDF-1.4\n';parts.push(head);len=head.length;
    var cs='q '+pw+' 0 0 '+ph+' 0 0 cm /I Do Q';
    add('1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n');
    add('2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n');
    add('3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 '+pw+' '+ph+']/Resources<</XObject<</I 4 0 R>>>>/Contents 5 0 R>>endobj\n');
    add('4 0 obj<</Type/XObject/Subtype/Image/Width '+W+'/Height '+H+'/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length '+j.length+'>>stream\n'+j+'\nendstream endobj\n');
    add('5 0 obj<</Length '+cs.length+'>>stream\n'+cs+'\nendstream endobj\n');
    var x='xref\n0 6\n0000000000 65535 f \n'+off.map(function(o){return ('000000000'+o).slice(-10)+' 00000 n \n'}).join('');
    var all=parts.join('')+x+'trailer<</Size 6/Root 1 0 R>>\nstartxref\n'+len+'\n%%EOF';
    var b=new Uint8Array(all.length);for(var i=0;i<all.length;i++)b[i]=all.charCodeAt(i)&255;return new Blob([b],{type:'application/pdf'})}
  function sharePdf(c){var blob=pdfFrom(c),name=((people[0].full||'my').split(' ')[0]+'-plans.pdf').replace(/[^\w.-]/g,'');
    try{var f=new File([blob],name,{type:'application/pdf'});if(navigator.canShare&&navigator.canShare({files:[f]})){navigator.share({files:[f]}).catch(function(e){if(!e||e.name!=='AbortError')toast('Could not share the PDF')});return}}catch(e){}
    /* inside the app a download would open the PDF over Overlap with no way back, so say it instead */
    if(api.native){toast('The PDF isn\u2019t ready in the app yet. Use Copy or WhatsApp.');return}
    var u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},60000)}
  /* the image full size: press and hold to save or share it (works in the app and in Safari) */
  function showPlanPic(src){
    try{var bin=atob(src.split(',')[1]),u8=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);var f=new File([u8],'my-plans.png',{type:'image/png'});
      if(navigator.canShare&&navigator.canShare({files:[f]})){navigator.share({files:[f]}).catch(function(){});return}}catch(e){}
    var o=document.createElement('div');o.className='picov';o.innerHTML='<img src="'+src+'" alt="My plans"><p>Press and hold the image to save or share it</p><button type="button" class="add hd">Done</button>';
    document.body.appendChild(o);o.querySelector('button').onclick=function(){o.remove()}}
  /* Overlap is invite only: every invite carries the inviter's code (first 6 letters of their link code) */
  var IC={en:'Invite code: ',it:'Codice invito: ',de:'Einladungscode: ',fr:'Code d\u2019invitation : ',es:'C\u00f3digo de invitaci\u00f3n: '};
  function myShort(){return String(myCode||'').slice(0,6).toUpperCase()}
  var IM={en:['Join me on Overlap, so we know when we are in the same city!','Get the app: ','Then add me in Friends: @','Android: '],
        it:['Unisciti a me su Overlap, così sappiamo quando siamo nella stessa città!','Scarica l\u2019app: ','Poi aggiungimi in Friends: @','Android: '],
        de:['Komm zu Overlap, dann sehen wir, wann wir in derselben Stadt sind!','Hol dir die App: ','Dann füg mich unter Friends hinzu: @','Android: '],
        fr:['Rejoins-moi sur Overlap, pour savoir quand on est dans la même ville !','Télécharge l\u2019app : ','Puis ajoute-moi dans Friends : @','Android : '],
        es:['¡Únete a Overlap, así sabemos cuándo estamos en la misma ciudad!','Descarga la app: ','Luego añádeme en Friends: @','Android: ']};
  function plainPlans(lg){
    lg=PL[lg]?lg:'en';var w=PL[lg], me=people[0];
    var mf=new Intl.DateTimeFormat(lg,{month:'short'});
    function mon(x){return mf.format(new Date(x.y,x.m,1)).replace('.','')}
    function dayY(s){var x=parts(s);return x.d+' '+mon(x)+(x.y!==n0.getFullYear()&&s>addDays(T,330)?' '+x.y:'')}
    var st0=tripsFor(pgrp).filter(function(s){return s.b>=T}).sort(function(x,y){return x.a<y.a?-1:x.a>y.a?1:0}), st=[];
    /* back to back trips in the same place read as one */
    st0.forEach(function(s){var l=st[st.length-1];if(l&&area(l.city,s.city)&&!l.maybe===!s.maybe&&s.a<=addDays(l.b,1)){if(s.b>l.b)l.b=s.b}else st.push({city:s.city,a:s.a,b:s.b,maybe:s.maybe})});
    var l=[(PGT[lg]||PGT.en)[pgrp]||w.t];
    l.push('');
    if(!st.length)l.push(shHome()?w.noneH.replace('{c}',me.home):w.none);
    st.forEach(function(s){
      var x=parts(s.a),y=parts(s.b),r;
      if(s.a===s.b)r=dayY(s.a);
      else if(x.m===y.m&&x.y===y.y)r=w.f+x.d+w.to+dayY(s.b);
      else r=w.f+(x.y===y.y?x.d+' '+mon(x):dayY(s.a))+w.to+dayY(s.b);
      l.push((pemo?emoFor(0,s.city)+' ':'')+s.city+mbW(s,lg)+': '+r);
    });
    if(st.length&&shHome())l.push('',w.oth.replace('{c}',me.home));
    if(api.APPSTORE)l.push('',w.j+': '+(INV_LINK&&myCode?myInvLink():api.APPSTORE));if(myShort()&&!INV_LINK)l.push((IC[lg]||IC.en)+myShort());
    return l.join('\n');
  }
  $('share').onclick=function(){pgrp='all';shoOpen=null;sheet='share';selD=null;renderSheet()};
  function saveHome(){
    var n=String($('fn').value||'').trim().slice(0,40), c=cap($('fh').value);
    if(!n){fieldErr('fn','Add your name.');return}
    if(!c){fieldErr('fh','Add the city where you live.');return}
    var raw=$('fp')&&$('fp').value;
    if(String(raw||'').replace(/\D/g,'').length<7){fieldErr('fp','Add your WhatsApp number, so friends can message you.');return}
    var ph=myPhone(raw,cityCC[fold(c)]);if(!ph){fieldErr('fp','Check the number and its country code, like +41 79 123 45 67.');return}
    var added=!ccTyped(ownPrefix(raw));if($('fp'))$('fp').value=phoneNice(ph);
    /* we guessed the country: show the full number and let them save again if it is right */
    if(added){fieldErr('fp','Is this right? '+phoneNice(ph)+'. Tap Save again.');return}
    if(!userOk(saveHome))return;
    checkCity($('fh'),c,function(r){
    people[0].home=r;people[0].full=n;people[0].phone=ph;keep(api.saveProfile(uid,{name:n,home:people[0].home,phone:people[0].phone}).then(homePlace));index();sheet=null;renderAll();
    });
  }
  $('add').onclick=function(){calOn=false;mbSel=false;sheet='add';edit=null;wfSel=[];selD=null;ra=rb=null;ry=vy;rm=vm;renderSheet()};

  /* ---------- real data ---------- */

  function toast(t){var el=$('toast');if(undoToast.on){undoToast.next=t;return}el.textContent=t;el.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(function(){el.hidden=true},2600)}
  /* a message with Undo, like Gmail: 6 seconds to take back what you just did */
  /* a small tap on the phone (iPhone app only; older app versions just skip it) */
  function tap(k){try{if(window.OverlapNative&&window.OverlapNative.haptic&&window.ReactNativeWebView)window.ReactNativeWebView.postMessage(JSON.stringify({type:'haptic',k:k||'light'}))}catch(e){}}
  function undoToast(t,fn){tap('success');var el=$('toast');el.innerHTML='<span>'+esc(t)+'</span><button type="button" class="undo">Undo</button>';el.hidden=false;clearTimeout(toast.t);undoToast.on=true;
    var end=function(){el.hidden=true;undoToast.on=false;if(undoToast.next){var n=undoToast.next;undoToast.next=null;toast(n)}};
    /* after Undo: the toast shakes and says what was undone, so you know it really happened (Dec 2026) */
    el.querySelector('.undo').onclick=function(){clearTimeout(toast.t);undoToast.next=null;fn();tap('warning');
      el.innerHTML='<span>\u2713 '+(/added/i.test(t)?'Trip removed':/saved/i.test(t)?'Changes undone':'Undone')+'</span>';el.classList.remove('shk');void el.offsetWidth;el.classList.add('shk');
      toast.t=setTimeout(function(){el.classList.remove('shk');end()},2200)};toast.t=setTimeout(end,7000)}
  /* show changes straight away; if the save fails, say so and reload what is really saved */
  function keep(p){return p.catch(function(){toast('Could not save. Check your connection.');reload()})}
  function copyText(tx,b,label){
    var done=function(){b.textContent='Copied ✓';setTimeout(function(){if(b.isConnected)b.textContent=label},1800)};
    try{navigator.clipboard.writeText(tx).then(done,function(){b.textContent='Select the text and copy'})}catch(e){b.textContent='Select the text and copy'}
  }
  var SHARE_IC='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-label="Share"><path d="M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>';
  var DOTS_IC='<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-label="Menu"><circle cx="5" cy="12" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="19" cy="12" r="2.2"/></svg>';
  var PLUS_IC='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><path d="M12 8v8M8 12h8"/></svg>';
  function installSteps(){
    if(api.isIOS)return '<ol class="steps"><li><span>Tap '+SHARE_IC+' at the bottom of Safari</span></li><li><span>Scroll down, tap '+PLUS_IC+' Add to Home Screen</span></li><li><span>Tap Add, then open Overlap from its icon</span></li></ol>';
    return '<ol class="steps"><li><span>Tap '+DOTS_IC+' in your browser</span></li><li><span>Tap Install app or Add to Home screen</span></li><li><span>Open Overlap from its icon</span></li></ol>';
  }

  var reqHtml='', gPick=null, fofList=[], fofName='', suggestOn=null, PRIV=null, pvKey='default_vis';
  function fofAv(x,s){return x.avatar_url?'<img class="fofav" src="'+esc(x.avatar_url)+'" alt="" style="width:'+s+'px;height:'+s+'px">':'<span class="fofav pav" style="width:'+s+'px;height:'+s+'px">'+esc(String(x.name||'?').trim().charAt(0).toUpperCase()||'?')+'</span>'}
  function fofBtn(x){return x.status==='sent'?'<button type="button" class="padd done" data-fadd="'+esc(x.id)+'">Requested</button>':'<button type="button" class="padd" data-fadd="'+esc(x.id)+'">'+(x.status==='asked you'?'Accept':'Add')+'</button>'}
  function fofTile(x){return '<div class="foft">'+fofAv(x,46)+'<b>'+esc(String(x.name||'').split(' ')[0])+'</b><i>'+esc(x.home||'')+'</i>'+fofBtn(x)+'</div>'}
  /* three groups: Besties see every trip, Friends all but Besties-only, Work only trips for All friends; new friends are in Friends */
  var workIds=[], v24=false, reqGrp={}, GRPN={best:'Besties',friends:'All friends',work:'All friends'};
  function grpOf(id){return closeIds.indexOf(id)>=0?'best':'friends'}
  function grpPut(id,g){closeIds=closeIds.filter(function(x){return x!==id});workIds=workIds.filter(function(x){return x!==id});if(g==='best')closeIds.push(id);else if(g==='work')workIds.push(id)}
  function grpSeg(id,cur,attr,small){return '<span class="gseg g3'+(small?' gsm':'')+'">'+['friends','best'].map(function(g){return '<button type="button" '+attr+'="'+g+'" data-gid2="'+esc(id)+'"'+(cur===g?' class="on"':'')+'>'+GRPN[g]+'</button>'}).join('')+'</span>'}
  function setGrp(id,g,after){var was=grpOf(id);if(was===g)return;tap();grpPut(id,g);var k=pidx(id),n=k>0?people[k].n.split(' ')[0]:'';renderFriends();if(after)after();
    api.setGroup(people[0].id,id,g).then(function(){if(!fEdit)toast(n+' is in '+GRPN[g])},function(){grpPut(id,was);renderFriends();if(after)after();toast('Could not save')})}
  var reqOther='';
  document.addEventListener('click',function(e){var b=e.target.closest('[data-cinv]');if(!b)return;tap();
    if(!b.classList.contains('sure')){b.classList.add('sure');b.textContent='Take back';setTimeout(function(){if(b.isConnected&&!b.disabled){b.classList.remove('sure');b.textContent='Requested'}},3500);return}
    var v=b.getAttribute('data-cinv').split('|');b.disabled=true;
    api.cancelTripInvite(v[0],v[1]).then(function(){guests=guests.filter(function(x){return !(x.trip_id===v[0]&&x.to_user===v[1])});var r=b.closest('.acrq');if(r)r.remove();toast('Invite taken back');log('trip_inv_cancel')},function(){b.disabled=false;toast('Could not take it back. Try again.')})});
  /* Activity (design 4): friend requests on top, each with Accept */
  /* trip invites you sent that are still waiting: Requested, tap twice to take it back */
  function actSent(){return guests.filter(function(x){return x.status==='pending'}).map(function(x){var st=people[0].stays.filter(function(y){return y.id===x.trip_id})[0];if(!st||st.b<T)return '';
    var k=pidx(x.to_user),f=k>0?people[k]:allF.filter(function(y){return y.id===x.to_user})[0];if(!f)return '';
    return '<div class="acrq acsent">'+(k>0?'<span class="acavf">'+face(k,40,false)+'</span>':'<span class="acav">'+esc(ivIni(f.n))+'</span>')+'<span class="actx"><b>'+esc(f.n)+'</b><i>Invited to '+esc(st.city)+', '+range(st.a,st.b)+'</i></span><button type="button" class="acreq" data-cinv="'+esc(x.trip_id)+'|'+esc(x.to_user)+'">Requested</button></div>'}).join('')}
  function actReqs(){return requests.map(function(r){var nm=String(r.from_name||'A friend');
    return '<div class="acrq"><span class="acav">'+esc(ivIni(nm))+'</span><span class="actx"><b>'+esc(nm)+'</b><i>wants to be friends</i></span><button type="button" class="acno" data-no="'+r.id+'" aria-label="Not now">\u00d7</button><button type="button" class="acyes" data-yes="'+r.id+'">Accept</button></div>'}).join('')+reqOther}
  function renderReqs(){
    var rqF=requests.map(function(r){
      var fn0=String(r.from_name||'A friend').split(' ')[0];
      return '<div class="req rqbig"><div class="rqh"><span class="rqav">'+esc(fn0.charAt(0).toUpperCase())+'</span><span class="tx"><b>'+esc(fn0)+' wants to be friends</b></span></div>'
        +'<div class="rqbt"><button type="button" class="yes" data-yes="'+r.id+'">Accept</button><button type="button" class="no nn" data-no="'+r.id+'">Not now</button></div>'+(v24?'<span class="rqs">'+grpSeg(r.id,reqGrp[r.id]||'friends','data-rg',true)+'</span>':'')+'</div>';
    }).join('');
    reqOther=tripInv.map(function(r){var fi=-1;for(var k=1;k<people.length;k++)if(people[k].id===r.from_user)fi=k;
      return '<div class="req tinv">'+(fi>0?face(fi,30,false):'')+'<span class="tx">'+esc(String(r.from_name||'A friend').split(' ')[0])+' invites you to '+esc(r.city)+'<i>'+range(r.start_date,r.end_date)+'</i></span><button type="button" class="no nn" data-tno="'+r.id+'">Not now</button><button type="button" class="yes" data-tyes="'+r.id+'">Join</button></div>';
    }).join('')+meetups.filter(function(m){return m.status==='pending'&&m.to_user===people[0].id}).map(function(m){var k=pidx(m.from_user);if(k<1)return '';
      return '<div class="req tinv">'+face(k,30,false)+'<span class="tx">'+esc(people[k].n)+': let\u2019s meet in '+esc(m.city)+'?<i>'+day(m.day)+(m.note?' \u00b7 '+esc(m.note):'')+'</i></span><button type="button" class="no" data-mno="'+m.id+'">No</button><button type="button" class="yes" data-myes="'+m.id+'">Yes</button></div>';
    }).join('')+'';
    reqHtml=rqF+reqOther;
    $('reqs').innerHTML=reqHtml;try{renderBell()}catch(e){}
    var cnt=requests.length+tripInv.length+meetups.filter(function(m){return m.status==='pending'&&m.to_user===people[0].id}).length;
    $('bbad').hidden=!cnt;$('bbad').textContent=cnt>9?'9+':String(cnt);
    if(tab==='act')renderAct();
    renderOnb();
  }
  $('gear').onclick=function(){setEdit=false;sheet='home';selD=null;renderSheet()};
  /* the bell: everything that was sent to your phone, plus what waits for an answer; a number shows what is new */
  var news=[], alertsOff=null;
  var ALK=[['friends','Friend requests','When someone asks to be friends, or accepts'],['overlaps','Friends where you are','When a friend will be where you are'],['invites','Trip invites and plans','Invites to trips and group plans, and who joins'],['meetups','Meet-ups','Coffee, dinner and other meet-up proposals'],['joined','New people','When someone in your contacts joins Overlap'],['digest','Sunday summary','Who is going where in the week ahead']];
  function newsHid(){try{return JSON.parse(lsGet('ov-hidn')||'{}')}catch(e){return {}}}
  function delNews(ids){var h=newsHid();ids.forEach(function(i){h[i]=1});lsSet('ov-hidn',JSON.stringify(h));news=news.filter(function(x){return !h[x.id]});if(api.deleteNews)api.deleteNews(ids).catch(function(){});renderBell()}
  /* swipe a line to the left to delete it, like Instagram; a long swipe deletes at once */
  function swipeDel(box){box.querySelectorAll('.acsw').forEach(function(w){var row=w.lastElementChild,x0=null,y0=0,dx=0,open=false,drag=false;
    var set=function(v,anim){if(v)w.classList.add('sw');else setTimeout(function(){if(!row.style.transform)w.classList.remove('sw')},220);row.style.transition=anim?'transform .2s':'none';row.style.transform=v?'translateX('+v+'px)':''};
    var kill=function(){tap('success');w.style.transition='height .2s,opacity .2s';w.style.height=w.offsetHeight+'px';requestAnimationFrame(function(){w.style.height='0';w.style.opacity='0'});setTimeout(function(){w.remove()},220);delNews(w.getAttribute('data-nids').split(',').map(Number))};
    w.querySelector('.acdel').onclick=function(e){e.stopPropagation();kill()};
    w.addEventListener('touchstart',function(e){x0=e.touches[0].clientX;y0=e.touches[0].clientY;dx=0;drag=false},{passive:true});
    w.addEventListener('touchmove',function(e){if(x0==null)return;var mx=e.touches[0].clientX-x0,my=e.touches[0].clientY-y0;if(!drag){if(Math.abs(mx)>8&&Math.abs(mx)>Math.abs(my))drag=true;else if(Math.abs(my)>8){x0=null;return}else return}
      dx=Math.min(0,mx+(open?-88:0));set(dx)},{passive:true});
    w.addEventListener('touchend',function(){if(x0==null)return;x0=null;if(!drag)return;
      if(dx<-w.offsetWidth*.55){set(-w.offsetWidth,true);kill();return}open=dx<-44;set(open?-88:0,true)});
    row.addEventListener('click',function(e){if(open||drag){e.stopImmediatePropagation();e.preventDefault();open=false;drag=false;set(0,true)}},true)})}
  function loadNews(){if(!api.myNews)return;api.myNews().then(function(l){var h=newsHid();news=(l||[]).filter(function(x){return !h[x.id]});renderBell();if(tab==='act')renderAct()},function(){})}
  function newsSeen(){return +(lsGet('ov-news-seen')||0)}
  function renderBell(){var b=$('bell');if(!b)return;var t=b.querySelector('.tbi');if(!t)return;
    var waiting=requests.length+tripInv.length+meetups.filter(function(m){return m.status==='pending'&&m.to_user===people[0].id}).length;
    var fT=+(lsGet('ov-fresh')||0),fresh=actList().filter(function(x){return x.id>newsSeen()&&!(fT&&new Date(x.at).getTime()<fT+120000)}).length, n=waiting+fresh;
    var d=t.querySelector('.bdot');if(!n){if(d)d.remove();return}
    if(!d){d=document.createElement('span');d.className='bdot';t.appendChild(d)}d.textContent=n>9?'9+':String(n)}
  function ago(iso){var m=Math.max(0,Math.round((Date.now()-new Date(iso).getTime())/6e4));if(m<60)return m<2?'Just now':m+' min ago';var h=Math.round(m/60);if(h<24)return h+(h===1?' hour ago':' hours ago');var dd=Math.round(h/24);if(dd<7)return dd===1?'Yesterday':dd+' days ago';return day(String(iso).slice(0,10))}
  var newsAll=false;
  /* Activity, like Friends: one row per friend, their news stacked under the name (yellow line with the overlap symbol for overlaps) */
  function pOf(nm){if(/^#\d+$/.test(nm))return +nm.slice(1);nm=String(nm||'').toLowerCase();for(var k=1;k<people.length;k++)if(String(people[k].n||'').split(' ')[0].toLowerCase()===nm)return k;return -1}
  /* Activity: one short line per piece of news, no repeats; new ones on top, the ones already seen folded under "Earlier" */
  var newsOpenSeen=null, newsOld=false; var addSent={};try{addSent=JSON.parse(localStorage.getItem('ov-addsent')||'{}')||{}}catch(e){addSent={}}
  function addSentSave(){try{localStorage.setItem('ov-addsent',JSON.stringify(addSent))}catch(e){}}
  /* people you already asked, or who are already friends, show Sent instead of Add, however the Activity page was opened */
  var addChk={};function addCheck(){if(!api.requestedIds)return;var ids=[].map.call(document.querySelectorAll('[data-nadd]'),function(b){return b.getAttribute('data-nadd')}).filter(function(id){return !addSent[id]&&!addChk[id]});if(!ids.length)return;ids.forEach(function(id){addChk[id]=1});api.requestedIds(ids).then(function(l){if(!l.length)return;l.forEach(function(id){addSent[id]=1});addSentSave();if(tab==='act')renderAct()})}
  /* short time: 5m, 3h, 2d, then the date */
  function agoS(iso){var m=Math.max(0,Math.round((Date.now()-new Date(iso).getTime())/6e4));if(m<60)return m<2?'now':m+'m';var h=Math.round(m/60);if(h<24)return h+'h';var dd=Math.round(h/24);if(dd<7)return dd+'d';return day(String(iso).slice(0,10))}
  function newsItems(){var out=[],keys={};
    var who=function(x){if(x.from_user)for(var k=1;k<people.length;k++)if(people[k].id===x.from_user)return k;return -1};
    /* overlaps and new trips from the same friend within a day become one line: "overlaps with you in Florence, Venice +2" */
    var push=function(k,nm,txt,x,ov,place){var key=(k>0?k:nm)+'|'+txt;if(keys[key]){keys[key].ids.push(x.id);return}
      if(place){var g=out.filter(function(o){return o.pl&&o.ov===ov&&(o.k>0?o.k===k:o.nm===nm)&&Math.abs(new Date(o.at)-new Date(x.created_at))<864e5})[0];
        if(g){if(g.pl.indexOf(place)<0)g.pl.push(place);if(x.id>g.id)g.id=x.id;g.ids.push(x.id);keys[key]=g;return}}
      out.push({k:k,nm:nm,t:txt,id:x.id,ids:[x.id],at:x.created_at,ov:ov,pl:place?[place]:null,v:''});keys[key]=out[out.length-1]};
    news.forEach(function(x){var t=x.title,b=String(x.body||''),m,mm,k=who(x);
      var P=function(n){var j=k>0?k:pOf(n);return j};
      if(/ wants to share plans$/.test(t))return;
      if(/^Your friends this week/.test(t)){b.replace(/^You overlap with[^.]*\.\s*/,'').replace(/\.$/,'').split(', ').forEach(function(it){var q=it.match(/^(\S+) in (.+)$/);if(q)push(pOf(q[1]),q[1],q[2]+' this week',x,false)});return}
      if(m=t.match(/^You overlap with (.+)$/)){mm=b.match(/ in (.+?)\.?$/);var pc=mm?mm[1].replace(/,.*$/,''):'';push(P(m[1]),m[1],(mm?mm[1]:''),x,true,pc)}
      else if(m=t.match(/^(\S+) will be in (.+)$/)){var wk=P(m[1]);
        /* only a place where you really are at the same time counts as an overlap; other places of that friend are left out */
        if(wk>0&&!UP.some(function(u){return u.p===wk&&String(u.city).toLowerCase()===String(m[2]).toLowerCase()&&shared(u)}))return;
        push(wk,m[1],m[2]+', '+b.replace(/,.*$/,''),x,true,m[2])}
      else if(m=t.match(/^(\S+?): let.s meet in (.+?)\??$/)){push(P(m[1]),m[1],'Meet in '+m[2]+'?',x,false)}
      else if(m=t.match(/^(\S+) (said yes.*|can.t make it.*)$/)){push(P(m[1]),m[1],m[2],x,false)}
      else if((m=t.match(/^(\S+) is in (.+)$/))&&/^You are there too/.test(b)){push(P(m[1]),m[1],'Here: '+m[2],x,false)}
      else if(m=t.match(/^(\S+) (invites you to .+|joined your .+|is in)$/)){push(P(m[1]),m[1],m[2].replace(/^invites you to /,'Trip invite: ').replace(/^joined your (.+?) trip$/,'Joined $1').replace(/^is in$/,'Joined'),x,false)}
      else if(m=t.match(/^(.+) joined Overlap$/)){var jk=P(m[1]);if(jk<=0&&x.from_user)jk=pidx(x.from_user);if(jk>0)push(jk,m[1],'Joined Overlap',x,false);else{push(-1,m[1],'Joined Overlap',x,false);var lj=out[out.length-1];if(lj&&lj.id===x.id&&x.from_user){lj.add=x.from_user;if(x.body&&!/^New on Overlap/.test(x.body))lj.note=x.body}}}
      else if(m=t.match(/^Now friends with (.+)$/)){push(P(m[1]),m[1],'New friend',x,false)}
      else if(m=t.match(/^(.+) accepted$/)){if(m[1]==='Your friend'&&k<1)return;push(P(m[1]),m[1],'New friend',x,false)}
      else push(-1,'',t,x,false)});
    out.sort(function(a,b){return a.at<b.at?1:-1});
    out.forEach(function(o){if(o.pl&&o.pl.length>1)o.t=o.v+o.pl.slice(0,2).join(', ')+(o.pl.length>2?' +'+(o.pl.length-2):'')});
    return out}
  function newsFS(){var seen=newsOpenSeen==null?newsSeen():newsOpenSeen,all=newsItems();
    var fresh=all.filter(function(o){return o.id>seen}),old=all.filter(function(o){return o.id<=seen}).slice(0,30);
    var row=function(o){var nm=o.k>0?people[o.k].n:o.nm,act=o.ov?' data-ngo="ov"':o.k>0?' data-ncal="'+o.k+'"':'';
      if(o.add)return '<div class="nrow"><span class="nini">'+(nm?esc(nm.charAt(0)):'\u2022')+'</span><span class="ntx">'+(nm?'<b>'+esc(nm)+'</b>':'')+'<span>'+esc(o.t)+'</span></span>'+(addSent[o.add]?'<i class="nag">Added</i>':'<button type="button" class="pedit" data-nadd="'+esc(o.add)+'">Add</button>')+'</div>';
      return '<button type="button" class="nrow"'+act+'>'+(o.k>0?face(o.k,30,false):'<span class="nini">'+(nm?esc(nm.charAt(0)):'•')+'</span>')
        +'<span class="ntx">'+(nm?'<b>'+esc(nm)+'</b>':'')+'<span>'+(o.ov?TOGS:'')+esc(o.t)+'</span></span><i class="nag">'+agoS(o.at)+'</i></button>'};
    if(!all.length)return '';
    return '<div class="nfs">'+(fresh.length?fresh.map(row).join(''):'<p class="nnone">Nothing new</p>')+'</div>'
      +(old.length?'<button type="button" class="nold'+(newsOld?' on':'')+'" id="newsold">Earlier <span>'+old.length+'</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>'
        +(newsOld?'<div class="nfs nfso">'+old.map(row).join('')+'</div>':''):'')}
  /* Activity: Today, This week, Earlier; each line starts with the person's name, overlaps as a yellow chip, the time on the right */
  /* the days as the calendar shows them today, so Activity never says a shorter overlap than the other pages */
  function actDates(o){if(!(o.k>0)||!o.pl||o.pl.length!==1)return '';
    var m=String(o.t).match(/,\s*(\d+)(?: ([A-Z][a-z]{2}))?(?: to (\d+) ([A-Z][a-z]{2}))?$/);if(!m)return '';
    var said=[m[1]+' '+(m[2]||m[4])];if(m[3])said.push(m[3]+' '+m[4]);
    /* the same overlap: same friend, same place, and the alert's first or last day is in it */
    var l=overlaps().filter(function(r){if(r.p!==o.k||!(area(r.city,o.pl[0])||area(r.fc||'',o.pl[0])))return false;
      for(var d=r.a,n=0;d<=r.b&&n<200;d=next(d),n++){var x=parts(d);if(said.indexOf(x.d+' '+MN[x.m].slice(0,3))>=0)return true}return false});
    return l.length===1?' '+range(l[0].a,l[0].b):''}
  function actVerb(o){var t=o.t,m;
    if(o.ov)return ['will be in '+(o.pl&&o.pl.length?(o.pl.length===2?o.pl.join(' and '):o.pl.join(', ')):t.replace(/,.*$/,'')),'Same place as you'+(actDates(o)||((m=t.match(/,\s*(.+)$/))&&!(o.pl&&o.pl.length>1)?' '+m[1]:''))];
    if(m=t.match(/^Here: (.+)$/))return ['is in '+m[1],'Same place as you'];
    if(t==='Joined Overlap')return ['joined Overlap',''];
    if(t==='New friend')return ['is now your friend',''];
    if(m=t.match(/^Meet in (.+)\?$/))return ['wants to meet in '+m[1],''];
    if(m=t.match(/^Trip invite: (.+)$/))return ['invites you to '+m[1],''];
    if(t==='Joined')return ['is in',''];
    if(m=t.match(/^Joined (.+)$/))return ['joined your '+m[1]+' trip',''];
    return [t.charAt(0).toLowerCase()+t.slice(1),'']}
  function actTime(at){var d=new Date(at),ds=iso(d.getFullYear(),d.getMonth(),d.getDate()),age=(Date.now()-d.getTime())/864e5;
    if(ds===T)return ('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2);if(age<7)return DW[(d.getDay()+6)%7].slice(0,3);return day(ds)}
  /* only what matters (2 Jan 2027): overlaps still to come, who joined your trip, new friends and new people.
     No weekly lists, nothing that is over, nothing already asked above under Waiting for you */
  function actList(){var had={};return newsItems().filter(function(o){var age=(Date.now()-new Date(o.at).getTime())/864e5;
    if(/ this week$/.test(o.t)||/^(Meet in|Trip invite: )/.test(o.t))return false;
    if(/^Here: /.test(o.t))return age<1;
    if(o.ov){if(!(o.k>0))return false;var l=overlaps().filter(function(x){return x.p===o.k&&x.b>=T});
      var hit=null;
      /* each overlap once, with the days as they are now */
      o.pl=(o.pl||[]).filter(function(c){var m=l.filter(function(x){return area(x.city,c)||area(x.fc||'',c)})[0],key=o.k+'|'+fold(c);if(!m||had[key])return false;had[key]=1;hit=hit||m;return true});
      o.wh=o.pl.length===1&&hit?range(hit.a<T?T:hit.a,hit.b):'';return o.pl.length>0}
    return age<14})}
  function actWhen(at){var d=new Date(at),ds=iso(d.getFullYear(),d.getMonth(),d.getDate());if(ds===T)return 'Today';if(ds===addDays(T,-1))return 'Yesterday';return (Date.now()-d.getTime())<6*864e5?DW[(d.getDay()+6)%7].slice(0,3):day(ds).replace(/^[A-Z][a-z]{2} /,'')}
  function actFeed(){var all=actList(),seen=newsOpenSeen==null?newsSeen():newsOpenSeen;
    var fresh=all.filter(function(o){return o.id>seen}),old=all.filter(function(o){return o.id<=seen}).slice(0,Math.max(0,8-fresh.length));
    var row=function(o){var nm=o.k>0?people[o.k].n:o.nm,v=o.ov?['will be in '+(o.pl.length===2?o.pl.join(' and '):o.pl.join(', ')),'Same place as you'+(o.wh?', '+o.wh:'')]:actVerb(o),act=o.ov?' data-nmeet="'+o.k+'" data-npl="'+esc(o.pl[0])+'"':o.k>0?' data-ncal="'+o.k+'"':'';
      var av=o.k>0?face(o.k,44,false):'<span class="acav">'+(nm?esc(ivIni(nm)):'\u2022')+'</span>';
      var tx='<span class="actx"><span class="acl">'+(nm?'<b>'+esc(nm)+'</b> '+esc(v[0]):esc(o.t))+'</span>'+(v[1]?'<em class="acchip">'+esc(v[1])+'</em>':'')+(o.note?'<em class="acnote">'+esc(o.note)+'</em>':'')+'</span>';
      var sw=function(inner){return '<div class="acsw" data-nids="'+o.ids.join(',')+'"><button type="button" class="acdel">Delete</button>'+inner+'</div>'};
      if(o.add)return sw('<div class="acrow">'+av+tx+(addSent[o.add]?'<i class="actm">Added</i>':'<button type="button" class="pedit" data-nadd="'+esc(o.add)+'">Add</button>')+'</div>');
      return sw('<button type="button" class="acrow"'+act+'>'+av+tx+'<i class="actm">'+actWhen(o.at)+'</i></button>')};
    var sec=function(l,name){return l.length?'<p class="acsec">'+name+'</p><div class="acgrp">'+l.slice(0,12).map(row).join('')+'</div>':''};
    return sec(fresh,'New')+sec(old,'Earlier')}
  /* Activity is a page like Friends and You, with the same top */
  var actSentOn=false;
  function renderAct(){var el=$('v-act');if(!el||tab!=='act'||!people[0])return;var me=people[0],sent=actSent(),ns=(sent.match(/class="acrq/g)||[]).length;
    meetups.filter(function(m){return m.from_user===me.id&&m.status==='pending'&&m.day>=T}).forEach(function(m){var k=pidx(m.to_user);if(k<1)return;ns++;
      sent+='<button type="button" class="acrq acsent" data-smtg="'+esc(m.id)+'"><span class="acavf">'+face(k,40,false)+'</span><span class="actx"><b>'+esc(people[k].n)+'</b><i>Meet in '+esc(m.city)+', '+day(m.day)+'</i></span><span class="acreq">Edit</span></button>'});
    var wait=actReqs(),feed=actFeed();
    el.innerHTML='<div class="actl" id="actl">'+(wait?'<p class="acsec">Waiting for you</p><div id="actreq">'+wait+'</div>':'')+feed
      +(!wait&&!feed?'<p class="empty">Nothing new. Friend requests, overlaps and trip invites show up here.</p>':'')
      +(ns?'<button type="button" class="nold'+(actSentOn?' on':'')+'" id="acsentb" aria-expanded="'+actSentOn+'">Sent by you <span>'+ns+'</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>'+(actSentOn?sent:''):'')+'</div>';
    if($('acsentb'))$('acsentb').onclick=function(){tap();actSentOn=!actSentOn;renderAct()};
    addCheck();swipeDel($('actl'));
    document.querySelectorAll('[data-nadd]').forEach(function(b){b.onclick=function(){var id=b.getAttribute('data-nadd');tap('success');b.disabled=true;api.requestUser(id).then(function(st){addSent[id]=1;addSentSave();toast(st==='friend'?'You are friends':'Request sent');if(st==='friend')reload();renderAct()},function(){b.disabled=false;toast('Could not send the request')})}});
    document.querySelectorAll('[data-ncal]').forEach(function(b){b.onclick=function(){openFriendCal(+b.getAttribute('data-ncal'))}});
    /* an overlap in Activity opens Meet with that friend: pick a day, send in Overlap or WhatsApp */
    document.querySelectorAll('[data-nmeet]').forEach(function(b){b.onclick=function(){tap();var k=+b.getAttribute('data-nmeet'),pl=b.getAttribute('data-npl')||'';
      var rs=overlaps(true).filter(function(r){return r.p===k&&r.b>=T}),r=rs.filter(function(x){return pl&&(area(x.fc||x.city,pl)||area(x.city,pl))})[0]||rs[0];
      if(r){selD=null;openMsg(r)}else openFriendCal(k)}});
    document.querySelectorAll('[data-ngo]').forEach(function(b){b.onclick=function(){tap();tab=b.getAttribute('data-ngo');renderAll();top0()}});
    $('actl').addEventListener('click',reqClick);
    $('actl').addEventListener('click',function(e){var m=e.target.closest('[data-smtg]'),t=e.target.closest('[data-stinv]');
      if(m){selM=m.getAttribute('data-smtg');justSent=false;sheet='mtg';renderSheet()}else if(t){openEdit(+t.getAttribute('data-stinv'))}});
  }
  function newsHtml(){return news.length?newsFS():''}
  $('bell').onclick=function(){newsOpenSeen=newsSeen();newsOld=false;actSentOn=false;tap();sheet=null;selD=null;tab='act';renderAll();top0();
    /* people you already asked show Sent, not Add */
    setTimeout(function(){if(news.length)lsSet('ov-news-seen',String(news[0].id));renderBell()},1500)};
  /* first steps for new people: where you live, a first trip, a friend */
  function lsGet(k){try{return localStorage.getItem(k)}catch(e){return null}}
  function lsSet(k,v){try{localStorage.setItem(k,v)}catch(e){}}
  function renderOnb(){
    var el=$('onb');if(!el)return;
    var st=[[!!people[0].home,'Set where you live','onbhome'],[people[0].stays.length>0,'Add your first trip','onbtrip'],[people.length>1,'Invite a friend','onbinv'],[!!people[0].av,'Add your photo','onbpic']];
    var done=st.filter(function(x){return x[0]}).length;
    /* the Get started checklist is off: new people are asked for a photo when they create the account instead */
    if(true){el.hidden=true;el.innerHTML='';}else{
      el.hidden=false;
      el.innerHTML='<div class="onbh"><b>Get started</b><span>'+done+' of '+st.length+'</span><button type="button" class="x" id="onbx" aria-label="Close">\u00d7</button></div><div class="onbbar"><i style="width:'+Math.round(done/st.length*100)+'%"></i></div>'
        +st.map(function(x){return '<button type="button" class="onbs'+(x[0]?' ok':'')+'" id="'+x[2]+'"'+(x[0]?' disabled':'')+'><span class="ck">'+(x[0]?'\u2713':'')+'</span>'+x[1]+(x[0]?'':'<span class="go">\u203a</span>')+'</button>'}).join('');
    }
    var tip=$('ctip');
    if(tip){tip.hidden=true;}
  }
  document.addEventListener('click',function(e){
    var b=e.target.closest('#onbx,#onbhome,#onbtrip,#onbinv,#onbpic,#ctipok');if(!b)return;
    if(b.id==='onbx'){lsSet('ov-onb-x','1');renderOnb()}
    else if(b.id==='onbhome'){setEdit=true;sheet='home';selD=null;renderSheet()}
    else if(b.id==='onbtrip'){openAdd(null)}
    else if(b.id==='onbinv'){sheet='invite';renderSheet()}
    else if(b.id==='onbpic'){setEdit=false;sheet='home';selD=null;renderSheet()}
    else if(b.id==='ctipok'){lsSet('ov-tip','1');renderOnb()}
  });
  function reqClick(e){
    if(e.target.closest('[data-myes],[data-tyes],[data-yes]'))tap('success');
    var my=e.target.closest('[data-myes]'),mn=e.target.closest('[data-mno]');
    if(my||mn){var mid=(my||mn).getAttribute(my?'data-myes':'data-mno');var mx=meetups.filter(function(m){return m.id===mid})[0];if(mn&&mx){mSorry={k:pidx(mx.from_user),d:mx.day,c:mx.city};if(mSorry.k>0){sheet='mtgsorry';setTimeout(renderSheet,0)}}meetups=meetups.map(function(m){if(m.id===mid)m.status=my?'yes':'no';return m}).filter(function(m){return m.status!=='no'});renderReqs();renderGrid();
      api.answerMeetup(mid,!!my).then(function(){toast(my?'See you there':'Answered')},function(){toast('Could not answer, try again.')});return}
    var ty=e.target.closest('[data-tyes]'), tn=e.target.closest('[data-tno]');
    if(ty||tn){var tid=(ty||tn).getAttribute(ty?'data-tyes':'data-tno');(ty||tn).disabled=true;tripInv=tripInv.filter(function(r){return r.id!==tid});renderReqs();api.answerTripInvite(tid,!!ty).then(function(){if(ty){toast('Added to your calendar');reload()}},function(){toast('Could not answer, try again.')});return}
    var rg=e.target.closest('[data-rg]');if(rg){tap();var rid=rg.getAttribute('data-gid2');reqGrp[rid]=rg.getAttribute('data-rg');[].forEach.call(rg.parentNode.children,function(x){x.classList.toggle('on',x===rg)});return}
    var y=e.target.closest('[data-yes]'), n=e.target.closest('[data-no]');
    if(y){y.disabled=true;var yg=reqGrp[y.getAttribute('data-yes')]||'friends';api.acceptInto(y.getAttribute('data-yes'),yg).then(function(r){toast(r==='sent'?'Request sent. You\u2019ll see each other\u2019s plans once it\u2019s accepted.':yg==='friends'?'Friend added':'Added to '+GRPN[yg]);reload()},function(){y.disabled=false;toast('Could not accept, try again.')})}
    if(n){var id=n.getAttribute('data-no');requests=requests.filter(function(r){return r.id!==id});renderReqs();api.ignoreRequest(id)}
  }
  $('reqs').addEventListener('click',reqClick);

  /* nudge to turn alerts on, because they are what brings people back */
  var alertsHidden=false;
  try{alertsHidden=localStorage.getItem('ov-alerts-later')===T}catch(e){}
  function renderAlerts(){
    var ps=api.pushState(), el=$('alerts');
    if(alertsHidden||!(ps==='default'||ps==='install')||!people[0].home){el.hidden=true;return}
    el.hidden=false;
    el.innerHTML='<span class="tx">Get told when a friend will be where you are<i>'+(ps==='install'?'Add Overlap to your Home Screen to turn on alerts':'One alert when a friend will be in your city')+'</i></span>'
      +'<button type="button" id="aon">'+(ps==='install'?'How':'Turn on')+'</button>';
    $('aon').onclick=function(){if(ps==='install'){sheet='install';renderSheet()}else turnOnAlerts()};
  }
  /* alerts can't be on before the phone asks (Apple's rule), so the phone asks once: at sign up, or the first time the app opens after this update */
  function askAlertsOnce(now){
    if(!api.native||api.pushState()!=='default'||!people[0].home||lsGet('ov-push-asked'))return;
    lsSet('ov-push-asked','1');setTimeout(function(){turnOnAlerts()},now?600:1500);
  }
  function turnOnAlerts(){
    return api.enablePush().then(function(r){
      if(r==='granted')toast('Alerts on');
      else if(r==='denied'){toast((DEV==='phone'?'Alerts are blocked in your phone settings':'Alerts are blocked in your browser settings'));try{localStorage.setItem('ov-alerts-later',T)}catch(e){}alertsHidden=true}
      renderAlerts();
    },function(){toast('Could not turn on alerts, try again.')});
  }

  /* friends switched off stay friends, but leave your calendar and overlaps (kept on this phone) */
  var allF=[], lastD=null, MUTE={}, hidIds=[];
  /* hidden from my calendar only: one way, they still see me */
  var CALH={};try{CALH=JSON.parse(localStorage.getItem('ov-calh')||'{}')||{}}catch(e){CALH={}}
  function setCalH(id,hide){if(hide)CALH[id]=1;else delete CALH[id];try{localStorage.setItem('ov-calh',JSON.stringify(CALH))}catch(e){}
    if(api.setCalHidden&&people[0].id)api.setCalHidden(people[0].id,id,hide).catch(function(){toast('Could not save. Check your connection and try again.')});if(lastD)apply(lastD);renderAll()}
  function loadCalH(){if(!api.getCalHidden)return;api.getCalHidden().then(function(l){var n={};(l||[]).forEach(function(id){n[id]=1});if(JSON.stringify(n)!==JSON.stringify(CALH)){CALH=n;try{localStorage.setItem('ov-calh',JSON.stringify(CALH))}catch(e){}if(lastD)apply(lastD);renderAll()}},function(){})}
  try{MUTE=JSON.parse(localStorage.getItem('ovmute')||'{}')||{}}catch(e){MUTE={}}
  function setMute(id,off){if(off)MUTE[id]=1;else delete MUTE[id];
    /* switched off works both ways: they stop seeing you too */
    var had=hidIds.indexOf(id)>=0;if(off&&!had)hidIds.push(id);if(!off&&had)hidIds=hidIds.filter(function(x){return x!==id});
    if(off!==had&&people[0].id)api.setHidden(people[0].id,id,off).catch(function(){toast('Could not save. Check your connection and try again.')});try{localStorage.setItem('ovmute',JSON.stringify(MUTE))}catch(e){}if(lastD)apply(lastD);renderAll()}
  /* @username: made from the first name once, changeable in settings */
  var userTried=false;
  function slug(t){return fold(t).replace(/\s+/g,'').replace(/[^a-z0-9._]/g,'').slice(0,16)}
  function autoUser(me){
    if(userTried||me.username===undefined||me.username||!me.name)return;userTried=true;
    var base=slug(String(me.name).split(' ')[0]);if(base.length<3)base=(base+'overlap').slice(0,8);
    var tries=[base,base+Math.floor(10+Math.random()*90),base+Math.floor(100+Math.random()*900)];
    (function next(i){if(i>=tries.length)return;api.setUsername(uid,tries[i]).then(function(){people[0].user=tries[i]},function(){next(i+1)})})(0);
  }
  function apply(d){
    var me=d.me;
    /* a refresh can arrive while a trip is open: remember which trip it was, not just its place in the list, so Save or Delete never hits a different trip */
    var keyOf=function(x){return x?(x.id||'')+'|'+x.city+'|'+x.a+'|'+x.b:null}, kE=edit!==null?keyOf(people[0].stays[edit]):null, kT=typeof trip==='number'?keyOf(people[0].stays[trip]):null;
    var refind=function(k){if(!k)return -1;var id=k.split('|')[0],rest=k.slice(id.length+1);for(var i=0;i<me.stays.length;i++){var x=me.stays[i];if(id?x.id===id:keyOf(x).slice((x.id||'').length+1)===rest)return i}return -1};
    people[0].id=me.id;people[0].home=me.home||'';people[0].full=me.name||'';people[0].phone=me.phone||'';people[0].phoneCol=me.phone!==undefined;people[0].av=me.avatar_url||'';people[0].avCol=me.avatar_url!==undefined;people[0].stays=me.stays;
    if(kE){var nE=refind(kE);if(nE>=0)edit=nE;else if(sheet==='add'){edit=null;sheet=null;setTimeout(renderSheet,0);toast('That trip changed on another device. Open it again.')}}
    if(kT){var nT=refind(kT);trip=nT>=0?nT:null;if(nT<0&&sheet==='trip'){sheet=null;setTimeout(renderSheet,0)}}
    people[0].user=me.username||'';people[0].userCol=me.username!==undefined;autoUser(me);
    myCode=me.invite_code||'';requests=d.requests;tripInv=d.tripInvites||[];guests=d.guests||[];invOk=!!d.invitesReady;meetups=d.meetups||[];closeIds=d.close||[];workIds=d.work||[];if(workIds.length){workIds.forEach(function(w){api.setGroup(me.id,w,'friends').catch(function(){})});workIds=[]}if(api.getSuggestable&&suggestOn===null)api.getSuggestable(people[0].id).then(function(v){suggestOn=v},function(){});if(api.getPrivacy&&!PRIV)api.getPrivacy(people[0].id).then(function(v){if(v){PRIV=v;suggestOn=v.suggestable!==false;if($('avnote'))$('avnote').textContent=photoSeen()}},function(){});v24=!!d.v24;hidIds=d.hidden||[];Object.keys(MUTE).forEach(function(id){if(hidIds.indexOf(id)<0&&me.id){hidIds.push(id);api.setHidden(me.id,id,true).catch(function(){})}});v10=!!d.v10;digestOn=d.digest===undefined?null:d.digest;
    allF=d.friends.map(function(f){
      return {id:f.id,n:String(f.name||'Friend').trim().split(' ')[0].slice(0,20)||'Friend',full:f.name||'',home:f.home||'',phone:f.phone||'',av:f.avatar_url||'',stays:f.stays};
    });
    lastD=d;
    people=[people[0]].concat(allF.filter(function(f){return !MUTE[f.id]&&!CALH[f.id]}));
    index();
  }
  /* keep a copy of the last data on the phone, so the app opens instantly next time */
  function saveCache(d){try{localStorage.setItem('ov-cache',JSON.stringify({uid:uid,t:Date.now(),d:d}))}catch(e){}}
  function readCache(){try{var c=JSON.parse(localStorage.getItem('ov-cache')||'null');if(c&&c.uid===uid&&c.d&&Date.now()-c.t<30*864e5)return c.d}catch(e){}return null}
  /* when the server can't be reached: say so clearly and keep trying, never show old plans silently */
  var offT=0;
  function offline(on){
    var el=$('offbar');
    if(!on){if(el)el.remove();clearTimeout(offT);return}
    if(!el){el=document.createElement('div');el.id='offbar';el.textContent='No connection to Overlap. Showing your saved plans, trying again\u2026';document.body.appendChild(el)}
    clearTimeout(offT);offT=setTimeout(function(){reload()},5000);
  }
  var loading=null;
  function reload(){
    if(loading)return loading;
    loading=api.loadAll(uid).then(function(d){
      loading=null;saveCache(d);offline(false);
      var open=sheet==='add'||sheet==='home'||sheet==='hello'||sheet==='invite';
      apply(d);
      if(open){renderTop();renderReqs();renderAlerts();renderPills();renderGrid();renderList();renderFriends()}else renderAll();
      loadNews();loadOrder();loadCalH();
      if(api.tripHiddenAll)api.tripHiddenAll().then(function(m){if(!m)return;(people[0].stays||[]).forEach(function(st){st.hide=m[st.id]||[]})},function(){});
    },function(){loading=null;if(ready)offline(true)});
    return loading;
  }


  /* Overlap no longer reads the phone's calendar (removed Dec 2026): anything an earlier version kept about it is erased */
  ['ov-cal','ov-cal-off','ov-cal-card2','ov-cal-ids','ov-cal-seen','ov-cal-hid','ov-cal-no','ov-cal-no2'].forEach(function(k){try{localStorage.removeItem(k)}catch(e){}});

  /* ---------- before signing in ---------- */

  var qs=new URLSearchParams(location.search), invite=qs.get('i')||'';
  try{if(invite)localStorage.setItem('ov-invite',invite);else invite=localStorage.getItem('ov-invite')||''}catch(e){}
  var gEmail='';try{gEmail=localStorage.getItem('ov-email')||''}catch(e){}
  /* a group plan link (?e=code): kept until signed in, so "I'm in" survives the email code step */
  var planOpen=qs.get('e')||'', planGate=null;
  try{if(planOpen)localStorage.setItem('ov-plan-open',planOpen);else planOpen=localStorage.getItem('ov-plan-open')||''}catch(e){}
  var spT0=Date.now();
  /* the logo goes as soon as the app is behind it: a plain fade, nothing moves (in the iPhone app the phone's own launch picture is still on top) */
  function splashOff(){window.__ovUp=1;var sp=$('splash');if(!sp||sp.classList.contains('go'))return;try{if(api.native)window.ReactNativeWebView.postMessage('{"type":"ready"}')}catch(e){}
    setTimeout(function(){sp.classList.add('go');setTimeout(function(){sp.remove()},260)},api.native?0:Math.max(0,400-(Date.now()-spT0)))}
  setTimeout(splashOff,6000);
  function gate(h){splashOff();$('gate').hidden=false;$('app').hidden=true;$('gbody').innerHTML=h}
  /* the invite link can carry a trip (c, a, b), and shows the inviter's next plans: tap "Me too" and it is added after signing in */
  var invTrip=(function(){var c=String(qs.get('c')||'').trim().slice(0,40),a=qs.get('a')||'',b=qs.get('b')||a;return c&&ISO.test(a)&&ISO.test(b)&&b>=a?{city:c,a:a,b:b}:null})(), invPlans=[], invCount=0;
  function joinList(){try{return JSON.parse(localStorage.getItem('ov-join')||'[]')}catch(e){return []}}
  function joinSave(l){try{localStorage.setItem('ov-join',JSON.stringify(l.slice(0,8)))}catch(e){}}
  function joinKey(o){return fold(o.city)+'|'+o.a}
  function planRows(name){
    var l=invPlans.slice();if(invTrip&&!l.some(function(o){return joinKey(o)===joinKey(invTrip)}))l.unshift(invTrip);
    else if(invTrip)l.sort(function(x,y){return joinKey(x)===joinKey(invTrip)?-1:joinKey(y)===joinKey(invTrip)?1:0});
    /* trips only show when shared on purpose (a trip link); otherwise just how many are coming up */
    var more=invCount>0?'<p class="invt">'+esc(name)+' has '+invCount+' trip'+(invCount>1?'s':'')+' coming up. Become friends to see where.</p>':'';
    l=l.filter(function(o){return o.b>=T});if(!l.length)return more;invPlans=l;
    var on={};joinList().forEach(function(o){on[joinKey(o)]=1});
    return '<p class="invt">Where '+esc(name)+' will be</p><div class="invpl">'+l.map(function(o,k){var me=on[joinKey(o)];
      return '<div class="invr'+(invTrip&&k===0?' hl':'')+'"><span class="tx"><b>'+esc(o.city)+'</b><i>'+range(o.a,o.b)+'</i></span><button type="button" class="metoo'+(me?' on':'')+'" data-jn="'+k+'" aria-pressed="'+!!me+'">'+(me?'Going \u2713':'Me too')+'</button></div>'}).join('')+'</div>';
  }
  function bindPlans(){document.querySelectorAll('[data-jn]').forEach(function(b){b.onclick=function(){var o=invPlans[+b.getAttribute('data-jn')];if(!o)return;
    var l=joinList(),k=joinKey(o),i=-1;l.forEach(function(x,j){if(joinKey(x)===k)i=j});if(i>=0)l.splice(i,1);else l.push({city:o.city,a:o.a,b:o.b});joinSave(l);
    var on=i<0;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));b.textContent=on?'Going \u2713':'Me too';
    var h=$('invh');if(h)h.textContent=joinList().length?'Sign up below and '+(joinList().length===1?'it':'they')+'\u2019ll be in your plans.':''}})}
  function planLine(){var d=planGate,on=lsGet('ov-plan-join')===planOpen;setTimeout(function(){var b=$('gin');if(b)b.onclick=function(){var v=lsGet('ov-plan-join')===planOpen;lsSet('ov-plan-join',v?'':planOpen);b.classList.toggle('on',!v);b.textContent=!v?'I\u2019m in \u2713':'I\u2019m in';var h=$('invh');if(h)h.textContent=!v?'Sign up below and it\u2019ll be in your plans.':''}},0);
    return '<div class="hd">'+esc(d.title)+'</div><div class="plcard"><b>'+esc(d.city)+'</b><i>'+range(d.a,d.b)+'</i>'+(d.people&&d.people.length?'<span class="plwho">'+esc(d.people.join(', '))+(d.people.length===1?' is in':' are in')+'</span>':'')+'</div>'
      +'<button type="button" class="metoo big'+(on?' on':'')+'" id="gin">'+(on?'I\u2019m in \u2713':'I\u2019m in')+'</button><p class="hint" id="invh">'+(on?'Sign up below and it\u2019ll be in your plans.':'')+'</p><p class="hint">'+esc(d.owner_name||'A friend')+' uses Overlap to see when friends are in the same city.</p>'}
  function inviteLine(name){if(planGate)return planLine();var pr=name?planRows(name):'';setTimeout(bindPlans,0);
    /* in Safari on an iPhone: people who already have the app go straight to it and add the friend there */
    var iu=String(qs.get('u')||'').toLowerCase(), hasU=/^[a-z0-9._]{3,20}$/.test(iu);
    var appBox=name&&api.isIOS&&!api.native?'<div class="plcard" style="margin:4px 0 14px"><b>Already have Overlap?</b><i>Open it, go to Friends and add '+(hasU?'<b style="display:inline">@'+esc(iu)+'</b>':esc(name))+'.</i><a class="add hd" style="display:flex;align-items:center;justify-content:center;text-decoration:none;margin-top:10px" href="overlap://'+esc(location.search)+'">Open Overlap</a></div><p class="hint" style="margin:0 0 6px">New to Overlap? Start here:</p>':'';
    return name?'<div class="hd">'+esc(name)+' invited you</div>'+appBox+pr+'<p class="hint" id="invh">'+(joinList().length?'Sign up below and it\u2019ll be in your plans.':'')+'</p><p class="hint">Overlap shows when friends will be in the same city as you. Only friends you accept see your plans.</p>':'<div class="hd">See when friends overlap</div><p class="hint">Share where you will be, and find out when friends are in the same city as you.</p>'}

  /* an invite without a code: the App Store button on the invite page copies the friend's link, and the app reads it back on a tap.
     On for everyone since 2 Jan 2027, after a try on a real iPhone (/test-invito.html opens the app with ?invtest=1) */
  var INV_LINK=true, invTest=qs.has('invtest');
  function myInvLink(){return 'https://biancavalma.github.io/?i='+encodeURIComponent(myCode||'')}
  function copyNow(t){var ok=false,x=document.createElement('textarea');x.value=t;x.setAttribute('readonly','');x.style.cssText='position:fixed;top:0;left:0;opacity:0;font-size:16px';document.body.appendChild(x);
    try{x.select();x.setSelectionRange(0,t.length);ok=document.execCommand('copy')}catch(e){}x.remove();
    if(!ok)try{navigator.clipboard.writeText(t).catch(function(){})}catch(e){}}
  function readInv(){
    if(!navigator.clipboard||!navigator.clipboard.readText)return Promise.reject(new Error('no_clipboard'));
    return navigator.clipboard.readText().then(function(t){var m=/biancavalma\.github\.io\/?\?(?:[^\s#]*&)?i=([\w-]{6,80})/i.exec(String(t||''));return m?m[1]:''})}
  function showInvFound(){
    gate('<div class="hd">Did a friend invite you?</div><p class="hint">Tap below and we\u2019ll add their invite for you. If your iPhone asks, choose Paste.</p>'
      +'<p class="err" id="err"></p><button type="button" class="add hd" id="gpaste">Continue with my invite</button>'
      +'<button type="button" class="link" id="gskip">Sign in or use a code</button>');
    var b=$('gpaste'),fail=function(e){b.disabled=false;b.textContent='Continue with my invite';
      if(invTest){invDone(false,e?String(e.name||'')+' '+String(e.message||''):'empty');return}
      $('err').textContent='We couldn\u2019t find your invite. Tap your friend\u2019s link again, then come back here.'};
    b.onclick=function(){b.disabled=true;b.textContent='Looking\u2026';
      readInv().then(function(c){
        if(!c)return fail();
        if(invTest){invDone(c==='test123456',c==='test123456'?'':'other link');return}
        return api.inviteName(c).then(function(n){if(!n)return fail();invite=c;lsSet('ov-invite',c);log('inv_found');showEmail(n)})
      }).catch(fail)};
    $('gskip').onclick=function(){if(invTest)location.replace('/');else showEmail()};
  }
  function invDone(ok,why){
    gate('<div class="hd">'+(ok?'Funziona!':'Non ha letto l\u2019invito')+'</div><p class="hint">'+(ok?'Il tuo iPhone ha letto l\u2019invito. Dillo a Claude e lo accende per tutti.':'Manda uno screenshot a Claude: '+esc(why))+'</p><button type="button" class="add hd" id="gok">Torna a Overlap</button>');
    $('gok').onclick=function(){location.replace('/')}}
  function showEmail(name){
    gate(inviteLine(name)
      +'<div class="hd">Log in or sign up</div>'
      +'<div class="f"><label for="gem">Your email</label><input id="gem" type="email" inputmode="email" autocomplete="email" autocapitalize="off" placeholder="you@email.com" enterkeyhint="go" value="'+esc(gEmail)+'"></div>'
      +'<p class="err" id="err"></p><button type="button" class="add hd" id="gsend">Send me a code</button>'
      +'<p class="hint" style="margin-top:8px">No password. We email you a code, then ask your name and WhatsApp number.<br>Sorry for the extra step: we just need to check it\u2019s really your email, to keep your plans private.<br>By continuing you confirm you\u2019re 16 or older and accept the <a href="/terms.html" data-ext="1" target="_blank" rel="noopener">Terms</a> and <a href="/privacy.html" data-ext="1" target="_blank" rel="noopener">Privacy</a>.</p>');
    var go=function(){
      var em=String($('gem').value||'').trim().toLowerCase();
      if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)){$('err').textContent='Check your email address.';return}
      gEmail=em;try{localStorage.setItem('ov-email',em)}catch(e){}
      if(em===api.REVIEW_EMAIL){showPassword();return}
      $('gsend').disabled=true;$('gsend').textContent='Sending…';
      api.sendCode(em,invite||lsGet('ov-inv')).then(function(r){if(r==='new')showInvCode();else showCode()},function(e){
        $('gsend').disabled=false;$('gsend').textContent='Send me a code';
        $('err').textContent=/rate|seconds/i.test(e&&e.message||'')?'Too many tries. Wait a minute and try again.':'Could not send the code. Try again.'+(e&&e.message?' ('+String(e.message).slice(0,120)+')':'');
      });
    };
    $('gsend').onclick=go;
    $('gem').addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();go()}});
  }
  /* Overlap is invite only for now: a new email needs the code from a friend's invite message */
  function showInvCode(){
    gate('<div class="hd">Overlap is invite only for now</div><p class="hint">Tap your friend\u2019s invite link again, or ask them for their invite code.</p>'
      +'<div class="f"><label for="ginv">Invite code</label><input id="ginv" type="text" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="12" placeholder="ABC123" enterkeyhint="go"></div>'
      +'<p class="err" id="err"></p><button type="button" class="add hd" id="gok">Continue</button>'
      +'<p class="hint" style="margin-top:8px">No code? Ask Bianca!</p><button type="button" class="link" id="gback">Use a different email</button>');
    var go=function(){var c=String($('ginv').value||'').replace(/[^0-9a-zA-Z]/g,'');if(c.length<6){$('err').textContent='The code has 6 letters and numbers.';return}
      $('gok').disabled=true;$('gok').textContent='Checking\u2026';
      api.sendCode(gEmail,c).then(function(r){if(r==='new'){$('gok').disabled=false;$('gok').textContent='Continue';$('err').textContent='Could not check the code. Try again.';return}lsSet('ov-inv',c);showCode()},function(e){
        $('gok').disabled=false;$('gok').textContent='Continue';
        $('err').textContent=e&&e.code==='bad_code'?'That code doesn\u2019t work. Check it with your friend.':/rate|seconds/i.test(e&&e.message||'')?'Too many tries. Wait a minute and try again.':'Could not send the code. Try again.'})};
    $('gok').onclick=go;$('ginv').addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();go()}});
    $('gback').onclick=function(){showEmail()};setTimeout(function(){try{$('ginv').focus()}catch(x){}},50);
  }
  function showPassword(){
    gate('<div class="hd">Test account</div><div class="f"><label for="gpw">Password</label><input id="gpw" type="password" autocomplete="current-password" enterkeyhint="go"></div>'
      +'<p class="err" id="err"></p><button type="button" class="add hd" id="gok">Sign in</button><button type="button" class="link" id="gback">Use a different email</button>');
    var go=function(){$('gok').disabled=true;api.signInPassword(gEmail,$('gpw').value).then(function(s){start(s)},function(){$('gok').disabled=false;$('err').textContent='That password did not work.'})};
    $('gok').onclick=go;$('gpw').addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();go()}});
    $('gback').onclick=function(){showEmail()};
  }
  function showCode(){
    gate('<div class="hd">Check your email</div><p class="hint">We sent a code to '+esc(gEmail)+'. The newest email has the right one.</p>'
      +'<div class="f"><input id="gcode" class="code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="8" placeholder="········" aria-label="Code"></div>'
      +'<p class="err" id="err"></p><button type="button" class="add hd" id="gok">Sign in</button>'
      +'<button type="button" class="link" id="gnew">Send me a new code</button>'
      +'<button type="button" class="link" id="gback">Use a different email</button>');
    var go=function(){
      var c=String($('gcode').value||'').replace(/\D/g,'');
      if(c.length<6){$('err').textContent='Type the code from the email.';return}
      $('gok').disabled=true;$('gok').textContent='Signing in\u2026';
      api.verifyCode(gEmail,c).then(function(s){start(s)},function(e){$('gok').disabled=false;$('gok').textContent='Sign in';var m=String(e&&e.message||'');
        $('err').textContent=/expired/i.test(m)?'That code has expired. Tap \u201cSend me a new code\u201d below.':/fetch|network|load failed/i.test(m)?'Overlap could not be reached. Check your connection and try again.':'That code did not work. Check it, or tap \u201cSend me a new code\u201d below.'});
    };
    $('gok').onclick=go;
    $('gcode').addEventListener('input',function(){if(this.value.replace(/\D/g,'').length===8)go()});
    /* a new code is never refused: if it is too soon, the button counts down and sends it by itself */
    $('gnew').onclick=function(){var b=this;if(b.disabled)return;b.disabled=true;b.textContent='Sending\u2026';$('err').textContent='';
      var send=function(){api.sendCode(gEmail).then(function(){if(!b.isConnected)return;b.textContent='New code sent. Check your email';$('gcode').value='';$('err').textContent='';setTimeout(function(){if(b.isConnected){b.disabled=false;b.textContent='Send me a new code'}},15000)},
        function(e){if(!b.isConnected)return;var m=String(e&&e.message||''),w=+(m.match(/(\d+)\s*second/)||[])[1]||(/rate|second|too many/i.test(m)?30:0);
          if(!w){b.disabled=false;b.textContent='Send me a new code';$('err').textContent=/fetch|network|load failed/i.test(m)?'Overlap could not be reached. Check your connection and try again.':'Could not send the code. Try again.';return}
          var t=setInterval(function(){if(!b.isConnected){clearInterval(t);return}w--;if(w<=0){clearInterval(t);b.textContent='Sending\u2026';send()}else b.textContent='New code in '+w+'s'},1000);b.textContent='New code in '+w+'s'})};
      send()};
    $('gback').onclick=function(){showEmail(null)};
    setTimeout(function(){try{$('gcode').focus()}catch(e){}},50);
  }
  /* on iPhone, alerts only work from the Home Screen icon, so we ask people to add it first.
     Their email is kept with the invite, so the request is waiting for them inside the app. */
  function showInstall(name){
    gate(inviteLine(name)
      +'<div class="f"><label for="gem">Your email</label><input id="gem" type="email" inputmode="email" autocomplete="email" autocapitalize="off" placeholder="you@email.com" value="'+esc(gEmail)+'"></div>'
      +'<p class="err" id="err"></p><button type="button" class="add hd" id="gnext">Next</button>');
    $('gnext').onclick=function(){
      var em=String($('gem').value||'').trim().toLowerCase();
      if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)){$('err').textContent='Check your email address.';return}
      gEmail=em;try{localStorage.setItem('ov-email',em)}catch(e){}
      var after=function(){
        if(api.APPSTORE){
          gate('<div class="hd">Get the Overlap app</div><p class="hint">It\u2019s free on the App Store.</p>'
            +'<ol class="steps"><li><span>Tap the button below and download Overlap</span></li><li><span>Open it and sign in with '+esc(em)+'</span></li></ol>'
            +'<a class="add hd" style="display:flex;align-items:center;justify-content:center;text-decoration:none;margin-top:8px" href="'+esc(api.APPSTORE)+'" target="_blank" rel="noopener">Get Overlap</a>'
            +'<button type="button" class="link" id="gweb">Use it in the browser instead</button>');
          $('gweb').onclick=function(){showEmail(name)};
          return;
        }
        gate('<div class="hd">Add Overlap to your Home Screen</div><p class="hint">So it opens like an app and can tell you when you overlap.</p>'+installSteps()
          +'<p class="hint" style="margin-top:10px">Then open it from the icon and sign in with '+esc(em)+'.</p>'
          +'<button type="button" class="link" id="gweb">Continue in the browser instead</button>');
        $('gweb').onclick=function(){showEmail(name)};
      };
      if(invite){$('gnext').disabled=true;api.requestByCode(invite,em).then(after,after)}else after();
    };
  }

  /* iPhone visitors and new people: one still screen, two smiling pins meeting, the inviter and how many friends are on Overlap, one App Store button */
  var PIN='<path d="M50 0C22 0 0 22 0 50c0 35 50 80 50 80s50-45 50-80C100 22 78 0 50 0z"';
  function pinFace(fill,cheek){return '<g>'+PIN+' fill="'+fill+'"/><circle cx="36" cy="48" r="5" fill="#2A2426"/><circle cx="64" cy="48" r="5" fill="#2A2426"/><circle cx="26" cy="62" r="7" fill="'+cheek+'"/><circle cx="74" cy="62" r="7" fill="'+cheek+'"/><path d="M41 60q9 9 18 0" stroke="#2A2426" stroke-width="3.5" fill="none" stroke-linecap="round"/></g>'}
  function pinsSvg(small){return '<svg class="'+(small?'pinsm':'wpins')+'" viewBox="'+(small?'60 100 200 180':'0 0 320 300')+'" role="img" aria-label="Two map pins with smiling faces leaning in to meet"><ellipse class="pinsh" cx="160" cy="262" rx="70" ry="10"/>'
    +'<g transform="translate(110,120) rotate(-35 50 130)">'+pinFace('#EE6F98','#F7A9C0')+'</g><g transform="translate(110,120) rotate(35 50 130)">'+pinFace('#FFD54A','#FFB27A')+'</g></svg>'}
  function showWelcome(name,card){
    splashOff();$('gate').hidden=true;$('app').hidden=true;
    var n=card&&card.friends>0?Math.round(card.friends):0;
    var ini=String(card&&card.initials||(name&&name!=='A friend'?name.charAt(0):'')).toUpperCase().slice(0,2);
    var who=name&&name!=='A friend'?'<div class="wwho"><span class="wav">'+(ini?'<span class="wci c1">'+esc(ini)+'</span>':'')+(n?'<span class="wci c2">+'+(n>99?'99':n)+'</span>':'')+'</span>'
      +'<p><b>'+esc(name)+'</b> '+(n?'and '+n+(n===1?' friend are':' friends are'):'is')+' on Overlap</p></div>':'';
    var w=$('welc');
    w.innerHTML='<div class="wtop">'+pinsSvg()+'</div><div class="wpanel"><h1>See who’s there when you are.</h1>'+who
      +'<div class="wapp"><span class="wicon"><svg viewBox="0 0 320 300" aria-hidden="true"><g transform="translate(110,120) rotate(-35 50 130)">'+PIN+' fill="#EE6F98"/></g><g transform="translate(110,120) rotate(35 50 130)">'+PIN+' fill="#FFD54A"/></g></svg></span><span class="wtx"><b>Overlap Friends</b><i>App Store · Free</i></span></div>'
      +'<a class="wget" href="'+esc(api.APPSTORE)+'" target="_blank" rel="noopener">Get on App Store</a></div>';
    if(INV_LINK&&invite)w.querySelector('.wget').addEventListener('click',function(){copyNow('https://biancavalma.github.io/?i='+encodeURIComponent(invite))});
    w.hidden=false;document.documentElement.classList.add('welcome');
  }

  /* ---------- start ---------- */

  function firstShow(){
    $('gate').hidden=true;$('app').hidden=false;$('gbody').innerHTML='';
    var d0=qs.get('d');if(d0&&ISO.test(d0)){var p=parts(d0);vy=p.y;vm=p.m}
    if(location.search)history.replaceState(null,'',import.meta.env.BASE_URL);
    renderAll();setHdr();if(tab==='cal')toToday(false);fuseCal();
    ready=true;splashOff();
  }
  /* signed in last time: show the saved plans at once, while the sign-in is checked behind */
  var early='',earlyJ='';
  function earlyShow(){
    var h=!invite&&api.sessionHint&&api.sessionHint();if(!h)return;uid=h.id;myEmail=String(h.email||'');
    var c=readCache();if(!c)return;
    try{var j=JSON.stringify(c);apply(c);firstShow();early=uid;earlyJ=j}catch(e){early=''}
  }
  function start(s){
    uid=s.user.id;myEmail=String(s.user.email||'');
    if(!booted){booted=true;try{var dr0=JSON.parse(sessionStorage.getItem('ov-say')||'null');if(dr0&&dr0.v&&Date.now()-dr0.t<12e4&&!sheet)setTimeout(function(){if(!sheet)$('add').click()},600)}catch(e){}setTimeout(syncPlaces,3000);setTimeout(moveAv,4000);holLoad();api.watch(reload);document.addEventListener('visibilitychange',function(){if(document.hidden)return;
      /* the app can stay open for days: when it comes back, today moves on too */
      var t2=new Date(),T2=iso(t2.getFullYear(),t2.getMonth(),t2.getDate());if(T2!==T){n0=t2;T=T2;renderAll()}
      reload()})}
    var sc=!invite&&lsGet('ov-inv');if(sc&&api.acceptShort){lsSet('ov-inv','');api.acceptShort(sc).then(function(r){if(r)setTimeout(function(){toast(r==='friend'?'You\u2019re friends on Overlap now':'Request sent to your friend')},1500)},function(){})}
    var acc=(invite?api.acceptCode(invite).then(function(r){setTimeout(function(){toast(r==='friend'?'You\u2019re friends on Overlap now':'Request sent. You\u2019ll see each other\u2019s plans once it\u2019s accepted.')},1500)},function(){}):Promise.resolve()).then(function(){return api.claimInvites?api.claimInvites().catch(function(){}):0});
    var shown=early===uid,lastJ=shown?earlyJ:'';early='';earlyJ='';
    function show(d){
      /* nothing changed since the saved copy: leave the screen alone, so photos don't blink */
      var j=JSON.stringify(d);if(shown&&j===lastJ)return;lastJ=j;
      apply(d);
      if(shown){var open=sheet==='add'||sheet==='home'||sheet==='hello'||sheet==='invite';if(open){renderTop();renderReqs();renderAlerts();renderPills();renderGrid();renderList();renderFriends()}else renderAll();return}
      shown=true;firstShow();
    }
    /* open straight away with what we had last time, then refresh it */
    var c=invite||shown?null:readCache();if(c){try{show(c)}catch(e){shown=false}}
    return acc.then(function(){try{localStorage.removeItem('ov-invite')}catch(e){}invite='';return api.loadAll(uid)}).then(function(d){
      saveCache(d);offline(false);var first=!shown;show(d);
      welcome();joinTrips();openPlan();showReqs();renderPh();
      if(lsGet('ov-oc')!==T){lsSet('ov-oc',T);var oc=overlaps(false).length;if(oc)log('ov_count',oc)}
      if(first&&qs.get('add')==='1'&&!sheet&&people[0].home)$('add').click();
      api.syncPush().then(function(){renderAlerts();if(sheet==='home')renderSheet();askAlertsOnce()},function(){});
      loadNews();
    },function(){if(shown){offline(true);return}gate('<div class="hd">Could not load Overlap</div><p class="hint">Check your connection and try again.</p><button type="button" class="add hd" id="gretry">Try again</button>');$('gretry').onclick=function(){location.reload()}});
  }
  /* trips picked with "Me too" on an invite link: added once signed in, unless already there */
  function joinTrips(){var l=joinList();if(!l.length)return;joinSave([]);var added=[];
    l.forEach(function(o){if(o.b<T)return;if(people[0].stays.some(function(s){return s.a<=o.b&&s.b>=o.a}))return;addMine({city:o.city,a:o.a,b:o.b,e:''});added.push(o.city);log('join_trip')});
    if(added.length){index();renderAll();tap('success');toast((added.length===1?'Trip added: ':'Trips added: ')+added.join(', '))}}
  /* opened a group plan link: join straight away if "I'm in" was tapped before signing up, otherwise show it */
  function openPlan(){if(!planOpen)return;var code=planOpen,yes=lsGet('ov-plan-join')===code;planOpen='';try{localStorage.removeItem('ov-plan-open');localStorage.removeItem('ov-plan-join')}catch(e){}
    api.planInfo(code).then(function(d){if(!d)return;planCode=code;planData=d;
      if(yes&&!d.joined&&!d.mine)joinPlanNow(code,d).catch(function(){sheet='planjoin';renderSheet()});else if(!sheet){sheet='planjoin';selD=null;renderSheet()}})}
  function boot(){
    /* right after deleting the account: say it happened, then the login page */
    if(qs.get('deleted')==='1'){qs.delete('deleted');history.replaceState(null,'',import.meta.env.BASE_URL);
      gate('<div class="hd">Your account is deleted</div><p class="hint">Your trips and friends are gone from Overlap. You can come back any time with a new account.</p><button type="button" class="add hd" id="gdone">Done</button>');
      $('gdone').onclick=function(){boot()};return}
    if(!api.configured){gate('<div class="hd">Almost there</div><p class="hint">Overlap is not connected to its database yet. Follow SETUP.md.</p>');return}
    if(!api.native&&import.meta.env.BASE_URL==='/'&&'serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(function(){});
    /* on an iPhone the website pushes hard for the app: one screen, a big App Store button; on iPhone and iPad Overlap is only the app */
    if(api.isIOS&&!api.native&&api.APPSTORE){
      var nmP=invite?api.inviteName(invite).catch(function(){return null}):Promise.resolve(null);
      var cdP=invite&&api.inviteCard?api.inviteCard(invite).catch(function(){return null}):Promise.resolve(null);
      Promise.all([nmP,cdP]).then(function(r){showWelcome(r[0],r[1])});
      return;
    }
    /* iPhone app older than 1.3.0 (no mic): a small banner asks to update from the App Store, once per day after Later */
    if(api.native&&!window.OverlapNative.speech)setTimeout(showUpdate,1500);
    if(qs.has('shottest'))lsSet('ov-shot','1');
    if(invTest&&api.native){showInvFound();return}
    earlyShow();
    api.session().then(function(s){
      if(s)return start(s);
      if(early){early='';uid='';ready=false}
      var pg=planOpen?api.planInfo(planOpen).then(function(d){planGate=d}).catch(function(){}):Promise.resolve();
      var nm=pg.then(function(){return invite?Promise.all([api.inviteName(invite),api.invitePlanCount?api.invitePlanCount(invite).catch(function(){return 0}):0]).then(function(r){
        invPlans=[];invCount=+r[1]||0;return r[0]}):null});
      nm.then(function(name){
        if(api.isIOS&&!api.standalone)showInstall(name);
        else if(INV_LINK&&api.native&&!name&&!planGate&&!gEmail)showInvFound();
        else showEmail(name);
      });
    });
  }

  function showUpdate(){
    try{if(localStorage.getItem('ov-upd-later')===new Date().toDateString())return}catch(e){}
    if($('updbar'))return;
    var d=document.createElement('div');d.id='updbar';d.className='updbar';
    d.innerHTML='<span class="tx"><b>New Overlap is here</b>Update to get the new icon and the mic</span><button type="button" class="go">Update</button><button type="button" class="x" aria-label="Later">\u00d7</button>';
    document.body.appendChild(d);
    d.querySelector('.go').onclick=function(){api.openExternal(api.APPSTORE)};
    d.querySelector('.x').onclick=function(){try{localStorage.setItem('ov-upd-later',new Date().toDateString())}catch(e){}d.remove()};
  }

  /* Safari zooms into any field whose text renders under 16px on screen. Scale field text so it never does. */
  function fit(){
    var o=window.orientation,land=(screen.orientation&&/landscape/.test(screen.orientation.type))||o===90||o===-90;
    var sw=land?Math.max(screen.width,screen.height):Math.min(screen.width,screen.height);
    var ratio=sw&&window.innerWidth>sw?window.innerWidth/sw:1;
    var inp=Math.min(26,Math.ceil(17*ratio));
    document.documentElement.style.setProperty('--inp',inp+'px');
    document.documentElement.style.setProperty('--ps',(12.5/inp).toFixed(3));
  }
  fit();window.addEventListener('resize',fit);window.addEventListener('orientationchange',fit);

  /* no photo yet: a small reminder on top of Calendar and Friends, until there is one; × hides it for 3 days */
  var topCard=false;
  function phHtml(){var m=people[0];if(topCard&&tab==='fr')return '';if(!ready||!m||!m.id||m.av||m.avCol===false||!m.full)return '';if(lsGet('ov-born')===T)return '';var t=+(lsGet('ov-phno')||0);if(Date.now()-t<3*864e5)return '';
    return '<div class="phr"><label class="avpick phl">'+face(0,44,false)+'<span class="avplus">+</span><input class="avin" type="file" accept="image/*" hidden></label><span class="phx"><b>Add your photo</b><i>So friends know it’s you</i></span>'
      +'<label class="avpick padd phb">Add<input class="avin" type="file" accept="image/*" hidden></label><button type="button" class="phn" id="phno" aria-label="Not now">×</button></div>'}
  function renderPh(){var h='';/* the photo reminder lives on You now: a dot on the tab, the + silhouette on the page */['phr1','phr2'].forEach(function(id){var el=$(id);if(el)el.innerHTML=h})}
  (function(){try{var c=$('calconn'),o=$('ovlist');if(c&&!$('phr1')){var d=document.createElement('div');d.id='phr1';c.parentNode.insertBefore(d,c)}if(o&&!$('phr2')){var e=document.createElement('div');e.id='phr2';o.parentNode.insertBefore(e,o)}}catch(x){}})();
  document.addEventListener('click',function(e){if(!e.target.closest('#phno'))return;tap();lsSet('ov-phno',String(Date.now()));renderPh()});
  function renderAll(){renderPh();renderTop();renderMe();renderReqs();renderAlerts();renderTabs();renderOverlaps();renderPh();renderPills();renderGrid();renderList();renderFriends();renderFrCnt();renderSheet();renderHq();renderMap();mapShow();renderAct();meFit()}
  $('keyh').innerHTML=HEART;
  /* start once the page itself has loaded, so photos don't keep the phone's launch picture up */
  if(import.meta.env.PROD)checkUpdate();
  (function(){var on=false,go=function(){if(!on){on=true;boot()}};if(document.readyState==='complete')go();else{window.addEventListener('load',go);setTimeout(go,300)}})();
