// Collaudo di «Modifica idea» dal dettaglio (matita), su telefono simulato. Nessun accesso a Dropbox, Drive o al server.
// Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/modifica-test.js
const { chromium, devices } = require('playwright'); const BASE = 'http://localhost:8765/';
(async () => {
  const b = await chromium.launch(), r = {}, ok = (k, v) => { r[k] = v; };
  const ctx = await b.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block' }), p = await ctx.newPage();
  const errors = [], net = []; p.on('pageerror', e => errors.push(e.message)); ctx.on('request', q => { if (/dropbox|www\.googleapis\.com|oauth2\.googleapis|workers\.dev/.test(q.url())) net.push(q.url()); });
  await p.goto(BASE); await p.waitForFunction(() => window.Sync && Sync.cfg);
  await p.evaluate(async () => {
    for (const k of await DB.all('cats')) await DB.del('cats', k.id); for (const k of await DB.all('ideas')) await DB.del('ideas', k.id);
    const t = Date.now() - 864e5;
    await DB.putMany('cats', [{ id: 'c1', name: 'Lavoro', color: '#4C7BD9', parentId: null, createdAt: t }, { id: 'c2', name: 'Personale', color: '#5E9A84', parentId: null, createdAt: t }]);
    await DB.put('ideas', normalizeIdea({ id: 'i1', title: 'Titolo vecchio', text: 'Testo vecchio', catId: 'c1', createdAt: t, updatedAt: t, blocks: [], status: 'nuova' }));
  });
  await p.reload(); await p.waitForFunction(() => S.ideas.length === 1);
  // sopra a tutto, nel punto toccato, c'è l'elemento atteso?
  const tap = sel => p.tap(sel, { timeout: 3000 }).then(() => true, () => false);
  const onTop = sel => p.evaluate(s => { const el = $(s), rc = el.getBoundingClientRect(); const hit = document.elementFromPoint(rc.left + rc.width / 2, rc.top + rc.height / 2); return !!hit && (hit === el || el.contains(hit)); }, sel);

  await tap('.idea[data-id="i1"]'); await p.waitForTimeout(500);
  ok('1 il dettaglio dell\'idea si apre', await p.evaluate(() => !$('#detail').hidden) && await onTop('#detEdit'));
  await tap('#detEdit'); await p.waitForTimeout(500);
  ok('2 matita: l\'editor si apre SOPRA il dettaglio (si vede e si tocca)', await p.evaluate(() => !$('#composer').hidden) && await onTop('#cmpTitle') && await onTop('#cmpSave'));
  ok('3 l\'editor contiene titolo, testo e categoria dell\'idea', await p.evaluate(() => $('#cmpTitle').value === 'Titolo vecchio' && $('#cmpText').value === 'Testo vecchio' && $('#cmpCat').value === 'c1'));

  let editOk = true;
  try {
    await p.tap('#cmpTitle', { timeout: 3000 }); await p.fill('#cmpTitle', 'Titolo nuovo');
    await p.tap('#cmpText', { timeout: 3000 }); await p.fill('#cmpText', 'Testo nuovo');
    await p.selectOption('#cmpCat', 'c2', { timeout: 3000 }); await p.selectOption('#cmpStatus', 'corso', { timeout: 3000 });
    await p.tap('#cmpSave', { timeout: 3000 }); await p.waitForTimeout(800);
  } catch (e) { editOk = false; }
  ok('4 si possono toccare e cambiare titolo, testo, categoria e stato', editOk);
  const saved = await p.evaluate(async () => { const i = (await DB.all('ideas')).find(x => x.id === 'i1'); return i && { t: i.title, x: i.text, c: i.catId, s: i.status, e: !!i.editedAt, cr: i.createdAt }; });
  ok('5 salvato: titolo, testo, categoria e stato nuovi, con «modificata»', !!saved && saved.t === 'Titolo nuovo' && saved.x === 'Testo nuovo' && saved.c === 'c2' && saved.s === 'corso' && saved.e);
  ok('6 nessuna idea doppia, data di creazione invariata', await p.evaluate(() => S.ideas.length === 1) && saved && saved.cr < Date.now() - 3600e3);
  ok('7 dopo il salvataggio si torna all\'elenco, che mostra il titolo nuovo', await p.evaluate(() => $('#composer').hidden && $('#detail').hidden && $('#list').textContent.includes('Titolo nuovo')));

  await p.evaluate(() => { closeSheet('composer'); closeSheet('detail'); });
  await tap('.idea[data-id="i1"]'); await p.waitForTimeout(500); await tap('#detEdit'); await p.waitForTimeout(500);
  const closed = await tap('#cmpClose'); await p.waitForTimeout(600);
  ok('8 «Annulla» nell\'editor riporta al dettaglio, senza cambiare niente', closed && await p.evaluate(() => $('#composer').hidden && !$('#detail').hidden) && await onTop('#detEdit')
    && await p.evaluate(async () => ((await DB.all('ideas')).find(x => x.id === 'i1')).title === 'Titolo nuovo'));

  await p.evaluate(() => { closeSheet('composer'); closeSheet('detail'); }); await p.waitForTimeout(300);
  await tap('#fab'); await p.waitForTimeout(500);
  ok('9 «Nuova idea» dalla home funziona come prima', await p.evaluate(() => !$('#composer').hidden) && await onTop('#cmpTitle'));

  ok('10 nessun errore nella pagina, nessuna richiesta a cloud o server', errors.length === 0 && net.length === 0);
  console.log(JSON.stringify(r, null, 1)); if (errors.length) console.log('Errori:', errors); if (net.length) console.log('Rete:', net);
  const all = Object.values(r).every(Boolean); console.log(all ? 'MODIFICA IDEA: OK' : 'MODIFICA IDEA: ERRORI');
  await b.close(); process.exit(all ? 0 : 1);
})();
