/* How Overlap reads bookings. Every example is invented: no real bookings in here. Run: node app/test/bookingcheck.mjs */
import { readBooking } from '../src/booking.js';
const T = '2027-01-02', H = 'Zurich';
const C = [
  ['round trip with codes', 'Your booking\n20.03.2027 - 07:40 ZRH Zurich FLR Florence 24.03.2027 - 18:45 FLR Florence ZRH Zurich', [['Florence', '2027-03-20', '2027-03-24']]],
  ['connection', 'Confirmed\nDepart 04 Nov (Thu) ZRH 10:15 05 Nov (Fri) SIN 05:50 SQ 1 05 Nov (Fri) SIN 06:45 05 Nov (Fri) DPS 09:30 15 Nov (Mon) DPS 19:55 15 Nov (Mon) SIN 22:40 16 Nov (Tue) SIN 01:30 16 Nov (Tue) ZRH 08:00', [['Bali', '2027-11-05', '2027-11-15']]],
  ['one way', 'Conferma LGW-FLR 22 marzo\nLunedì, 22 marzo 2027 LGW 10:00 FLR 13:15', [['Florence', '2027-03-22', null]]],
  ['names, paid on another day', 'easyJet booking\nPayment by Visa debit on 16/02/2027 Zurich to London Luton EZY1 Departs: Thu 18 Mar 2027 21:00 Arrives: Thu 18 Mar 2027 21:50', [['London', '2027-03-18', null]]],
  ['train', 'Il tuo biglietto\nFrecciarossa 1 del 01/04/2027 Firenze S. M. Novella (16:55) - Milano Centrale (18:50)', [['Milan', '2027-04-01', null]]],
  ['hotel in English', 'Your booking is confirmed\nYour apartment in Ponza is confirmed. Check-in Friday, 2 July 2027 (13:00) Check-out Sunday, 4 July 2027 (09:00)', [['Ponza', '2027-07-02', '2027-07-04']]],
  ['hotel in Italian', 'Prenotazione 1 | Tenuta Bella – Capoliveri\nData prenotazione: 28/01/2027 Arrivo: 26/09/2027 Partenza: 27/09/2027', [['Capoliveri', '2027-09-26', '2027-09-27']]],
  ['American dates', 'Trip confirmation\nDelta JFK to CDG Departure May 3, 2027 7:30 PM. CDG to JFK Departure May 12, 2027 10:00 AM', [['Paris', '2027-05-03', '2027-05-12']]],
  ['html', '<html><head><style>p{}</style></head><body><p>Sat, 10 Apr 27</p><td>PSA</td><td>EFL</td></body></html>', [['Kefalonia', '2027-04-10', null]]],
  ['way home', 'Booking\nFrom Florence to Zurich on 10 January 2027 10.01.2027 FLR ZRH', [['Zurich', '2027-01-10', null]]],
  ['home, then off again', 'Booking\n10.01.2027 - 18:45 FLR ZRH 22.04.2027 - 17:45 ZRH FLR', [['Florence', '2027-04-22', null]]],
  ['capitals are not airports', 'I DETTAGLI DEL SUO VIAGGIO PER TE\nSabato 20 marzo Firenze FLR 06h50 Parigi CDG 08h45', [['Paris', '2027-03-20', null]]],
  ['cancelled', 'Booking cancelled\nYour booking has been cancelled. ZRH FLR 20.03.2027', []],
  ['past trip', 'Booking\n20.03.2026 ZRH FLR 24.03.2026 FLR ZRH', []],
  ['newsletter', 'Spring sale\nFly from 29 CHF until 20 March 2027. Discover Florence, London and more', []],
  ['nothing', 'ciao', []],
];
const SHOTS = [
  ['boarding pass', 'BOARDING PASS\nZURICH FLORENCE\nZRH > FLR\nDATE 20 MAR\nGATE A32 SEAT 7C', [['Florence', '2027-03-20', null]]],
  ['gate next to the day', 'LONDON BARCELONA\nLGW ~~ BCN\nDATE GATE SEAT\n16 APR 54 7C', [['Barcelona', '2027-04-16', null]]],
  ['hotel in two columns', 'Hotel Adria\nBolzano, Italy\nCheck-in Check-out\nFri, 2 Jul Sun, 4 Jul', [['Bolzano', '2027-07-02', '2027-07-04']]],
  ['stay with a range', 'Your trip to Lisbon\n3 - 7 May 2027\n2 guests', [['Lisbon', '2027-05-03', '2027-05-07']]],
  ['range in Italian', 'Appartamento a Roma\n14–18 apr', [['Rome', '2027-04-14', '2027-04-18']]],
  ['dates only', 'Your stay\nMay 3 - 7, 2027', [['', '2027-05-03', '2027-05-07']]],
  ['street named after a city', 'Hotel Sole\nVia Roma 3, 39100 Bolzano, Italy\nCheck-in Check-out\nFri, 2 Jul Sun, 4 Jul', [['Bolzano', '2027-07-02', '2027-07-04']]],
  ['times under both airports', 'Thu 4 Nov 2027\nZRH SIN\n10:15 05:50 +1\nFri 5 Nov 2027\nSIN DPS\n06:45 09:30\nMon 15 Nov 2027\nDPS ZRH\n19:55 08:00 +1', [['Bali', '2027-11-05', '2027-11-15']]],
  ['a chat', 'ok see you tomorrow then', []],
];
let bad = 0;
for (const [n, t, want] of SHOTS) { const got = readBooking(t, T, H, true).map((x) => [x.city, x.a, x.b]); if (JSON.stringify(got) !== JSON.stringify(want)) { bad++; console.log('WRONG', n, JSON.stringify(got), 'wanted', JSON.stringify(want)); } }
for (const [n, t, want] of C) { const got = readBooking(t, T, H).map((x) => [x.city, x.a, x.b]); if (JSON.stringify(got) !== JSON.stringify(want)) { bad++; console.log('WRONG', n, JSON.stringify(got), 'wanted', JSON.stringify(want)); } }
console.log(C.length + SHOTS.length - bad + ' of ' + (C.length + SHOTS.length) + ' right'); process.exit(bad ? 1 : 0);
