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
  // a written year is part of the date, never the note
  ['Florence December 19 to 21, 2026', 'Florence', '2026-12-19', '2026-12-21', ''],
  ['Florence, December 19 to 21, 2026', 'Florence', '2026-12-19', '2026-12-21', ''],
  ['Florence December 19, 2026 to December 21, 2026', 'Florence', '2026-12-19', '2026-12-21', ''],
  ['December 19 to 21, 2026, Florence', 'Florence', '2026-12-19', '2026-12-21', ''],
  ['Florence December 19 to 21, 2027', 'Florence', '2027-12-19', '2027-12-21', ''],
  ['Florence December 19 to 21, 2026 for a wedding', 'Florence', '2026-12-19', '2026-12-21', 'Wedding'],
  ['Firenze dal 19 al 21 dicembre 2026 con Giulia', 'Firenze', '2026-12-19', '2026-12-21', 'Con Giulia'],
  ["Roma dal 3 al 5 marzo '27", 'Roma', '2027-03-03', '2027-03-05', ''],
  ['Madrid del 3 al 6 de marzo de 2028', 'Madrid', '2028-03-03', '2028-03-06', ''],
  ['Berlin vom 3. bis 6. März 2027', 'Berlin', '2027-03-03', '2027-03-06', ''],
  ['Parigi 6/1/2028 - 10/1/2028', 'Parigi', '2028-01-06', '2028-01-10', ''],
  ['Paris 06.01.27 - 10.01.27', 'Paris', '2027-01-06', '2027-01-10', ''],
  ['Paris 2027-01-06 to 2027-01-10', 'Paris', '2027-01-06', '2027-01-10', ''],
  ['Milano 20 gennaio 2028', 'Milano', '2028-01-20', '2028-01-20', ''],
  ['Madrid from January 5, 2027 for a week', 'Madrid', '2027-01-05', '2027-01-11', ''],
  ['I was in Paris from 1 to 3 March 2025', 'Paris', '2025-03-01', '2025-03-03', ''],
  ['the last weekend of April 2028 in Paris', 'Paris', '2028-04-29', '2028-04-30', ''],
  // over New Year
  ['Florence December 28 to January 3, 2027', 'Florence', '2026-12-28', '2027-01-03', ''],
  ['Florence December 28, 2026 to January 3, 2027', 'Florence', '2026-12-28', '2027-01-03', ''],
  ['Florence December 28, 2026 to January 3', 'Florence', '2026-12-28', '2027-01-03', ''],
  ['Florence December 28 to January 3, 2026', 'Florence', '2026-12-28', '2027-01-03', ''],
  ['Roma dal 30 dicembre 2027 al 2 gennaio 2028', 'Roma', '2027-12-30', '2028-01-02', ''],
  ['Roma dal 28 al 3 gennaio 2027', 'Roma', '2026-12-28', '2027-01-03', ''],
  // a whole month
  ['Bali January 2027', 'Bali', '2027-01-01', '2027-01-31', ''],
  ['Bali in January 2027', 'Bali', '2027-01-01', '2027-01-31', ''],
  ['January 2027 in Bali', 'Bali', '2027-01-01', '2027-01-31', ''],
  ['Bali, January 2027', 'Bali', '2027-01-01', '2027-01-31', ''],
  ['Bali a gennaio 2028', 'Bali', '2028-01-01', '2028-01-31', ''],
  ['Bali Jan 2027', 'Bali', '2027-01-01', '2027-01-31', ''],
  ['Bali December 2026', 'Bali', '2026-12-12', '2026-12-31', ''],
  ['Bali December 2026 to January 2027', 'Bali', '2026-12-12', '2027-01-31', ''],
  ['Bali from December to January 2027', 'Bali', '2026-12-12', '2027-01-31', ''],
  ['Bali January', 'Bali', '2027-01-01', '2027-01-31', ''],
  // a year that belongs to the reason stays there
  ['Dubai 3 to 5 March for Expo 2030', 'Dubai', '2027-03-03', '2027-03-05', 'Expo 2030'],
  // the last letter of the city is not a small word
  ['Roma febbraio 2027', 'Roma', '2027-02-01', '2027-02-28', ''],
  ['Roma febbraio', 'Roma', '2027-02-01', '2027-02-28', ''],
  // a list of days, and the American order
  ['Venezia 24, 25 e 26 dicembre', 'Venezia', '2026-12-24', '2026-12-26', ''],
  ['Venice December 24, 25 and 26, 2026', 'Venice', '2026-12-24', '2026-12-26', ''],
  ['Florence 12/19/2026 to 12/21/2026', 'Florence', '2026-12-19', '2026-12-21', ''],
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
