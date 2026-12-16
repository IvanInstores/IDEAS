// Collaudo: disegno e registrazione non si perdono per sbaglio (X, «Annulla», gesto indietro). Telefono simulato, microfono finto.
// Nessun accesso a Dropbox, Drive o al server.
// Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/disegno-registrazione-test.js
const { chromium, devices } = require('playwright'); const BASE = 'http://localhost:8765/';
(async () => {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] }), r = {}, ok = (k, v) => { r[k] = v; };
  const ctx = await b.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block' }); await ctx.grantPermissions(['microphone'], { origin: BASE.replace(/\/$/, '') });
  const p = await ctx.newPage();
  const errors = [], net = []; p.on('pageerror', e => errors.push(e.message)); ctx.on('request', q => { if (/dropbox|www\.googleapis\.com|oauth2\.googleapis|workers\.dev/.test(q.url())) net.push(q.url()); });
  await p.goto(BASE); await p.waitForFunction(() => window.appReady);
  await p.evaluate(async () => {
    for (const k of await DB.all('cats')) await DB.del('cats', k.id); for (const k of await DB.all('ideas')) await DB.del('ideas', k.id);
    const t = Date.now() - 864e5; await DB.put('ideas', normalizeIdea({ id: 'i1', title: 'Idea', text: 'Testo', createdAt: t, updatedAt: t, status: 'nuova', blocks: [] }));
    localStorage.setItem('idee-seeded', '1');
  });
  await p.reload(); await p.waitForFunction(() => window.appReady && S.ideas.length === 1); await p.waitForTimeout(400);
  const w = t => p.waitForTimeout(t), tap = sel => p.tap(sel, { timeout: 3000 }).then(() => true, () => false);
  const indietro = async () => { await p.evaluate(() => history.back()); await w(500); };
  const st = () => p.evaluate(() => ({ disegno: !$('#draw').hidden, reg: !$('#recorder').hidden, regAttiva: mr?.state === 'recording', tratti: D.undo.length,
    domanda: $('#dlg').open ? $('#dlgTitle').textContent : '', msg: $('#dlgMsg').textContent, torna: $('#dlg button[value=cancel]').textContent, allegati: draft ? draft.blocks.map(x => x.type).join() : '-' }));
  const disegna = async () => { const m = p.mouse; await m.move(80, 300); await m.down(); for (let k = 1; k <= 10; k++) await m.move(80 + 20 * k, 300 + 10 * Math.sin(k)); await m.up(); await w(100); };
  await tap('#fab'); await w(600); await p.fill('#cmpText', 'Idea con disegno e audio');

  await tap('#tDraw'); await w(400); await tap('#drwCancel'); await w(400); let s = await st();
  ok('1 disegno vuoto + X: si chiude senza domanda', !s.disegno && !s.domanda);
  await tap('#tDraw'); await w(400); await disegna(); await tap('#drwCancel'); await w(400); s = await st();
  ok('2 disegno con tratti + X: chiede «Scartare il disegno?» con «Continua a disegnare»', s.disegno && s.domanda === 'Scartare il disegno?' && s.torna === 'Continua a disegnare');
  await tap('#dlg button[value=cancel]'); await w(400); s = await st();
  ok('3 «Continua a disegnare»: il disegno resta aperto con i tratti', s.disegno && !s.domanda && s.tratti > 0);
  await indietro(); s = await st(); const chiede = s.disegno && s.domanda === 'Scartare il disegno?';
  await indietro(); s = await st();
  ok('4 gesto indietro: stessa domanda; un secondo gesto indietro la chiude e il disegno resta', chiede && s.disegno && !s.domanda && s.tratti > 0);
  await tap('#drwCancel'); await w(400); await tap('#dlgOk'); await w(400); s = await st();
  ok('5 «Scarta»: il disegno si chiude e non viene aggiunto niente', !s.disegno && !s.domanda && s.allegati === '');
  await tap('#tDraw'); await w(400); await disegna(); await tap('#drwDone'); await w(700); s = await st();
  ok('6 «Usa» funziona come prima: disegno aggiunto all\'idea', !s.disegno && s.allegati === 'drawing');

  await tap('#tAudio'); await w(1000); await tap('#recCancel'); await w(700); s = await st();
  ok('7 registrazione sotto i 3 secondi + «Annulla»: si chiude senza domanda, niente audio', !s.reg && !s.domanda && s.allegati === 'drawing');
  await tap('#tAudio'); await w(3400); await indietro(); s = await st();
  ok('8 registrazione oltre i 3 secondi + gesto indietro: chiede «Scartare la registrazione?» con la durata, e intanto registra', s.reg && s.regAttiva && s.domanda === 'Scartare la registrazione?' && /Hai registrato 0:0[3-9]/.test(s.msg) && s.torna === 'Continua a registrare');
  await tap('#dlg button[value=cancel]'); await w(400); s = await st(); const continua = s.reg && s.regAttiva && !s.domanda;
  await tap('#recStop'); await w(900); s = await st();
  ok('9 «Continua a registrare» poi «Fine»: la nota vocale viene aggiunta', continua && !s.reg && s.allegati === 'drawing,audio');
  await tap('#tAudio'); await w(3400); await tap('#recCancel'); await w(400); s = await st(); const chiede2 = s.domanda === 'Scartare la registrazione?';
  await tap('#dlgOk'); await w(900); s = await st();
  ok('10 «Annulla» della registrazione oltre i 3 secondi: chiede; «Scarta» la butta', chiede2 && !s.reg && !s.domanda && s.allegati === 'drawing,audio');

  await tap('#cmpSave'); await w(800); await tap('.idea[data-id="i1"]'); await w(500); await tap('#detDelete'); await w(400); s = await st();
  ok('11 le altre domande non cambiano: il tasto per tornare indietro dice ancora «Annulla»', s.domanda === 'Eliminare questa idea?' && s.torna === 'Annulla');
  await tap('#dlg button[value=cancel]'); await w(300);

  ok('12 nessun errore nella pagina, nessuna richiesta a cloud o server', errors.length === 0 && net.length === 0);
  console.log(JSON.stringify(r, null, 1)); if (errors.length) console.log('Errori:', errors); if (net.length) console.log('Rete:', net);
  const all = Object.values(r).every(Boolean); console.log(all ? 'DISEGNO E REGISTRAZIONE: OK' : 'DISEGNO E REGISTRAZIONE: ERRORI');
  await b.close(); process.exit(all ? 0 : 1);
})();
