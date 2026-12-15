// The name guessed from the email at sign-up. Run: node app/test/namecheck.mjs
import { nameFromEmail as g } from '../src/guessname.js';
const C = { 'maria.rossi': 'Maria Rossi', 'maria.rossi94': 'Maria Rossi', 'maria_rossi': 'Maria Rossi', 'mariarossi': 'Maria Rossi', 'mariarossi.1990': 'Maria Rossi', 'rossi.giulia': 'Giulia Rossi', 'rossigiulia': 'Giulia Rossi', 'anna.maria.rossi': 'Anna Maria Rossi', 'giuliarossi+app': 'Giulia Rossi', 'francescabianchi': 'Francesca Bianchi', 'giulia': 'Giulia', 'giulia.r': 'Giulia', 'marianna': 'Marianna',
  'mrossi': '', 'm.rossi': '', 'mdellarossa': '', 'xk29': '', 'info': '', 'hello.overlap.app': '', 'ciao.giulia': '', '': '', 'jean-luc.picard': 'Jean Luc Picard' };
let bad = 0; for (const [k, v] of Object.entries(C)) { const r = g(k + '@example.com'); if (r !== v) bad++; console.log(r === v ? 'ok  ' : 'BAD ', k, '->', r || '(empty)'); }
if (g('abc.defg@privaterelay.appleid.com')) { bad++; console.log('BAD relay'); }
process.exit(bad ? 1 : 0);
