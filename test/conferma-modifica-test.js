// Collaudo della conferma prima di perdere una modifica (X o gesto indietro), su telefono simulato.
// Nessun accesso a Dropbox, Drive o al server.
// Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/conferma-modifica-test.js
const { chromium, devices } = require('playwright'); const BASE = 'http://localhost:8765/';
(async () => {
  const b = await chromium.launch(), r = {}, ok = (k, v) => { r[k] = v; };
  const ctx = await b.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block' }), p = await ctx.newPage();
  const errors = [], net = []; p.on('pageerror', e => errors.push(e.message)); ctx.on('request', q => { if (/dropbox|www\.googleapis\.com|oauth2\.googleapis|workers\.dev/.test(q.url())) net.push(q.url()); });
  await p.goto(BASE); await p.waitForFunction(() => window.Sync && Sync.cfg);
  await p.evaluate(async () => {
    for (const k of await DB.all('cats')) await DB.del('cats', k.id); for (const k of await DB.all('ideas')) await DB.del('ideas', k.id);
    const t = Date.now() - 864e5, blob = new Blob([new Uint8Array(50)], { type: 'image/png' });
    await DB.putMany('cats', [{ id: 'c1', name: 'Lavoro', color: '#4C7BD9', parentId: null, createdAt: t }, { id: 'c2', name: 'Personale', color: '#5E9A84', parentId: null, createdAt: t }]);
    for (const [id, title, blocks] of [['i1', 'Titolo vecchio', []], ['i2', 'Con allegato', [{ id: 'b1', type: 'image', blob, mime: 'image/png', addedAt: t }]], ['i3', 'Da eliminare', []], ['i4', 'Da tenere', []]])
      await DB.put('ideas', normalizeIdea({ id, title, text: 'Testo vecchio', catId: 'c1', createdAt: t, updatedAt: t, blocks, status: 'nuova' }));
  });
  await p.reload(); await p.waitForFunction(() => S.ideas.length === 4);
  await p.evaluate(() => { Reminders.askPermission = async () => {}; }); // niente domanda sulle notifiche durante la prova
  const w = t => p.waitForTimeout(t), tap = sel => p.tap(sel, { timeout: 3000 }).then(() => true, () => false);
  const stato = () => p.evaluate(() => ({ editor: !$('#composer').hidden, dettaglio: !$('#detail').hidden, domanda: $('#dlg').open ? $('#dlgTitle').textContent : '', titolo: $('#cmpTitle').value }));
  const titoloSalvato = id => p.evaluate(async id => (await DB.all('ideas')).find(x => x.id === id)?.title, id);
  const home = async () => { await p.evaluate(() => { if ($('#dlg').open) $('#dlg').close('cancel'); draft = null; closeSheet('composer'); closeSheet('detail'); }); await w(400); };
  const matita = async id => { await home(); await tap(`.idea[data-id="${id}"]`); await w(500); await tap('#detEdit'); await w(500); };
  const indietro = async () => { await p.evaluate(() => history.back()); await w(600); };
  const chiede = (s, t = 'Scartare le modifiche?') => s.editor && s.domanda === t;

  await matita('i1'); await tap('#cmpClose'); await w(600); let s = await stato();
  ok('1 matita e X senza cambiare niente: si chiude subito, nessuna domanda', !s.editor && !s.domanda && s.dettaglio);

  await matita('i1'); await p.fill('#cmpTitle', 'Titolo nuovo'); await tap('#cmpClose'); await w(400); s = await stato();
  ok('2 titolo cambiato + X: chiede «Scartare le modifiche?» e l\'editor resta aperto', chiede(s));
  await tap('#dlg button[value=cancel]'); await w(400); s = await stato();
  ok('3 «Annulla»: resta nell\'editor con il titolo nuovo, niente salvato', s.editor && !s.domanda && s.titolo === 'Titolo nuovo' && await titoloSalvato('i1') === 'Titolo vecchio');
  await tap('#cmpClose'); await w(400); await tap('#dlgOk'); await w(600); s = await stato();
  ok('4 «Scarta»: l\'editor si chiude e l\'idea resta com\'era', !s.editor && !s.domanda && s.dettaglio && await titoloSalvato('i1') === 'Titolo vecchio');

  await matita('i1'); await p.fill('#cmpText', 'Testo cambiato'); await indietro(); s = await stato();
  ok('5 testo cambiato + gesto indietro: stessa domanda, editor aperto', chiede(s));
  await indietro(); s = await stato();
  ok('6 gesto indietro con la domanda aperta (dopo uno «Scarta»): vale «Annulla», la modifica resta', s.editor && !s.domanda && await p.evaluate(() => $('#cmpText').value) === 'Testo cambiato');

  const solo = async (id, cambia) => { await matita(id); await p.evaluate(cambia); await tap('#cmpClose'); await w(400); return chiede(await stato()); };
  ok('7 chiede anche per categoria, stato, promemoria e allegato tolto', await solo('i1', () => { $('#cmpCat').value = 'c2'; })
    && await solo('i1', () => { $('#cmpStatus').value = 'corso'; })
    && await solo('i1', () => { applyReminder(draft, { ts: Date.now() + 864e5, repeat: null }); renderCmpRemind(); })
    && await solo('i2', () => $('#cmpBlocks [data-rm="0"]').click()));

  await matita('i1'); await p.fill('#cmpTitle', 'Titolo salvato'); await tap('#cmpSave'); await w(800); s = await stato();
  ok('8 «Salva» dopo una modifica: nessuna domanda, idea aggiornata', !s.editor && !s.domanda && await titoloSalvato('i1') === 'Titolo salvato');

  await home(); await tap('#fab'); await w(500); await tap('#cmpClose'); await w(500); s = await stato();
  const vuota = !s.editor && !s.domanda;
  await home(); await tap('#fab'); await w(500); await p.fill('#cmpText', 'Idea nuova'); await tap('#cmpClose'); await w(400); s = await stato();
  ok('9 idea nuova come prima: vuota si chiude, con testo chiede «Scartare questa idea?»', vuota && chiede(s, 'Scartare questa idea?'));

  await home(); await tap('.idea[data-id="i3"]'); await w(500); await tap('#detDelete'); await w(300); await tap('#dlgOk'); await w(800);
  await tap('.idea[data-id="i4"]'); await w(500); await tap('#detDelete'); await w(300); await indietro();
  const ids = await p.evaluate(async () => ({ lista: S.ideas.map(i => i.id), db: (await DB.all('ideas')).map(i => i.id) })); // dalla v31 l'eliminazione diventa definitiva dopo 6 s
  ok('10 Elimina confermato, poi su un\'altra idea Elimina + gesto indietro: la seconda resta', !ids.lista.includes('i3') && ids.lista.includes('i4') && ids.db.includes('i4'));

  ok('11 nessun errore nella pagina, nessuna richiesta a cloud o server', errors.length === 0 && net.length === 0);
  console.log(JSON.stringify(r, null, 1)); if (errors.length) console.log('Errori:', errors); if (net.length) console.log('Rete:', net);
  const all = Object.values(r).every(Boolean); console.log(all ? 'CONFERMA MODIFICA: OK' : 'CONFERMA MODIFICA: ERRORI');
  await b.close(); process.exit(all ? 0 : 1);
})();
