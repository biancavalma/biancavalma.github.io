// Overlap picks a picture for each place itself: a big list of cities, regions and countries, then a few word clues, then a pin.
var EMO={
  venice:'🛶',venezia:'🛶',florence:'🌻',firenze:'🌻',rome:'🏛️',roma:'🏛️',milan:'🛍️',milano:'🛍️',naples:'🍕',napoli:'🍕',turin:'🍫',torino:'🍫',
  bologna:'🍝',genoa:'⚓',genova:'⚓',verona:'💌',siena:'🐎',pisa:'🗼',lucca:'🚲',como:'⛵','lake como':'⛵','lago di como':'⛵',garda:'⛵',
  portofino:'⛵','cinque terre':'🌈',amalfi:'🍋',positano:'🍋',capri:'🍋',sorrento:'🍋',puglia:'🫒',bari:'🫒',lecce:'🫒',
  sicily:'🍋',sicilia:'🍋',palermo:'🍋',catania:'🌋',taormina:'🌋',sardinia:'🏝️',sardegna:'🏝️',cagliari:'🏝️',tuscany:'🍷',toscana:'🍷',
  chianti:'🍷',montalcino:'🍷',montepulciano:'🍷',maremma:'🍷',forte:'🏖️','forte dei marmi':'🏖️',viareggio:'🏖️',elba:'🏝️',
  trento:'🏔️',bolzano:'🏔️',dolomites:'🏔️',dolomiti:'🏔️',cortina:'⛷️','cortina d ampezzo':'⛷️',courmayeur:'⛷️',cervinia:'⛷️',
  zurich:'🏔️',zurigo:'🏔️',geneva:'⛲',ginevra:'⛲',bern:'🐻',basel:'🎨',lucerne:'🏔️',luzern:'🏔️',lugano:'⛵',locarno:'⛵',
  zermatt:'🏔️','st moritz':'⛷️','sankt moritz':'⛷️',verbier:'⛷️',davos:'⛷️',gstaad:'⛷️',lausanne:'⛵',interlaken:'🏔️',engadin:'⛷️',
  switzerland:'🏔️',svizzera:'🏔️',italy:'🍝',italia:'🍝',
  paris:'🥐',parigi:'🥐',nice:'🌊',nizza:'🌊',cannes:'🎬',marseille:'⚓',lyon:'🍷',bordeaux:'🍷',provence:'💜',chamonix:'⛷️',corsica:'🏝️',
  'saint tropez':'⛵','st tropez':'⛵',monaco:'🏎️',france:'🥐',francia:'🥐',
  london:'💂',londra:'💂',edinburgh:'🏰',dublin:'🍀',manchester:'⚽',uk:'💂',england:'💂',scotland:'🏰',ireland:'🍀',
  barcelona:'🌞',madrid:'🐂',seville:'💃',sevilla:'💃',valencia:'🥘',malaga:'☀️',ibiza:'🎶',mallorca:'☀️',majorca:'☀️',palma:'☀️',
  menorca:'🏖️',minorca:'🏖️',formentera:'🏖️','san sebastian':'🍤',bilbao:'🎨',canaries:'🌋',tenerife:'🌋','gran canaria':'🌋',spain:'🌞',spagna:'🌞',
  lisbon:'🚋',lisbona:'🚋',porto:'🍷',algarve:'🏖️',madeira:'🌺',azores:'🐋',portugal:'🚋',portogallo:'🚋',comporta:'🏖️',
  munich:'🥨',monaco_di_baviera:'🥨',berlin:'🐻',berlino:'🐻',hamburg:'⚓',frankfurt:'🏦',cologne:'⛪',vienna:'🎻',wien:'🎻',salzburg:'🎶',
  innsbruck:'⛷️',prague:'🏰',praga:'🏰',budapest:'♨️',krakow:'🏰',warsaw:'🏙️',amsterdam:'🚲',rotterdam:'⚓',brussels:'🧇',bruxelles:'🧇',
  copenhagen:'🧜',stockholm:'🛶',oslo:'🛶',helsinki:'🛶',reykjavik:'🌋',iceland:'🌋',athens:'🏛️',atene:'🏛️',santorini:'🌅',mykonos:'🏖️',
  crete:'🏝️',greece:'🏛️',grecia:'🏛️',istanbul:'🕌',croatia:'⛵',split:'⛵',dubrovnik:'🏰',hvar:'⛵',malta:'⛵',cyprus:'🏖️',
  'new york':'🗽',nyc:'🗽','los angeles':'🌴',la:'🌴','san francisco':'🌉',miami:'🌴',chicago:'🏙️',boston:'🦞','las vegas':'🎰',
  hawaii:'🌺',mexico:'🌮','mexico city':'🌮',tulum:'🌴',cancun:'🏖️','costa rica':'🦥',cuba:'🚗',havana:'🚗','buenos aires':'💃',
  'rio de janeiro':'🏖️','sao paulo':'🏙️',brazil:'🏖️',brasile:'🏖️',rio:'🏖️',peru:'🦙',lima:'🦙',cusco:'🦙',chile:'🏔️',patagonia:'🏔️',colombia:'☕',cartagena:'🌴',toronto:'🍁',
  montreal:'🍁',vancouver:'🍁',canada:'🍁',usa:'🗽',
  tokyo:'🍣',kyoto:'⛩️',osaka:'🍜',japan:'🗾',giappone:'🗾',seoul:'🏙️',beijing:'🏯',shanghai:'🏙️','hong kong':'🌃',singapore:'🦁',
  bangkok:'🛺',phuket:'🏝️','koh samui':'🏝️',thailand:'🛺',bali:'🌴',ubud:'🌴',canggu:'🏄',uluwatu:'🏄',lombok:'🏝️',indonesia:'🌴',
  vietnam:'🍜',hanoi:'🍜','ho chi minh':'🍜',sri:'🐘','sri lanka':'🐘',india:'🕌',goa:'🏖️',delhi:'🕌',mumbai:'🌆',nepal:'🏔️',kathmandu:'🏔️',
  maldives:'🐠',maldive:'🐠',mauritius:'🐠',seychelles:'🐠',zanzibar:'🏝️',dubai:'🌆','abu dhabi':'🕌',doha:'🌆',oman:'🏜️',
  marrakech:'🐪',marrakesh:'🐪',morocco:'🐪',cairo:'🐪',egypt:'🐪','cape town':'🏔️',kenya:'🦒',tanzania:'🦒',safari:'🦒',
  sydney:'🦘',melbourne:'☕',australia:'🦘','new zealand':'🥝',auckland:'🥝',tel:'🌊','tel aviv':'🌊',jerusalem:'🕍'};
