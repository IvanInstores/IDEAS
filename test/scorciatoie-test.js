// Scorciatoie dell'icona: niente «Da fare» (così Chrome, che ne mostra 3, arriva a «Detta»); ordine e indirizzi giusti.
const fs = require('fs');
let bad = 0;
const ok = (n, c) => { console.log((c ? 'OK  ' : 'KO  ') + n); if (!c) bad++; };
const sc = JSON.parse(fs.readFileSync(__dirname + '/../manifest.webmanifest', 'utf8')).shortcuts || [];
const nomi = sc.map(s => s.name);
ok('1 non c\'è «Da fare» tra le scorciatoie', !nomi.includes('Da fare') && !sc.some(s => /dafare/.test(s.url)));
ok('2 ordine: Nota vocale, Foto, Disegno, Detta', nomi.join('|') === 'Nota vocale|Foto|Disegno|Detta');
ok('3 «Detta» è tra le prime 4 e apre ?a=detta', sc.slice(0, 4).some(s => s.name === 'Detta' && /a=detta/.test(s.url)));
ok('4 versione cache almeno 39', +/idee-v(\d+)/.exec(fs.readFileSync(__dirname + '/../sw.js', 'utf8'))[1] >= 39);
console.log(bad ? 'SCORCIATOIE: ERRORE' : 'SCORCIATOIE: OK');
process.exit(bad ? 1 : 0);
