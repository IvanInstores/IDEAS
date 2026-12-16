// Collaudo di «Annulla» dopo Elimina: l'idea si cancella davvero dopo 6 secondi (o uscendo dall'app), fino ad allora torna com'era.
// Telefono simulato. Nessun accesso a Dropbox, Drive o al server (la sincronizzazione è osservata, non collegata).
// Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/annulla-elimina-test.js
const { chromium, devices } = require('playwright'); const BASE = 'http://localhost:8765/';
(async () => {
  const b = await chromium.launch(), r = {}, ok = (k, v) => { r[k] = v; };
  const ctx = await b.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block' }), p = await ctx.newPage();
  const errors = [], net = []; p.on('pageerror', e => errors.push(e.message)); ctx.on('request', q => { if (/dropbox|www\.googleapis\.com|oauth2\.googleapis|workers\.dev/.test(q.url())) net.push(q.url()); });
  await p.goto(BASE); await p.waitForFunction(() => window.appReady);
  await p.evaluate(async () => {
    for (const k of await DB.all('cats')) await DB.del('cats', k.id); for (const k of await DB.all('ideas')) await DB.del('ideas', k.id);
    const t = Date.now() - 864e5, blob = new Blob([new Uint8Array(200).fill(5)], { type: 'image/png' });
    for (const [id, title] of [['i1', 'Con foto e promemoria'], ['i2', 'Seconda'], ['i3', 'Terza'], ['i4', 'Quarta']])
      await DB.put('ideas', normalizeIdea({ id, title, text: 'Testo', createdAt: t, updatedAt: t, status: 'nuova', remindAt: id === 'i1' ? Date.now() + 864e5 : null,
        blocks: id === 'i1' ? [{ id: 'b1', type: 'image', blob, mime: 'image/png', addedAt: t, remotePath: '/09 - IDEE/Allegati/foto.png' }] : [] }));
    localStorage.setItem('idee-seeded', '1');
  });
  await p.reload(); await p.waitForFunction(() => window.appReady && window.Sync?.tomb && S.ideas.length === 4); await p.waitForTimeout(400);
  // la sincronizzazione non è collegata: si registra solo che cosa le viene chiesto
  await p.evaluate(() => { window.__log = []; const s = Sync.schedule.bind(Sync), t = Sync.tombstone.bind(Sync); Sync.schedule = ms => { __log.push('rimanda:' + ms); s(ms); }; Sync.tombstone = (id, f) => { __log.push('cancella:' + id + ':' + f.length); t(id, f); }; });
  const w = t => p.waitForTimeout(t), tap = sel => p.tap(sel, { timeout: 3000 }).then(() => true, () => false);
  const elimina = async id => { await tap(`.idea[data-id="${id}"]`); await w(500); await tap('#detDelete'); await w(300); await tap('#dlgOk'); await w(500); };
  const st = () => p.evaluate(async () => ({ lista: S.ideas.map(i => i.id), db: (await DB.all('ideas')).map(i => i.id), avviso: $('#toast').classList.contains('show') ? $('#toast').textContent : '', tasto: !!$('#toast .toast-act'), log: __log.slice() }));

  await tap('.idea[data-id="i2"]'); await w(500); await tap('#detDelete'); await w(300); await tap('#dlg button[value=cancel]'); await w(400);
  let s = await st();
  ok('1 domanda «Eliminare questa idea?» + «Annulla»: niente cambia, come prima', s.lista.length === 4 && s.db.length === 4);
  await p.evaluate(() => closeSheet('detail')); await w(300);

  await elimina('i1'); s = await st();
  ok('2 Elimina: l\'idea sparisce dalla lista, l\'avviso ha il tasto «Annulla»', !s.lista.includes('i1') && /Idea eliminata/.test(s.avviso) && s.tasto);
  ok('3 nei 6 secondi niente è cancellato davvero e la sincronizzazione in programma è rimandata', s.db.includes('i1') && !s.log.some(x => x.startsWith('cancella:')) && s.log.includes('rimanda:7000'));
  await tap('.toast-act'); await w(500); s = await st();
  const torna = await p.evaluate(async () => { const i = (await DB.all('ideas')).find(x => x.id === 'i1'); const l = S.ideas.find(x => x.id === 'i1'); return !!i && !!l && l.blocks.length === 1 && l.blocks[0].blob.size === 200 && !!l.remindAt && !Sync.tomb.ideas.i1; });
  ok('4 «Annulla»: l\'idea torna nella lista con foto e promemoria, nessuna cancellazione registrata', s.lista.includes('i1') && torna && /ripristinata/.test(s.avviso) && !s.tasto);
  await w(6500); s = await st();
  ok('5 dopo «Annulla» l\'idea resta anche passati i 6 secondi', s.lista.includes('i1') && s.db.includes('i1') && !s.log.some(x => x.startsWith('cancella:')));

  await elimina('i1'); await w(6500); s = await st();
  ok('6 senza «Annulla», dopo 6 secondi: cancellata davvero, con i suoi allegati (cestino del cloud)', !s.lista.includes('i1') && !s.db.includes('i1') && s.log.includes('cancella:i1:1') && await p.evaluate(() => !!Sync.tomb.ideas.i1));

  await elimina('i2'); await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await w(400); s = await st();
  ok('7 uscendo dall\'app subito dopo Elimina: la cancellazione diventa definitiva', !s.db.includes('i2') && s.log.includes('cancella:i2:0'));
  await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true }); });

  await elimina('i3'); await elimina('i4'); s = await st(); const primaFatta = !s.db.includes('i3') && s.db.includes('i4');
  await tap('.toast-act'); await w(500); s = await st();
  ok('8 due eliminazioni di fila: la prima diventa definitiva, «Annulla» rimette solo la seconda', primaFatta && !s.lista.includes('i3') && s.lista.includes('i4') && s.db.includes('i4'));

  ok('9 nessun errore nella pagina, nessuna richiesta a cloud o server', errors.length === 0 && net.length === 0);
  console.log(JSON.stringify(r, null, 1)); if (errors.length) console.log('Errori:', errors); if (net.length) console.log('Rete:', net);
  const all = Object.values(r).every(Boolean); console.log(all ? 'ANNULLA ELIMINA: OK' : 'ANNULLA ELIMINA: ERRORI');
  await b.close(); process.exit(all ? 0 : 1);
})();
