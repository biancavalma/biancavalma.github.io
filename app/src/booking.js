/* Reads a booking email (flight, train or hotel) and says where and when: [{city,a,b}] ; b is null for a one way ticket.
   Everything happens where it runs (the phone, or Overlap's own mailbox): only the city and the days are kept. */
var CODES='London LHR LGW LTN STN LCY SEN|Zurich ZRH|Geneva GVA|Basel BSL MLH|Florence FLR|Pisa PSA|Milan MXP LIN BGY|Rome FCO CIA|Venice VCE TSF|Verona VRN|Bologna BLQ|Turin TRN|Genoa GOA|Naples NAP|Bari BRI|Brindisi BDS|Catania CTA|Palermo PMO|Trapani TPS|Olbia OLB|Cagliari CAG|Alghero AHO|Lamezia Terme SUF|Perugia PEG|Ancona AOI|Trieste TRS|Rimini RMI|Paris CDG ORY BVA|Nice NCE|Lyon LYS|Marseille MRS|Bordeaux BOD|Toulouse TLS|Nantes NTE|Strasbourg SXB|Ajaccio AJA|Figari FSC|Bastia BIA|Madrid MAD|Barcelona BCN GRO|Valencia VLC|Seville SVQ|Malaga AGP|Bilbao BIO|Ibiza IBZ|Palma de Mallorca PMI|Menorca MAH|Tenerife TFS TFN|Gran Canaria LPA|Lanzarote ACE|Fuerteventura FUE|Alicante ALC|Granada GRX|Lisbon LIS|Porto OPO|Faro FAO|Madeira FNC|Azores PDL|Berlin BER|Munich MUC|Frankfurt FRA HHN|Hamburg HAM|Dusseldorf DUS|Cologne CGN|Stuttgart STR|Vienna VIE|Salzburg SZG|Innsbruck INN|Graz GRZ|Amsterdam AMS|Rotterdam RTM|Eindhoven EIN|Brussels BRU CRL|Luxembourg LUX|Copenhagen CPH|Stockholm ARN NYO|Gothenburg GOT|Oslo OSL TRF|Bergen BGO|Tromso TOS|Helsinki HEL|Reykjavik KEF|Dublin DUB|Cork ORK|Edinburgh EDI|Glasgow GLA|Manchester MAN|Birmingham BHX|Bristol BRS|Liverpool LPL|Prague PRG|Budapest BUD|Warsaw WAW WMI|Krakow KRK|Gdansk GDN|Bucharest OTP|Sofia SOF|Belgrade BEG|Zagreb ZAG|Split SPU|Dubrovnik DBV|Zadar ZAD|Ljubljana LJU|Tirana TIA|Podgorica TGD|Tivat TIV|Sarajevo SJJ|Skopje SKP|Riga RIX|Vilnius VNO|Tallinn TLL|Athens ATH|Thessaloniki SKG|Mykonos JMK|Santorini JTR|Crete HER CHQ|Rhodes RHO|Corfu CFU|Kos KGS|Kefalonia EFL|Zakynthos ZTH|Paros PAS|Istanbul IST SAW|Antalya AYT|Bodrum BJV|Izmir ADB|Malta MLA|Cyprus LCA PFO|Tel Aviv TLV|Amman AMM|Beirut BEY|Cairo CAI|Sharm el-Sheikh SSH|Hurghada HRG|Marrakech RAK|Casablanca CMN|Fez FEZ|Agadir AGA|Tunis TUN|Dubai DXB DWC|Abu Dhabi AUH|Doha DOH|Muscat MCT|Riyadh RUH|Jeddah JED|Nairobi NBO|Zanzibar ZNZ|Cape Town CPT|Johannesburg JNB|Addis Ababa ADD|Dakar DSS|Mauritius MRU|Seychelles SEZ|Delhi DEL|Mumbai BOM|Goa GOI GOX|Bangalore BLR|Kochi COK|Colombo CMB|Maldives MLE|Kathmandu KTM|Bangkok BKK DMK|Phuket HKT|Koh Samui USM|Chiang Mai CNX|Krabi KBV|Singapore SIN|Kuala Lumpur KUL|Bali DPS|Jakarta CGK|Lombok LOP|Manila MNL|Cebu CEB|Hanoi HAN|Ho Chi Minh City SGN|Da Nang DAD|Siem Reap SAI REP|Hong Kong HKG|Shanghai PVG SHA|Beijing PEK PKX|Taipei TPE|Seoul ICN GMP|Tokyo HND NRT|Osaka KIX ITM|Sapporo CTS|Sydney SYD|Melbourne MEL|Brisbane BNE|Perth PER|Auckland AKL|New York JFK EWR LGA|Boston BOS|Washington IAD DCA|Philadelphia PHL|Miami MIA FLL|Orlando MCO|Atlanta ATL|Chicago ORD MDW|Austin AUS|Dallas DFW|Houston IAH|Denver DEN|Las Vegas LAS|Los Angeles LAX|San Diego SAN|San Francisco SFO|Seattle SEA|Portland PDX|Honolulu HNL|Toronto YYZ|Montreal YUL|Vancouver YVR|Mexico City MEX|Cancun CUN|Tulum TQO|San Jose SJO|Liberia LIR|Panama City PTY|Havana HAV|Punta Cana PUJ|Bogota BOG|Cartagena CTG|Medellin MDE|Lima LIM|Cusco CUZ|Quito UIO|Santiago SCL|Buenos Aires EZE AEP|Bariloche BRC|Montevideo MVD|Sao Paulo GRU CGH|Rio de Janeiro GIG SDU|Salvador SSA|Florianopolis FLN';
/* other ways the same place is written, and stations */
var ALIAS='Firenze Florence|Florenz Florence|Milano Milan|Mailand Milan|Roma Rome|Rom Rome|Venezia Venice|Venedig Venice|Torino Turin|Genova Genoa|Napoli Naples|Neapel Naples|Zurigo Zurich|Zürich Zurich|Ginevra Geneva|Genève Geneva|Genf Geneva|Basilea Basel|Londra London|Londres London|Parigi Paris|Nizza Nice|Lione Lyon|Marsiglia Marseille|Barcellona Barcelona|Siviglia Seville|Sevilla Seville|Lisbona Lisbon|Lisboa Lisbon|Berlino Berlin|Monaco di Baviera Munich|München Munich|Francoforte Frankfurt|Amburgo Hamburg|Vienna Vienna|Wien Vienna|Bruxelles Brussels|Copenaghen Copenhagen|Stoccolma Stockholm|Dublino Dublin|Edimburgo Edinburgh|Praga Prague|Varsavia Warsaw|Cracovia Krakow|Belgrado Belgrade|Spalato Split|Atene Athens|Salonicco Thessaloniki|Creta Crete|Rodi Rhodes|Corfù Corfu|Cefalonia Kefalonia|Lussemburgo Luxembourg|Palma Mallorca Palma de Mallorca|Palma Palma de Mallorca|Málaga Malaga|Denpasar Bali|Siracusa Syracuse|Lecce Lecce|Bolzano Bolzano|Trento Trento|Padova Padua|Salerno Salerno|Siena Siena|Lugano Lugano|Chiasso Chiasso|Bern Bern|Lucerne Lucerne|Luzern Lucerne|Lausanne Lausanne|Losanna Lausanne|Chur Chur|Lille Lille|San José San Jose|Nuova York New York';
var IATA={},NAMES={};
CODES.split('|').forEach(function(l){var w=l.split(' '),c=[];while(/^[A-Z]{3}$/.test(w[w.length-1]))c.push(w.pop());var n=w.join(' ');c.forEach(function(x){IATA[x]=n});NAMES[n]=n});
ALIAS.split('|').forEach(function(l){var vals=Object.keys(NAMES).filter(function(n){return l.slice(-n.length-1)===' '+n}).sort(function(a,b){return b.length-a.length}),v=vals[0];if(v)NAMES[l.slice(0,-v.length-1)]=v;else{var w=l.split(' ');NAMES[w[0]]=w[1]||w[0];NAMES[w[1]||w[0]]=w[1]||w[0]}});
var MON={jan:0,gen:0,ene:0,feb:1,fev:1,'fév':1,mar:2,'mär':2,mrz:2,apr:3,avr:3,abr:3,may:4,mag:4,mai:4,jun:5,giu:5,juin:5,jul:6,lug:6,juil:6,aug:7,ago:7,aou:7,'aoû':7,sep:8,set:8,oct:9,ott:9,okt:9,nov:10,dec:11,dic:11,dez:11,'déc':11};
var MRE='(jan|gen|ene|feb|fev|fév|mar|mär|mrz|apr|avr|abr|may|mag|mai|juin|jun|giu|juil|jul|lug|aug|ago|aou|aoû|sep|set|oct|ott|okt|nov|dec|dic|dez|déc)[a-zàéûè]*\\.?';
function pad(n){return ('0'+n).slice(-2)}
function isoOf(y,m,d){var x=new Date(y,m,d,12);return x.getMonth()===m&&x.getDate()===d?y+'-'+pad(m+1)+'-'+pad(d):null}
function plus(s,n){var p=s.split('-'),x=new Date(+p[0],p[1]-1,+p[2]+n,12);return x.getFullYear()+'-'+pad(x.getMonth()+1)+'-'+pad(x.getDate())}
function gap(a,b){return Math.round((Date.parse(b)-Date.parse(a))/864e5)}
function esc(s){return s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}
function clean(t){t=String(t||'').slice(0,400000);
  if(/<(html|body|table|div|td)\b/i.test(t))t=t.replace(/<(style|script|head)\b[\s\S]*?<\/\1>/gi,' ').replace(/<[^>]+>/g,' ');
  return t.replace(/&nbsp;|&#160;/g,' ').replace(/&amp;/g,'&').replace(/&gt;/g,'>').replace(/&lt;/g,'<').replace(/&#8211;|&ndash;/g,'–').replace(/https?:\/\/[^\s)>\]]+/g,' ').replace(/[|*>_\[\]\u200b-\u200f\u034f\ufeff\u00ad]/g,' ').replace(/-{4,}/g,' ').replace(/\s+/g,' ').slice(0,60000)}
/* every date in the text with its place; a date without a year is the next one from the day of the email */
function dates(t,ref){var out=[],ry=+ref.slice(0,4),add=function(i,l,y,m,d){var s;
    if(y==null){s=isoOf(ry,m,d);if(s&&gap(ref,s)<-45)s=isoOf(ry+1,m,d)}else{y=+y;if(y<100)y+=2000;s=y>=2020&&y<2100?isoOf(y,m,d):null}
    if(s&&!out.some(function(o){return i<o.e&&i+l>o.i}))out.push({i:i,e:i+l,d:s})},m,r;
  r=/\b(20\d\d)-(\d\d)-(\d\d)\b/g;while(m=r.exec(t))add(m.index,m[0].length,m[1],m[2]-1,+m[3]);
  r=/\b(\d{1,2})[./](\d{1,2})[./](20\d\d|\d\d)\b/g;while(m=r.exec(t))add(m.index,m[0].length,m[3],m[2]-1,+m[1]);
  r=new RegExp('\\b(\\d{1,2})(?:st|nd|rd|th|\\.|º|er)?[ -](?:de )?'+MRE+'(?:(?: de|,)?[ -]?(20\\d\\d|\\d\\d(?![\\d:.h])))?(?![a-z])','gi');while(m=r.exec(t))add(m.index,m[0].length,m[3]||null,MON[m[2].toLowerCase()],+m[1]);
  r=new RegExp('\\b'+MRE+' (\\d{1,2})(?:st|nd|rd|th)?(?:,? (20\\d\\d))?(?![\\d:])','gi');while(m=r.exec(t))add(m.index,m[0].length,m[3]||null,MON[m[1].toLowerCase()],+m[2]);
  /* the day it was paid or booked is not the day of the trip */
  return out.filter(function(o){return !/(payment|pagament|visa|mastercard|debit|paid|invoice|fattura|receipt|booked on|booking date|data prenotazione|issued|emess|date:|data:|sent:|inviato:)[^.\d]{0,30}$/i.test(t.slice(Math.max(0,o.i-60),o.i))}).sort(function(a,b){return a.i-b.i})}
function timeAt(t,i){var m=/^.{0,24}?\b([01]?\d|2[0-3])[:h.]([0-5]\d)\b/.exec(t.slice(i,i+34));return m?+m[1]+m[2]/60:null}
function near(D,i,max){var b=null;D.forEach(function(x){if(x.e<=i&&i-x.e<=max)b=x});if(b)return {d:b.d,far:i-b.e};
  for(var k=0;k<D.length;k++)if(D[k].i>=i&&D[k].i-i<=max)return {d:D[k].d,far:D[k].i-i};return null}
/* DEL, PER, SAN... inside a title in capitals are words, not airports */
function shout(t,i,c){var w=function(x){return x&&/^[A-ZÀ-Ý]{2,}$/.test(x[1])&&!IATA[x[1]]},a=w(/([A-Za-zÀ-ÿ]+)\s$/.exec(t.slice(Math.max(0,i-24),i))),b=w(/^\s([A-Za-zÀ-ÿ]+)/.exec(t.slice(i+3,i+27)));
  return /^(DEL|PER|SAN|LAS|MAN|CIA|AUS|BOG|LIM|SAI|GOT|HAM|BUD|SEA|DEN|VIE|BER|LIS|PAS|COR|SIN)$/.test(c)?a||b:a&&b}
/* "ZRH to FLR, departs 3 May": the day written after the route wins */
function after(t,D,e){var x=D.filter(function(q){return q.i>=e&&q.i-e<=90})[0];return x&&/(depart|parten|abflug|abfahrt|départ|salida)\w*\W{0,12}(?:[a-zà-ÿ]{2,10}\W{1,3})?$/i.test(t.slice(e,x.i))?{d:x.d,far:x.i-e}:null}
function legs(t,D){var P=[],L=[],m,r=/\b[A-Z]{3}\b/g;while(m=r.exec(t))if(IATA[m[0]]&&!shout(t,m.index,m[0]))P.push({i:m.index,e:m.index+3,c:IATA[m[0]]});
  for(var k=1;k<P.length;k++){var a=P[k-1],b=P[k];if(a.c===b.c||b.i-a.e>90)continue;
    var q=after(t,D,b.e)||near(D,a.i,260);if(!q){continue}var mid=D.filter(function(x){return x.i>=a.e&&x.e<=b.i})[0],arr=mid?mid.d:q.d;
    if(/^.{0,30}\((?:G|J|D)?\s?\+\s?1\)/.test(t.slice(b.e)))arr=plus(q.d,1);
    L.push({f:a.c,t:b.c,d:q.d,ar:arr>=q.d?arr:q.d,far:q.far,i:a.i,dt:timeAt(t,a.e),at:timeAt(t,b.e)})}
  if(!L.length){var ns=Object.keys(NAMES).sort(function(x,y){return y.length-x.length}).map(esc).join('|');P=[];r=new RegExp('(?:^|[^\\wÀ-ÿ])('+ns+')(?![\\wÀ-ÿ])','g');while(m=r.exec(t)){var s=m.index+m[0].length-m[1].length;P.push({i:s,e:s+m[1].length,c:NAMES[m[1]]});r.lastIndex=s+m[1].length}
    for(k=1;k<P.length;k++){a=P[k-1];b=P[k];var g=t.slice(a.e,b.i);if(a.c===b.c||g.length>48||!/^[^\d]{0,26}(?:\(?\d\d[:.h]\d\d\)?)?\s*(?:-|–|—|→|<\s?-?\s?>?|to|a|nach|à|vers|hasta)\s*$/.test(g))continue;
      q=after(t,D,b.e)||near(D,a.i,200);if(q)L.push({f:a.c,t:b.c,d:q.d,ar:q.d,far:q.far,i:a.i,dt:timeAt(t,a.e),at:timeAt(t,b.e)})}}
  /* the same leg is often written again further down (seats, receipts) next to an unrelated date: keep the one closest to its date */
  var best={};L.forEach(function(l){var k=l.f+l.t;if(best[k]==null||l.far<best[k])best[k]=l.far});
  /* a route written in the subject and again below is not a flight back on the same day */
  var cnt={};L.forEach(function(l){var k=l.f+l.t+l.d;cnt[k]=(cnt[k]||0)+1});L=L.filter(function(l){return !(cnt[l.t+l.f+l.d]>cnt[l.f+l.t+l.d])});
  var seen={};return L.filter(function(l){var k=l.f+l.t;if(l.far>Math.max(60,best[k]*3))return false;k+=l.d;if(seen[k])return false;seen[k]=1;return true}).sort(function(x,y){return x.d<y.d?-1:x.d>y.d?1:x.i-y.i})}
function stays(L,home){var out=[],H=String(home||'').trim().toLowerCase(),start=L[0].f,washome=false;H=(NAMES[String(home||'').trim()]||H).toLowerCase();
  for(var k=0;k<L.length;k++){var l=L[k],n=L[k+1];
    if(n&&n.f===l.t){var g=gap(l.ar,n.d),hrs=l.at!=null&&n.dt!=null?g*24+n.dt-l.at:null;
      if(g<=0||g===1&&hrs!=null&&hrs<14)continue;if(l.t.toLowerCase()===H){washome=true;continue}out.push({city:l.t,a:l.ar,b:n.d});continue}
    /* back where it started: the trip is over, unless home was in between (home on the 10th, off again in April) */
    if(l.t===start&&k>0&&!washome)continue;
    if(l.t.toLowerCase()===H){out.push({back:true,city:l.t,from:l.f,a:l.ar,b:null});continue}
    out.push({city:l.t,a:l.ar,b:null})}
  return out}
function hotel(t,D,subj){var at=function(re){var r=new RegExp(re,'gi'),m;while(m=r.exec(t)){var e=m.index+m[0].length,x=D.filter(function(q){return q.i>=e&&q.i-e<=30})[0];if(x)return x.d}return null};
  var a=at('check[ -]?in|arrivo|arrival|arrive|anreise|arrivée|entrada|llegada'),b=at('check[ -]?out|partenza|departure|abreise|départ|salida');
  if(!a||!b||b<=a||gap(a,b)>120)return [];
  var W="([A-ZÀ-Ý][\\wÀ-ÿ'’.-]+(?: (?:d[eio]|del|della|la|le|sur|am|[A-ZÀ-Ý][\\wÀ-ÿ'’-]+)){0,3})",m=new RegExp('\\b(?:in|a|à|en) '+W+' (?:is|has been|è|est|ist|está) (?:now )?(?:confirmed|confermat|confirmé|bestätigt|confirmad)').exec(t),c=m&&m[1];
  if(!c){m=new RegExp('[–|:-] '+W+'\\s*$').exec(String(subj||'').trim());c=m&&!/^(Conferm|Confirm|Booking|Hotel|Prenota)/.test(m[1])?m[1]:null}
  if(!c){var best=null,bn=0;Object.keys(NAMES).forEach(function(n){var k=(t.match(new RegExp('(?:^|[^\\wÀ-ÿ])'+esc(n)+'(?![\\wÀ-ÿ])','g'))||[]).length;if(k>bn){bn=k;best=NAMES[n]}});c=best}
  return c?[{city:NAMES[c]||c,a:a,b:b}]:[]}
function readBooking(text,today,home){
  var raw=String(text||''),subj=raw.split('\n')[0],t=clean(raw);if(t.length<12)return [];
  if(/\b(cancell?ed|cancellat|annullat|rimborso|refund|storniert|annulé)/i.test(t.slice(0,420)))return [];
  var D=dates(t,today);if(!D.length)return [];
  var L=legs(t,D),r=L.length?stays(L,home):hotel(t,D,subj);if(!r.length&&!L.length)r=[];
  return r.filter(function(x){return (x.b||x.a)>=today&&x.a<=plus(today,720)}).slice(0,6)}
export { readBooking };
