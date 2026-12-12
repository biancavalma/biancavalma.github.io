// Real sentences for New trip: each must come out with the right place and dates.
// Run with: node app/test/saycheck.mjs   (from the repository folder)
// Today is fixed at Saturday 12 December 2026 so the answers never change.
import { sayParse } from '../src/say.js';

const TODAY = '2026-12-12';
// [sentence, city, from, to, note (optional, '' means none)]
const CASES = [
  // Italian: dates
  ['Firenze dal 3 al 6 marzo', 'Firenze', '2027-03-03', '2027-03-06'],
  ['sarò a Firenze dal 3 al 6 marzo per un matrimonio', 'Firenze', '2027-03-03', '2027-03-06', 'Matrimonio'],
  ['Milano 20 gennaio', 'Milano', '2027-01-20', '2027-01-20'],
  ['Roma dal 28 dicembre al 2 gennaio', 'Roma', '2026-12-28', '2027-01-02'],
  ['Parigi 6/1 - 10/1', 'Parigi', '2027-01-06', '2027-01-10'],
  ['Londra dal 15 al 18', 'Londra', '2026-12-15', '2026-12-18'],
  ['Venezia il 24 e 25 dicembre', 'Venezia', '2026-12-24', '2026-12-25'],
  ['New York tutto agosto', 'New York', '2027-08-01', '2027-08-31'],
  ['Bali a febbraio', 'Bali', '2027-02-01', '2027-02-28'],
  ['Costa Rica dal 26 dicembre al 5 gennaio', 'Costa Rica', '2026-12-26', '2027-01-05'],
  ['Madrid dal 15 dicembre per 4 giorni', 'Madrid', '2026-12-15', '2026-12-18'],
  ['Lisbona dal 10 marzo per una settimana', 'Lisbona', '2027-03-10', '2027-03-16'],
  ['Berlino il 9 maggio per 3 notti', 'Berlino', '2027-05-09', '2027-05-12'],
  // Italian: relative
  ['domani a Milano', 'Milano', '2026-12-13', '2026-12-13'],
  ['oggi a Zurigo', 'Zurigo', '2026-12-12', '2026-12-12'],
  ['Firenze questo weekend', 'Firenze', '2026-12-12', '2026-12-13'],
  ['Firenze il weekend prossimo', 'Firenze', '2026-12-19', '2026-12-20'],
  ['Roma venerdì', 'Roma', '2026-12-18', '2026-12-18'],
  ['Pistoia da giovedì a domenica', 'Pistoia', '2026-12-17', '2026-12-20'],
  ['Londra la prossima settimana', 'Londra', '2026-12-14', '2026-12-20'],
  // Italian: weekend of a month
  ["L'ultimo weekend di aprile sono a Venezia", 'Venezia', '2027-04-24', '2027-04-25'],
  ["l'ultimo weekend di aprile sono a Venezia per il bachelorette di Livvy", 'Venezia', '2027-04-24', '2027-04-25', 'Bachelorette di Livvy'],
  ['il primo weekend di maggio a Roma', 'Roma', '2027-05-01', '2027-05-02'],
  ['il secondo weekend di gennaio a Cortina', 'Cortina', '2027-01-09', '2027-01-10'],
  ['il primo fine settimana di marzo a Torino', 'Torino', '2027-03-06', '2027-03-07'],
  // Italian: past
  ['sono stata a Roma dal 3 al 5 novembre', 'Roma', '2026-11-03', '2026-11-05'],
  ["sono stata a Roma l'ultimo weekend di novembre", 'Roma', '2026-11-28', '2026-11-29'],
  // Italian: reason and place
  ['Venezia dal 26 al 28 giugno per il matrimonio di Giulia', 'Venezia', '2027-06-26', '2027-06-28', 'Matrimonio di Giulia'],
  ['Zurigo dal 5 al 9 gennaio per lavoro', 'Zurigo', '2027-01-05', '2027-01-09', 'Lavoro'],
  ['San Gimignano dal 2 al 4 aprile', 'San Gimignano', '2027-04-02', '2027-04-04'],
  ['Forte dei Marmi dal 10 al 20 luglio', 'Forte dei Marmi', '2027-07-10', '2027-07-20'],
  // English
  ['New York from 7 to 15 August', 'New York', '2027-08-07', '2027-08-15'],
  ['London 3rd to 6th March for a conference', 'London', '2027-03-03', '2027-03-06', 'Conference'],
  ['Paris January 6 to 10', 'Paris', '2027-01-06', '2027-01-10'],
  ['the last weekend of April in Paris', 'Paris', '2027-04-24', '2027-04-25'],
  ['the first weekend of May in Rome', 'Rome', '2027-05-01', '2027-05-02'],
  ['Berlin this weekend', 'Berlin', '2026-12-12', '2026-12-13'],
  ['Milan next weekend', 'Milan', '2026-12-19', '2026-12-20'],
  ['Madrid tomorrow', 'Madrid', '2026-12-13', '2026-12-13'],
  ['Tokyo in October', 'Tokyo', '2027-10-01', '2027-10-31'],
  ['Barcelona from 2 May for a week', 'Barcelona', '2027-05-02', '2027-05-08'],
  ['I was in Paris from 1 to 3 December', 'Paris', '2026-12-01', '2026-12-03'],
  // German, French, Spanish
  ['Berlin vom 3. bis 6. März', 'Berlin', '2027-03-03', '2027-03-06'],
  ['am letzten Wochenende im Mai in Berlin', 'Berlin', '2027-05-29', '2027-05-30'],
  ['München dieses Wochenende', 'München', '2026-12-12', '2026-12-13'],
  ['Paris du 6 au 10 janvier', 'Paris', '2027-01-06', '2027-01-10'],
  ["le dernier week-end d'avril à Lyon", 'Lyon', '2027-04-24', '2027-04-25'],
  ['Madrid del 3 al 6 de marzo', 'Madrid', '2027-03-03', '2027-03-06'],
  ['Sevilla el último fin de semana de abril', 'Sevilla', '2027-04-24', '2027-04-25'],
  ['Valencia en julio', 'Valencia', '2027-07-01', '2027-07-31'],
];

let bad = 0;
for (const [s, city, a, b, note] of CASES) {
  const r = sayParse(s, TODAY);
  const ok = r && r.city === city && r.a === a && r.b === b && (note === undefined || (r.note || '') === note);
  if (!ok) {
    bad++;
    console.log('✗ ' + s + '\n    want ' + city + ' ' + a + ' ' + b + (note !== undefined ? ' "' + note + '"' : '') +
      '\n    got  ' + (r ? r.city + ' ' + r.a + ' ' + r.b + ' "' + (r.note || '') + '"' : 'nothing'));
  }
}
console.log((CASES.length - bad) + ' of ' + CASES.length + ' sentences right');
process.exit(bad ? 1 : 0);
