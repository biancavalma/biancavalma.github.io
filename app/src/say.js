// A spoken or typed sentence becomes a trip to confirm, in Italian, English, German, French and Spanish.
// "New York from 7 to 15 August", "sarò a Firenze dal 3 al 6 marzo per un matrimonio", "Paris du 6 au 10 janvier"
var SAY_MON=(function(){var o={},L=[
  ['gennaio gen january jan januar jänner janvier janv enero ene',0],['febbraio feb february februar février fevrier févr fevr febrero',1],
  ['marzo mar march märz maerz mars',2],['aprile apr april avril avr abril abr',3],['maggio mag may mai mayo',4],
  ['giugno giu june jun juni juin junio',5],['luglio lug july jul juli juillet juil julio',6],['agosto ago august aug août aout',7],
  ['settembre sett set september sept sep septembre septiembre setiembre',8],['ottobre ott october oct oktober okt octobre octubre',9],
  ['novembre nov november noviembre',10],['dicembre dic december dec dezember dez décembre decembre déc diciembre',11]];
  L.forEach(function(x){x[0].split(' ').forEach(function(w){o[w]=x[1]})});return o})();
var SAY_MRX='('+Object.keys(SAY_MON).sort(function(a,b){return b.length-a.length}).join('|')+')\\.?(?![a-zà-ÿ])';
var SAY_NUMW={due:2,two:2,zwei:2,deux:2,dos:2,tre:3,three:3,drei:3,trois:3,tres:3,quattro:4,four:4,vier:4,quatre:4,cuatro:4,cinque:5,five:5,'fünf':5,cinq:5,cinco:5,sei:6,six:6,sechs:6,seis:6,sette:7,seven:7,sieben:7,sept:7,siete:7,otto:8,eight:8,acht:8,huit:8,ocho:8,nove:9,nine:9,neun:9,neuf:9,nueve:9,dieci:10,ten:10,zehn:10,dix:10,diez:10,undici:11,eleven:11,dodici:12,twelve:12,quindici:15,fifteen:15,venti:20,twenty:20,trenta:30,thirty:30,primo:1,first:1,premier:1,primero:1,erster:1,ersten:1};
var SAY_ONE='(?:un|una|uno|a|an|one|ein|eine|einen|une)';
function sayParse(text,today){
  var raw=String(text||''), t=' '+raw.toLowerCase().replace(/[’`´]/g,"'").replace(/[;!?]/g,' ').replace(/,/g,' , ')+' ';
  t=t.replace(/(\d+)\s*(st|nd|rd|th|°|º|ª|er|ère|eme|ème)(?![a-z])/g,'$1').replace(/(\d+)\.(?=\s|$)/g,'$1');
  t=t.replace(/[a-zà-ÿ]+/g,function(w){return SAY_NUMW[w]!=null&&!SAY_MON.hasOwnProperty(w)?String(SAY_NUMW[w]):w}).replace(/\s+/g,' ');
  var T0=new Date(today+'T12:00:00'), spans=[], D=[];
  /* a year written out (December 21, 2026 / gennaio 2027 / de enero de 2027 / dicembre '26) is part of the date right before it, never the place or the note */
  var YR=[];
  t=t.replace(/(?<!\d)(20\d{2})-(\d{1,2})-(\d{1,2})(?!\d)/g,function(m,y0,mo,d){return d+'/'+mo+'/'+y0});
  var yrCut=function(re,before){t=t.replace(new RegExp(re,'g'),function(m,keep,yy,off){if(typeof off!=='number')off=arguments[arguments.length-2];
    var y4=before?keep:arguments[arguments.length-3],k=before?'':keep;YR.push({i:off+k.length,y:y4.length===2?2000+ +y4:+y4,next:before});return k+new Array(m.length-k.length+1).join(' ')})};
  yrCut("((?:(?<![a-zà-ÿ])"+SAY_MRX.replace('(','(?:')+"|(?<![\\d/.:])\\d{1,2}))(?:\\s*,\\s*|\\s+)(?:(?:of|del|de|di|nel|in|im|en)\\s+)?'?(20\\d{2}|(?<=')\\d{2})(?![\\d:/])",false);
  yrCut("(?<!\\d)(20\\d{2})\\s+(?=(?:"+Object.keys(SAY_MON).join('|')+")(?![a-zà-ÿ]))",true);
  /* the first, second, last weekend of a month: l'ultimo weekend di aprile, the last weekend of April, le dernier week-end d'avril */
  var NTH={'1':1,secondo:2,second:2,'2':2,zweiten:2,zweites:2,'deuxième':2,deuxieme:2,segundo:2,terzo:3,third:3,'3':3,dritten:3,drittes:3,'troisième':3,troisieme:3,tercer:3,tercero:3,quarto:4,fourth:4,'4':4,vierten:4,viertes:4,'quatrième':4,quatrieme:4,cuarto:4,ultimo:-1,'último':-1,last:-1,letzten:-1,letztes:-1,letzte:-1,dernier:-1},nthW=null;
  var nthM=new RegExp("(?<![a-zà-ÿ\\d'])(?:l'|il\\s+|the\\s+|le\\s+|el\\s+|am\\s+|das\\s+|au\\s+)?("+Object.keys(NTH).join('|')+")\\s+(?:fine\\s*settimana|fine-settimana|weekend|week-end|wochenende|fin\\s+de\\s+semana)\\s*(?:(?:del\\s+mese\\s+di|du\\s+mois\\s+de|del\\s+mes\\s+de|di|del|of|in|im|de|en)\\s+|d')"+SAY_MRX).exec(t);
  if(nthM){nthW={n:NTH[nthM[1]],m:SAY_MON[nthM[2]]};spans.push([nthM.index,nthM.index+nthM[0].length]);t=t.slice(0,nthM.index)+t.slice(nthM.index,nthM.index+nthM[0].length).replace(/[a-zà-ÿ']/g,'_')+t.slice(nthM.index+nthM[0].length)}
  /* told in the past tense (sono stata, I was, ich war...): the trip already happened, so the dates stay in the past */
  var past=/(?<![a-zà-ÿ])(?:sono\s+stat[aoie]|siamo\s+stat[ie]|sono\s+andat[aoie]|siamo\s+andat[ie]|ero|eravamo|stata|stato|scors[oa]|i\s+was|we\s+were|i\s+went|we\s+went|was|were|went|last|ich\s+war|wir\s+waren|war|waren|gewesen|letzten?|j'étais|j'etais|j'ai\s+été|j'ai\s+ete|étais|été|dernier|dernière|estuve|estuvimos|estaba|fui|fuimos|pasado)(?![a-zà-ÿ])/.test(t);
  function take(re,fn){var r=new RegExp(re,'g'),m;while((m=r.exec(t))){var a=m.index,b=a+m[0].length;if(spans.some(function(s){return a<s[1]&&b>s[0]}))continue;spans.push([a,b]);fn(m,a)}}
  // dates: 6/1, 6.1.2027 (day/month)
  take('(?<![\\d/.])(\\d{1,2})[/.](\\d{1,2})(?:[/.](\\d{2,4}))?(?![\\d/.])',function(m,a){var mo=+m[2],dd=+m[1];/* 12/19/2026, the American way: only when it cannot be anything else */if(mo>12&&mo<=31&&dd<=12){dd=mo;mo=+m[1]}if(mo>=1&&mo<=12)D.push({i:a,d:dd,m:mo-1,y:m[3]?(m[3].length===2?2000+ +m[3]:+m[3]):undefined})});
  // 6 gennaio, 6 of january, 6 de enero, 6 di gennaio
  take('(\\d{1,2})\\s+(?:of\\s+|di\\s+|de\\s+|del\\s+)?'+SAY_MRX,function(m,a){D.push({i:a,d:+m[1],m:SAY_MON[m[2]]})});
  // january 6, jan 6
  take(SAY_MRX+'\\s+(\\d{1,2})(?!\\d|\\s*[/.:]\\d)(?!\\s+(?:of\\s+|di\\s+|de\\s+)?'+SAY_MRX+')',function(m,a){D.push({i:a,d:+m[2],m:SAY_MON[m[1]]})});
  // a bare day number: dal 6 al 10 gennaio
  take('(?<![\\d:])(\\d{1,2})(?![\\d:])(?!\\s*(?:giorn|day|tag|jour|d[ií]a|nott|night|n[äa]cht|nuit|noche|settiman|week|woch|semai|seman|h\\b|ore|uhr|pm|am\\b))',function(m,a){var n=+m[1];if(n>=1&&n<=31)D.push({i:a,d:n,m:null})});
  var whole=null,MO=[];
  take('(?<![a-zà-ÿ])(?:tutto(?:\\s+il\\s+mese\\s+di)?|tutto\\s+il|nel\\s+mese\\s+di|in|a|ad|im|en|nel|di|during|durante|throughout|per\\s+tutto|tutto(?:\\s+il\\s+mese\\s+di)?|tutto\\s+il|all\\s+of|the\\s+whole\\s+of|whole|all|den\\s+ganzen|ganzen|tout|todo(?:\\s+el\\s+mes\\s+de)?|todo)\\s+'+SAY_MRX,function(m,a){whole=SAY_MON[m[1]];MO.push({i:a,m:whole})});
  D.sort(function(x,y){return x.i-y.i});
  // relative days
  var rel=null;
  take("(?<![a-zà-ÿ])(?:dopodomani|day after tomorrow|übermorgen|après[- ]demain|pasado mañana)(?![a-zà-ÿ])",function(){rel=2});
  take("(?<![a-zà-ÿ])(?:oggi|today|heute|aujourd'hui|hoy)(?![a-zà-ÿ])",function(){if(rel==null)rel=0});
  take("(?<![a-zà-ÿ])(?:domani|tomorrow|morgen|demain|mañana)(?![a-zà-ÿ])",function(){if(rel==null)rel=1});
  // a weekday: venerdì, friday, freitag, vendredi, viernes = the next one
  var WD=[['domenica sunday sonntag dimanche domingo',0],['lunedì lunedi monday montag lundi lunes',1],['martedì martedi tuesday dienstag mardi martes',2],['mercoledì mercoledi wednesday mittwoch mercredi miércoles miercoles',3],['giovedì giovedi thursday donnerstag jeudi jueves',4],['venerdì venerdi friday freitag vendredi viernes',5],['sabato saturday samstag samedi sábado sabado',6]],WDM={};
  var WDS=[];
  WD.forEach(function(x){x[0].split(' ').forEach(function(w){WDM[w]=x[1]})});
  take('(?<![a-zà-ÿ])(?:(?:next|prossimo|nächsten|naechsten|prochain|próximo|proximo|this|questo|on|il|el|le|am)\\s+)*('+Object.keys(WDM).join('|')+')(?![a-zà-ÿ])',function(m){WDS.push(WDM[m[1]])});
  var wk=null;
  take("(?<![a-zà-ÿ])(?:(?:questo|this|il|the|dieses|ce|este|el|next|prossimo|nächstes|naechstes|prochain|próximo|proximo)\\s+)*(?:fine\\s*settimana|weekend|week-end|wochenende|fin de semana)(?:\\s+(?:prossimo|prochain|que viene))?",function(m){wk=/next|prossimo|nächstes|naechstes|prochain|próximo|proximo|que viene/.test(m[0])?'next':'this'});
  take("(?<![a-zà-ÿ])(?:(?:la\\s+|the\\s+|el\\s+)?(?:settimana prossima|prossima settimana|next week|nächste woche|naechste woche|semaine prochaine|la semaine prochaine|próxima semana|proxima semana|semana que viene))",function(){wk='nextweek'});
  // how long: per una settimana, for 3 days, für 5 Nächte, pendant 3 jours, durante 2 semanas, 4 notti
  var dur=null;
  take("(?:(?:per|for|für|fuer|pour|pendant|durante|por|während)\\s+)?(?:(\\d{1,2})|"+SAY_ONE+")\\s+(giorni|giorno|days?|tage?n?|jours?|d[ií]as?|notti|notte|nights?|n[äa]chte?|nuits?|noches?|settimane|settimana|weeks?|wochen?|semaines?|semanas?)(?![a-z])",function(m){var q=m[1]?+m[1]:1,u=m[2];dur=/settim|week|woch|semai|seman/.test(u)?q*7:/nott|night|n[äa]cht|nuit|noch/.test(u)?q+1:q});
  /* a month with no day and no small word before it: "Bali January 2027", "December 2026 to January 2027" */
  if(!D.length&&!nthW&&rel==null&&!WDS.length&&!wk)take('(?<![a-zà-ÿ])'+SAY_MRX,function(m,a){if(m[1].length>=5||MO.length||YR.some(function(q){return q.i>a&&q.i<=a+m[0].length+1}))MO.push({i:a,m:SAY_MON[m[1]]})});
  MO.sort(function(x,y){return x.i-y.i});if(MO.length)whole=MO[0].m;
  /* each year goes to the date it follows (or, written first, to the one after it) */
  var tie=function(L){YR.forEach(function(q){var h=null;L.forEach(function(x){if(q.next?x.i>=q.i&&!h:x.i<q.i)h=x});if(h&&h.y==null)h.y=q.y})};
  tie(D.length?D:MO);
  var nthY=nthW&&YR.length?YR[0].y:null,hasY=YR.length>0||D.some(function(x){return x.y!=null});
  /* first and last year of a stretch when one or both are written; the missing one follows from the order of the dates */
  function span(ya,yb,mkA,mkB){var a,b;
    if(ya!=null){a=mkA(ya);b=mkB(yb!=null?yb:ya);if(a&&b&&b<a&&yb==null)b=mkB(ya+1)}
    else{b=mkB(yb);a=mkA(yb);if(a&&b&&a>b)a=mkA(yb-1);
      /* "28 December to 3 January, 2026" said in December 2026: the year meant is the first one; ask to be sure */
      if(a&&b&&!past&&b<addd(T0,0)&&a.getFullYear()<b.getFullYear()&&mkB(yb+1)>=addd(T0,0)){a=mkA(yb);b=mkB(yb+1);ask=true}}
    return a&&b&&a<=b?[a,b]:null}
  function mk(y,mo,d){var x=new Date(y,mo,d,12);return x.getMonth()!==((mo%12)+12)%12?null:x}
  function addd(x,n){return new Date(x.getFullYear(),x.getMonth(),x.getDate()+n,12)}
  var A=null,B=null,ask=false,y=T0.getFullYear();
  var withM=D.filter(function(x){return x.m!=null});
  /* days without a month (dal 2 al 5): this month if still to come, otherwise next month */
  if(D.length>=2&&!withM.length&&(spans.length>D.length||/(?:dal|from|du|del|vom|desde|tra|between|entre)\s+\d/.test(t))){var mm=past?(D[0].d<=T0.getDate()?T0.getMonth():T0.getMonth()-1):D[0].d>=T0.getDate()?T0.getMonth():T0.getMonth()+1;if(mm<0){mm=11;y--}D[0].m=mm%12;if(mm>11)y++;withM=[D[0]]}
  var SP=null;
  if(nthW){
    var sat=function(yy){var x;if(nthW.n>0){var f1=new Date(yy,nthW.m,1,12);x=mk(yy,nthW.m,1+(6-f1.getDay()+7)%7+7*(nthW.n-1))}else{var l1=new Date(yy,nthW.m+1,0,12);x=addd(l1,-((l1.getDay()+1)%7))}return x};
    A=sat(nthY||y);if(!A)return null;B=addd(A,1);
    if(!nthY&&!past&&B<new Date(T0.getFullYear(),T0.getMonth(),T0.getDate(),0)){A=sat(y+1);if(!A)return null;B=addd(A,1)}
  }else if(D.length>=2&&withM.length){
    /* a list of days, "24, 25 e 26 dicembre": from the first to the last */
    if(D.length>2&&withM.length===1&&(D[0].m!=null||D[D.length-1].m!=null)&&D.every(function(x,k){return !k||x.d>D[k-1].d}))D=[D[0],D[D.length-1]];
    var s0=D[0],e0=D[1],sm=s0.m,em=e0.m,inferred=false;
    if(sm==null){sm=em!=null?em:withM[0].m;inferred=true}
    if(em==null)em=sm;
    var ly=e0.y;if(s0.y==null&&ly==null)D.forEach(function(x){if(x.y!=null)ly=x.y});
    if(s0.y!=null||ly!=null){
      /* "28 to 3 January 2027": the first day is in the month before */
      if(inferred&&s0.d>e0.d){B=mk(ly!=null?ly:s0.y,em,e0.d);A=mk(ly!=null?ly:s0.y,em-1,s0.d);ask=true;if(!A||!B)return null}
      else{SP=span(s0.y,ly,function(q){return mk(q,sm,s0.d)},function(q){return mk(q,em,e0.d)});if(!SP)return null;A=SP[0];B=SP[1]}
    }else{
    A=mk(y,sm,s0.d);B=A?mk(y,em,e0.d):null;if(!A||!B)return null;
    if(B<A&&!inferred)B=mk(y+1,em,e0.d);
    if(!past&&B<new Date(T0.getFullYear(),T0.getMonth(),T0.getDate(),0)){A=mk(A.getFullYear()+1,sm,s0.d);B=mk(B.getFullYear()+1,em,e0.d)}
    if(B<A){if(inferred){A=mk(A.getFullYear(),sm-1,s0.d);ask=true;if(!A||B<A)return null}else B=mk(B.getFullYear()+1,em,e0.d)}
    }
  }else if(withM.length===1&&D.length===1){
    A=mk(withM[0].y!=null?withM[0].y:y,withM[0].m,withM[0].d);if(!A)return null;
    if(withM[0].y==null&&!past&&A<new Date(T0.getFullYear(),T0.getMonth(),T0.getDate(),0))A=mk(++y,withM[0].m,withM[0].d);
    B=dur?addd(A,dur-1):A;
  }else if(whole!=null&&!D.length&&(hasY||MO.length>1)){
    var m0=MO[0],m9=MO[MO.length-1],mA=function(q){return mk(q,m0.m,1)},mB=function(q){return new Date(q,m9.m+1,0,12)};
    if(!hasY)m0.y=mB(m9.m<m0.m?y+1:y)<T0?y+1:y;
    SP=span(m0.y,m0===m9?m0.y:m9.y,mA,mB);if(!SP)return null;A=SP[0];B=SP[1];if(!past&&A<T0&&B>=T0)A=addd(T0,0);
  }else if(whole!=null&&!D.length){A=mk(y,whole,1);B=new Date(y,whole+1,0,12);if(B<T0){A=mk(++y,whole,1);B=new Date(y,whole+1,0,12)}else if(A<T0)A=addd(T0,0);
  }else if(WDS.length>=2||(WDS.length===1&&rel!=null)){
    /* giovedì e domenica, da giovedì a domenica, thursday to sunday, domani fino a domenica */
    var s1=rel!=null?rel:(WDS[0]-T0.getDay()+7)%7;A=addd(T0,s1);var e1=WDS[WDS.length-1];B=addd(A,(e1-A.getDay()+7)%7||(rel!=null?0:7))
  }else if(WDS.length===1){var k1=(WDS[0]-T0.getDay()+7)%7;A=addd(T0,k1||7);B=dur?addd(A,dur-1):A}
  else if(rel!=null){A=addd(T0,rel);B=dur?addd(A,dur-1):A}
  else if(D.length===1&&D[0].m==null){var m1=D[0].d>=T0.getDate()?T0.getMonth():T0.getMonth()+1,y1=y;if(m1>11){m1=0;y1++}A=mk(y1,m1,D[0].d);if(!A)return null;B=dur?addd(A,dur-1):A}
  else if(wk){var k=(6-T0.getDay()+7)%7;
    if(wk==='nextweek'){var mon=(8-T0.getDay())%7||7;A=addd(T0,mon);B=addd(A,6)}
    else{if(wk==='next'&&k<2)k+=7;A=addd(T0,k);B=addd(A,1)}
    if(dur&&wk!=='nextweek')B=addd(A,dur-1)}
  else return null;
  /* a past trip that came out in the future: the same dates one year (or, with no month said, one month) earlier */
  if(past&&!hasY&&A&&B&&A>T0){var back=function(x){return withM.length||nthW?mk(x.getFullYear()-1,x.getMonth(),x.getDate()):mk(x.getFullYear(),x.getMonth()-1,x.getDate())};var A2=back(A),B2=back(B);if(A2&&B2){A=A2;B=B2}}
  // what is left: the place, and the reason for the trip
  var left='';spans.sort(function(a,b){return a[0]-b[0]});var pos=0;spans.forEach(function(s){left+=t.slice(pos,s[0])+' ';pos=s[1]});left+=t.slice(pos);
  var w=left.replace(/[.]/g,' ').split(/\s+/).filter(Boolean), note='', cut=-1;
  var PUR=/^(matrimonio|wedding|hochzeit|mariage|boda|lavoro|work|arbeit|travail|trabajo|business|affaires|negocios|vacanza|vacanze|holiday|holidays|vacation|urlaub|ferien|vacances|vacaciones|conferenza|conference|konferenz|conférence|conferencia|congresso|congress|compleanno|birthday|geburtstag|anniversaire|cumpleaños|festa|party|fête|fiesta|visita|visit|visite|besuch|concerto|concert|konzert|concierto|meeting|riunione|réunion|reunión|fiera|fair|messe|feria|laurea|graduation|battesimo|christening|baptême|bautizo|ski|sci|skiurlaub|yoga|retreat|corso|course|kurs|cours|curso|capodanno|natale|christmas|weihnachten|noël|navidad|pasqua|easter|ostern|pâques|ferragosto|addio|bachelorette|bachalorette|bachelor|nubilato|celibato|polterabend|evjf|evg|despedida|weekend)$/;
  var ART=/^(per|for|für|fuer|zum|zur|pour|por|para|un|una|uno|a|an|ein|eine|einen|une|il|la|lo|le|the|ferma|di|del|della|de|du|des|el|los|las|al|au|aux)$/;
  for(var i=0;i<w.length;i++){if(PUR.test(w[i])){cut=i;while(cut>0&&ART.test(w[cut-1]))cut--;break}}
  if(cut<0){for(i=1;i<w.length;i++)if(/^(con|with|mit|avec|coi|col|colla)$/.test(w[i])){cut=i;break}}
  if(cut<0){var ci=w.indexOf(',');if(ci>0)cut=ci;else for(i=1;i<w.length;i++)if(/^(per|for|für|pour|para|zum|zur)$/.test(w[i])){cut=i;break}}
  if(cut>0){var nw=w.slice(cut).filter(function(x){return x!==','});while(nw.length&&ART.test(nw[0])&&!/^(con|with|mit|avec)$/.test(nw[0]))nw.shift();while(nw.length&&/^(dal|al|fino|from|to|until|du|au|del|vom|bis)$/.test(nw[nw.length-1]))nw.pop();note=nw.join(' ');w=w.slice(0,cut)}
  w=w.filter(function(x){return x!==','&&!/^[-–—\/.]+$/.test(x)});
  var FILL=/^(stata|stato|state|stati|ero|eravamo|siamo|andata|andato|andate|andati|was|were|went|war|waren|gewesen|été|ete|étais|etais|estuve|estuvimos|estaba|fui|fuimos|sarò|saro|sono|vado|andrò|andro|torno|io|i'll|i|will|i'm|im|am|be|going|go|ich|bin|werde|sein|fahre|fliege|gehe|je|serai|vais|suis|j'irai|estaré|estare|voy|estoy|iré|ire|in|a|ad|at|to|nach|e|and|poi|then|da|from|dal|dall'|dalle|al|all'|alle|il|lo|la|le|the|ok|okay|allora|so|um|ehm|tra|fra|between|per|for|ci|of|di|on|vom|von|bis|zum|zur|zu|du|au|aux|jusqu'au|jusqu'à|jusqu'a|jusque|entre|et|les|à|en|del|desde|hasta|el|y|de|fino|sino|until|till|through|thru|up|nel|nella|ne|im|am|starting|starts|da|e|sera|will|be|there|là|la|lì|li|hier|ici|aquí|aqui|qui)$/;
  var ARTC=/^(il|lo|la|le|les|el|los|las|the|l')$/;
  while(w.length&&FILL.test(w[0])&&!(ARTC.test(w[0])&&w.length>1&&!FILL.test(w[1])))w.shift();
  while(w.length&&(FILL.test(w[w.length-1])||ARTC.test(w[w.length-1])))w.pop();
  if(!w.length&&note){w=note.toLowerCase().split(/\s+/).filter(function(x){return x!==','});note='';
    while(w.length&&FILL.test(w[0])&&!(ARTC.test(w[0])&&w.length>1&&!FILL.test(w[1])))w.shift();
    while(w.length&&(FILL.test(w[w.length-1])||ARTC.test(w[w.length-1])))w.pop()}
  var c=w.join(' ');if(!c||/\d/.test(c))return null;
  if(note&&note.split(/\s+/).every(function(x){return FILL.test(x)||ART.test(x)||/^(e|and|und|et|y|poi|then|torno|back)$/.test(x)}))note='';
  if(note){var oi=raw.toLowerCase().lastIndexOf(note);if(oi>=0)note=raw.slice(oi,oi+note.length);note=note.charAt(0).toUpperCase()+note.slice(1)}
  var LOW=/^(de|di|da|del|della|delle|dei|do|dos|das|du|des|y|e|von|van|der|den|am|an|sur|sous|en|la|le|les|lès|el|al|on|upon|by)$/;
  function up(x){return x.charAt(0).toUpperCase()+x.slice(1)}
  var city=c.split(' ').map(function(x,k){
    return x.split('-').map(function(y,j){if((k>0||j>0)&&LOW.test(y))return y;var ap=y.match(/^(d|l|dell|all|sull)'(.+)$/);if(ap)return (k>0||j>0?ap[1]:up(ap[1]))+"'"+up(ap[2]);return up(y)}).join('-')}).join(' ');
  function f(x){return x.getFullYear()+'-'+('0'+(x.getMonth()+1)).slice(-2)+'-'+('0'+x.getDate()).slice(-2)}
  return {city:city,a:f(A),b:f(B),ask:ask,note:note};
}

export { sayParse };
