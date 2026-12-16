// Collaudo della bozza sul telefono: se l'app viene chiusa con l'editor aperto, alla riapertura l'editor torna com'era.
// Telefono simulato; la chiusura è un crash della pagina, senza preavviso. Nessun accesso a Dropbox, Drive o al server.
// Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/bozza-test.js
const { chromium, devices } = require('playwright'); const BASE = 'http://localhost:8765/';
(async () => {
  const b = await chromium.launch(), r = {}, ok = (k, v) => { r[k] = v; };
  const ctx = await b.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block' });
  const errors = [], net = []; ctx.on('request', q => { if (/dropbox|www\.googleapis\.com|oauth2\.googleapis|workers\.dev/.test(q.url())) net.push(q.url()); });
  let p;
  const apri = async (q = '') => { p = await ctx.newPage(); p.on('pageerror', e => errors.push(e.message)); await p.goto(BASE + q); await p.waitForFunction(() => window.appReady); await p.waitForTimeout(900); };
  const chiudiDiColpo = async () => { const c = await ctx.newCDPSession(p); c.send('Page.crash').catch(() => {}); await new Promise(res => setTimeout(res, 400)); await p.close().catch(() => {}); };
  const inSecondoPiano = () => p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  const w = t => p.waitForTimeout(t), tap = sel => p.tap(sel, { timeout: 3000 }).then(() => true, () => false);
  const editor = () => p.evaluate(() => ({ aperto: !$('#composer').hidden, modifica: !!editingId, id: draft?.id, titolo: $('#cmpTitle').value, testo: $('#cmpText').value, stato: $('#cmpStatus').value, allegati: draft ? draft.blocks.length : -1, avviso: $('#toast').textContent }));
  const idea = id => p.evaluate(async id => { const i = (await DB.all('ideas')).find(x => x.id === id); return i && { titolo: i.title, stato: i.status, storia: i.statusHistory.length, allegati: i.blocks.length, blob: i.blocks.every(x => x.blob instanceof Blob && x.blob.size > 0) }; }, id);
  const bozza = () => p.evaluate(async () => ({ d: await DB.getMeta('draft'), b: await DB.getMeta('draftBlocks') }));
  const foto = () => p.evaluate(async () => addBlock('image', new Blob([new Uint8Array(300).fill(7)], { type: 'image/png' })));

  await apri();
  await p.evaluate(async () => {
    for (const k of await DB.all('cats')) await DB.del('cats', k.id); for (const k of await DB.all('ideas')) await DB.del('ideas', k.id);
    const t = Date.now() - 864e5, blob = new Blob([new Uint8Array(500).fill(3)], { type: 'image/png' });
    await DB.putMany('cats', [{ id: 'c1', name: 'Lavoro', color: '#4C7BD9', parentId: null, createdAt: t }]);
    await DB.put('ideas', normalizeIdea({ id: 'i1', title: 'Con allegato', text: 'Testo', catId: 'c1', createdAt: t, updatedAt: t, status: 'nuova', blocks: [{ id: 'b1', type: 'image', blob, mime: 'image/png', addedAt: t }] }));
    await DB.put('ideas', normalizeIdea({ id: 'i2', title: 'Da eliminare dopo', text: 'Testo', catId: 'c1', createdAt: t, updatedAt: t, status: 'nuova', blocks: [] }));
    localStorage.setItem('idee-seeded', '1');
  });
  await p.reload(); await p.waitForFunction(() => window.appReady && S.ideas.length === 2); await w(500);

  // 1: idea nuova con testo e foto, pausa, chiusura di colpo
  await tap('#fab'); await w(600); await p.fill('#cmpText', 'Idea non salvata'); await foto(); await w(1300); await chiudiDiColpo(); await apri();
  let e = await editor();
  ok('1 idea nuova chiusa di colpo: si riapre l\'editor con testo, foto e avviso', e.aperto && !e.modifica && e.testo === 'Idea non salvata' && e.allegati === 1 && /non avevi salvato/.test(e.avviso));
  await tap('#cmpSave'); await w(800);
  ok('2 «Salva» dalla bozza: una sola idea nuova con la foto, e la bozza sparisce', await p.evaluate(async () => (await DB.all('ideas')).filter(i => i.text === 'Idea non salvata' && i.blocks.length === 1 && i.blocks[0].blob.size === 300).length === 1) && !(await bozza()).d);

  // 3: modifica di un'idea con allegato, app in secondo piano e chiusa subito (prima della pausa)
  await tap('.idea[data-id="i1"]'); await w(500); await tap('#detEdit'); await w(500);
  await p.fill('#cmpTitle', 'Titolo cambiato'); await p.selectOption('#cmpStatus', 'corso'); await inSecondoPiano(); await w(250);
  const salvata = await bozza(); await chiudiDiColpo(); await apri();
  ok('3 allegati già nell\'idea non copiati nella bozza (solo il riferimento)', !!salvata.b && salvata.b.length === 1 && salvata.b[0].own === 1 && !salvata.b[0].blob);
  e = await editor();
  ok('4 modifica chiusa in secondo piano: si riapre con titolo e stato nuovi, sull\'idea giusta', e.aperto && e.modifica && e.id === 'i1' && e.titolo === 'Titolo cambiato' && e.stato === 'corso' && e.allegati === 1 && /modifiche/.test(e.avviso));
  await tap('#cmpSave'); await w(800);
  const i1 = await idea('i1');
  ok('5 «Salva»: idea aggiornata, cambio di stato registrato, allegato intatto, nessun doppione', !!i1 && i1.titolo === 'Titolo cambiato' && i1.stato === 'corso' && i1.storia === 2 && i1.allegati === 1 && i1.blob
    && await p.evaluate(() => S.ideas.filter(i => i.title === 'Titolo cambiato').length === 1));

  // 6: dopo «Scarta» niente bozza
  await p.evaluate(() => { closeSheet('detail'); }); await tap('#fab'); await w(600); await p.fill('#cmpText', 'Da scartare'); await w(1200);
  await tap('#cmpClose'); await w(300); await tap('#dlgOk'); await w(600); await chiudiDiColpo(); await apri();
  ok('6 dopo «Scarta» e una chiusura: nessuna bozza, home normale', !(await editor()).aperto && !(await bozza()).d);

  // 7: idea eliminata (es. da un altro telefono) mentre c'era la bozza di una sua modifica
  await tap('.idea[data-id="i2"]'); await w(500); await tap('#detEdit'); await w(500); await p.fill('#cmpText', 'Modifica di un\'idea poi eliminata'); await w(1200); await chiudiDiColpo();
  await apri(); await p.evaluate(async () => { draft = null; $('#composer').hidden = true; await DB.del('ideas', 'i2'); }); await p.close();
  await apri(); e = await editor();
  ok('7 idea eliminata nel frattempo: la bozza torna come idea nuova (id nuovo)', e.aperto && !e.modifica && e.id !== 'i2' && e.testo === 'Modifica di un\'idea poi eliminata');
  await tap('#cmpClose'); await w(300); await tap('#dlgOk'); await w(500);

  // 8: allegati della bozza incompleti → per una modifica si tengono quelli dell'idea
  await p.evaluate(async () => DB.write('meta', st => { st.put({ at: Date.now(), editingId: 'i1', blocks: 'b1,bX', idea: { ...S.ideas.find(x => x.id === 'i1'), blocks: [] }, form: { title: 'Allegati a metà', text: 'Testo', catId: 'c1', status: 'corso' } }, 'draft'); st.put([{ id: 'b1', own: 1 }], 'draftBlocks'); }));
  await p.close(); await apri(); e = await editor();
  ok('8 allegati della bozza incompleti: si tengono gli allegati dell\'idea, niente perso', e.aperto && e.modifica && e.titolo === 'Allegati a metà' && e.allegati === 1);
  await tap('#cmpClose'); await w(300); await tap('#dlgOk'); await w(500);

  // 9: scorciatoia dell'icona con una bozza in sospeso → prima la bozza
  await tap('#fab'); await w(600); await p.fill('#cmpText', 'Bozza prima della scorciatoia'); await w(1200); await chiudiDiColpo();
  await apri('?a=dafare'); e = await editor();
  ok('9 scorciatoia «Da fare» con una bozza in sospeso: si riapre la bozza', e.aperto && e.testo === 'Bozza prima della scorciatoia' && await p.evaluate(() => $('#todo').hidden));
  await tap('#cmpSave'); await w(800);

  // 10: matita e chiusura senza cambiare niente: nessuna bozza
  await p.evaluate(() => closeSheet('detail')); await tap('.idea[data-id="i1"]'); await w(500); await tap('#detEdit'); await w(1300);
  ok('10 matita aperta senza cambiare niente: nessuna bozza salvata', !(await bozza()).d);

  ok('11 nessun errore nella pagina, nessuna richiesta a cloud o server', errors.length === 0 && net.length === 0);
  console.log(JSON.stringify(r, null, 1)); if (errors.length) console.log('Errori:', errors); if (net.length) console.log('Rete:', net);
  const all = Object.values(r).every(Boolean); console.log(all ? 'BOZZA: OK' : 'BOZZA: ERRORI');
  await b.close(); process.exit(all ? 0 : 1);
})();