var CLUE=[[/\b(ski|skiing|chalet|neve|snow)\b/,'⛷️'],[/\b(beach|spiaggia|mare|sea|coast|costa|playa|plage|bay)\b/,'🏖️'],
  [/\b(island|isola|isla|ile|koh|ko|nusa|islands|isole)\b/,'🏝️'],[/\b(lake|lago|lac|see)\b/,'⛵'],[/\b(mount|monte|mont|berg|alp|alps|valley|val)\b/,'🏔️'],
  [/\b(san|santa|saint|st)\b/,'⛪'],[/\b(wedding|matrimonio)\b/,'💍'],[/\b(festival|concert)\b/,'🎶'],[/\b(work|office|conference)\b/,'💼']];
function norm(c){return String(c||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z ]+/g,' ').replace(/\s+/g,' ').trim()}
function guess(city){
  var k=norm(city);if(!k)return '📍';
  if(EMO[k])return EMO[k];
  var w=k.split(' '),i,j;
  for(i=w.length;i>0;i--)for(j=0;j+i<=w.length;j++){var sub=w.slice(j,j+i).join(' ');if(sub.length>2&&EMO[sub])return EMO[sub]}
  for(i=0;i<CLUE.length;i++)if(CLUE[i][0].test(k))return CLUE[i][1];
  return '📍';
}

export { norm, guess };
