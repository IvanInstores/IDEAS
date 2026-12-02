// Collaudo di «Esporta in CSV» (nessun accesso a Dropbox o al server).
// Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/csv-test.js
const { chromium } = require('playwright'); const BASE = 'http://localhost:8765/';
function parse(t) { // lettore CSV con separatore «;» e virgolette
  const rows = []; let row = [], cell = '', q = false;
  for (let k = 0; k < t.length; k++) { const c = t[k];
    if (q) { if (c === '"') { if (t[k + 1] === '"') { cell += '"'; k++; } else q = false; } else cell += c; }
    else if (c === '"') q = true; else if (c === ';') { row.push(cell); cell = ''; }
    else if (c === '\r') { } else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; } else cell += c; }
  return rows;
}
(async () => {
  const b = await chromium.launch(), r = {}, ok = (k, v) => { r[k] = v; };
  const ctx = await b.newContext({ serviceWorkers: 'block', acceptDownloads: true }), p = await ctx.newPage();
  const errors = [], net = []; p.on('pageerror', e => errors.push(e.message)); ctx.on('request', q => { if (/dropbox|workers\.dev/.test(q.url())) net.push(q.url()); });
  await p.goto(BASE); await p.waitForFunction(() => window.Sync && Sync.cfg);
  await p.evaluate(async () => {
    for (const k of await DB.all('cats')) await DB.del('cats', k.id); for (const k of await DB.all('ideas')) await DB.del('ideas', k.id);
    const t = new Date(2026, 11, 2, 14, 5).getTime(); const cats = [{ id: 'c1', name: 'Lavoro', color: '#4C7BD9', parentId: null, createdAt: t }, { id: 'c2', name: 'Clienti', color: '#5E9A84', parentId: 'c1', createdAt: t }];
    await DB.putMany('cats', cats);
    const mk = (id, o) => normalizeIdea({ id, text: '', catId: 'c2', createdAt: t, updatedAt: t, blocks: [], status: 'valutazione', ...o });
    await DB.putMany('ideas', [
      mk('a', { title: 'Idea; con punto e virgola', text: 'Riga 1\nRiga "2" con virgolette\nÈ à ù €', createdAt: t - 1000 }),
      mk('b', { title: '=SOMMA(1;2)', text: '-5 e +3 e @x', status: 'corso', createdAt: t - 2000 }),
      mk('c', { title: '', text: 'Solo testo senza titolo', catId: null, status: 'nuova', createdAt: t - 3000, remindAt: t + 864e5, remindRepeat: 'weekly' }),
      mk('d', { title: 'Con allegati', blocks: [{ id: 'f1', type: 'image', mime: 'image/jpeg', blob: new Blob(['x']) }, { id: 'f2', type: 'image', mime: 'image/jpeg', blob: new Blob(['y']) }, { id: 'a1', type: 'audio', mime: 'audio/webm', blob: new Blob(['z']) }], createdAt: t - 4000 }),
    ]);
  });
  await p.reload(); await p.waitForFunction(() => S.ideas.length === 4);
  await p.click('#btnSettings'); await p.waitForTimeout(300);
  ok('1 il pulsante «Esporta elenco» è nelle impostazioni', await p.evaluate(() => !!$('#btnCsv') && $('#btnCsv').offsetParent !== null));
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#btnCsv')]);
  const f = require('os').tmpdir() + '/idee-csv-prova.csv'; await dl.saveAs(f);
  const raw = require('fs').readFileSync(f), txt = raw.toString('utf8');
  ok('2 nome file idee-elenco-AAAA-MM-GG.csv', /^idee-elenco-\d{4}-\d{2}-\d{2}\.csv$/.test(dl.suggestedFilename()));
  ok('3 UTF-8 con BOM (Excel legge gli accenti)', raw[0] === 0xEF && raw[1] === 0xBB && raw[2] === 0xBF);
  const rows = parse(txt.replace(/^﻿/, ''));
  ok('4 intestazione e 4 righe, 9 colonne ovunque', rows.length === 5 && rows.every(x => x.length === 9) && rows[0].join('|') === 'Creata il|Modificata il|Titolo|Testo|Categoria|Stato|Promemoria|Ripetizione|Allegati');
  const by = t => rows.find(x => x[2] === t || x[3] === t);
  ok('5 punto e virgola, virgolette, a capo e accenti restano intatti', rows[1][2] === 'Idea; con punto e virgola' && rows[1][3] === 'Riga 1\nRiga "2" con virgolette\nÈ à ù €');
  ok('6 testi che iniziano con = + - @ non diventano formule (apostrofo davanti)', rows.some(x => x[2] === "'=SOMMA(1;2)") && rows.some(x => x[3] === "'-5 e +3 e @x"));
  const c = rows.find(x => x[3] === 'Solo testo senza titolo');
  ok('7 senza titolo: prima riga del testo; senza categoria: vuoto; promemoria e ripetizione', c[2] === 'Solo testo senza titolo' && c[4] === '' && c[5] === 'Nuova' && /^03\/12\/2026 14:05$/.test(c[6]) && c[7].length > 0);
  ok('8 categoria con percorso e data nel formato GG/MM/AAAA hh:mm', rows[1][4].includes('Lavoro') && rows[1][4].includes('Clienti') && /^02\/12\/2026 14:04$/.test(rows[1][0]));
  const d = rows.find(x => x[2] === 'Con allegati'); ok('9 allegati contati per tipo', d[8] === '2 foto, 1 audio');
  ok('10 ordine dal più recente e nessun allegato incluso', rows[1][2].startsWith('Idea;') && !txt.includes('data:') && raw.length < 3000);
  ok('11 il backup non viene toccato (data ultimo backup invariata)', await p.evaluate(() => !S.backup.last));
  await p.evaluate(async () => { for (const k of await DB.all('ideas')) await DB.del('ideas', k.id); S.ideas = []; renderList(); });
  await p.evaluate(() => exportCsv()); await p.waitForTimeout(300);
  ok('12 senza idee: avviso «Nessuna idea da esportare», nessun file', await p.evaluate(() => /Nessuna idea da esportare/.test(document.body.innerText)));
  ok('13 niente verso Dropbox o server, nessun errore', net.length === 0 && errors.length === 0);
  const fail = Object.entries(r).filter(([, v]) => v !== true);
  console.log(JSON.stringify(r, null, 1)); if (errors.length) console.log(errors);
  console.log(fail.length ? 'CSV: FALLITO ' + fail.map(x => x[0]).join('; ') : 'CSV: OK'); await b.close();
})();
