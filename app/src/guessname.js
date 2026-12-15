/* First guess of a new person's name from their email, only to save typing: they see it and can change it.
   "maria.rossi94@..." is Maria Rossi, "mariarossi@..." too. When it is not clear ("mrossi@...") the box stays empty,
   because a wrong name is worse than none: friends recognise people by it. Runs on the phone, nothing is looked up. */
const NAMES = ('ada adele adriana adriano agata agnese agostino aldo alberta alberto alessandra alessandro alessia alessio alex alexander alexandra alfredo alice alicia allegra amalia ambra amelia amelie ana andrea andreas andrew angela angelica angelo anita anja anna annalisa anne anouk antoine antonella antonia antonio arianna arthur asia aurora barbara bart beatrice beatriz ben benedetta benedetto benjamin bernardo bettina bianca brigitte bruno camilla camille carla carlo carlos carlotta carmen carol carolina caroline caterina catherine cecilia celine cesare charles charlotte chiara chloe christian christina christoph christopher claire clara claudia claudio clemens clotilde cosimo costanza cristian cristiana cristina dalila damiano daniel daniela daniele danilo dario david davide debora denise diana diego dominik domenico dora edoardo elena eleonora elia elias elisa elisabetta elizabeth ella eloisa ema emanuela emanuele emilia emilio emily emma enrica enrico erica erik ernesto ester eugenia eugenio eva fabian fabiana fabio fabrizio federica federico felix ferdinando fernanda fiamma filippa filippo fiona flaminia flavia flavio flora florian franca francesca francesco franco franz frederic gabriel gabriele gabriella gaia george gherardo giacomo giada gianluca gianmarco gianni gilda gina ginevra gioia giorgia giorgio giovanna giovanni giulia giuliana giuliano giulio giuseppe giuseppina gloria greta guglielmo guido hannah hans helena henry ida ilaria ines ingrid irene iris isabel isabella isabelle ivan jack jacopo jakob james jan jana jane jasmin jennifer jessica joan johanna john jonas jose joseph julia julian julie karin katharina katia kevin kim klaus lapo lara laura lavinia lea leila lena leo leonardo leonie letizia lia lidia lina linda lisa livia lorena lorenza lorenzo louis louise luca lucas lucia luciana luciano lucrezia ludovica ludovico luigi luis luisa lukas maddalena manuel manuela marc marcello marco margherita maria mariana marianna mariachiara marie mariechen marina mario marisa marta martha martin martina masha massimiliano massimo matilda matilde matteo matthias mattia maurizio mauro max melissa mia michael michela michele michelle miriam moritz nadia natalia natalie neri niccolo nicholas nick nicola nicolas nicole nicoletta nina noemi nora olga olivia oscar ottavia paola paolo pascal patricia patrick paul paula pauline pedro peter philipp pia piero pietro raffaella raffaele rebecca renata renato riccardo rita robert roberta roberto rocco rosa rossella ruben sabina sabrina samuel samuele sandra sara sarah sebastian sebastiano serena sergio silvia simon simona simone sofia sonia sophie stefan stefania stefano stella susanna sveva tamara tania tatiana teresa thea thomas tim tobias tommaso umberto ursula valentina valentino valeria valerio vanessa vera veronica victoria viola virginia vincenzo vittoria vittorio walter yasmin yvonne zoe').split(' ');
const KNOWN = new Set(NAMES), BYLEN = NAMES.filter((n) => n.length >= 4).sort((a, b) => b.length - a.length);
const NOT = new Set('info hello hi ciao mail email contact contatti office ufficio admin me my the work team support studio shop overlap apple icloud test user private privaterelay noreply reply'.split(' '));
const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1);

export function nameFromEmail(email) {
  const at = String(email || '').toLowerCase().split('@');
  if (at.length !== 2 || /privaterelay/.test(at[1])) return '';
  const w = at[0].split('+')[0].split(/[^a-zà-ɏ]+/).filter(Boolean);
  if (!w.length || w.some((x) => NOT.has(x))) return '';
  if (w.length > 1) {
    const full = w.filter((x) => x.length > 1);
    /* "m.rossi": the first name is not there; "giulia.r": only the first name is */
    if (full.length < 2) return KNOWN.has(full[0]) ? cap(full[0]) : '';
    if (full.length > 3 || w[0].length < 2) return '';
    /* "rossi.giulia": the first name goes first */
    if (full.length === 2 && !KNOWN.has(full[0]) && KNOWN.has(full[1])) full.reverse();
    return full.map(cap).join(' ');
  }
  const x = w[0];
  if (KNOWN.has(x)) return cap(x);
  const a = BYLEN.find((n) => x.startsWith(n) && x.length - n.length >= 4);
  if (a) return cap(a) + ' ' + cap(x.slice(a.length));
  const z = BYLEN.find((n) => n.length >= 5 && x.endsWith(n) && x.length - n.length >= 4);
  if (z) return cap(z) + ' ' + cap(x.slice(0, -z.length));
  return '';
}
