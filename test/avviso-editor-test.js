// Collaudo «avviso dei promemoria e editor» (v55): se all'apertura parte l'avviso «Hai un'idea da riprendere» e si tocca subito il «+»,
// l'avviso sparisce appena si apre l'editor; un avviso con «Annulla» (es. dopo Elimina) invece resta.
// Chiaro e scuro, telefono simulato come Android (384×780). Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/avviso-editor-test.js
const { chromium, devices } = require('playwright'); const BASE = process.env.BASE || 'http://localhost:8765/';
const ANDROID = { viewport: { width: 384, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: devices['Pixel 7'].userAgent };
(async () => {
  const b = await chromium.launch(), r = {}, ok = (k, v) => { r[k] = !!v; }, errors = [], dett = {};
  const w = ms => new Promise(res => setTimeout(res, ms));
  try {
    for (const scuro of [true, false]) {
      const modo = scuro ? 'scuro' : 'chiaro';
      const ctx = await b.newContext({ ...ANDROID, serviceWorkers: 'block', colorScheme: scuro ? 'dark' : 'light', locale: 'it-IT' }), p = await ctx.newPage();
      p.on('pageerror', e => errors.push(e.message));
      await p.goto(BASE); await p.waitForFunction(() => window.Sync && Sync.cfg && typeof DB !== 'undefined');
      await p.evaluate(async () => { for (const x of await DB.all('ideas')) await DB.del('ideas', x.id);
        await DB.put('ideas', normalizeIdea({ id: 'P', title: 'Da riprendere', text: '', status: 'nuova', createdAt: Date.now() - 864e5, updatedAt: Date.now() - 864e5, remindAt: Date.now() - 60000, blocks: [] })); });
      await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined');
      let avviso = false; for (let k = 0; k < 40 && !avviso; k++) { avviso = await p.evaluate(() => $('#toast').classList.contains('show') && /da riprendere/.test($('#toast').textContent)); if (!avviso) await w(100); }
      await p.evaluate(() => $('#fab').click()); await w(450);
      const sopra = await p.evaluate(() => !$('#composer').hidden && $('#toast').classList.contains('show'));
      await p.evaluate(() => closeComposer()); await w(800);
      await p.evaluate(() => toast('Idea eliminata', { label: 'Annulla', run: () => {} }, 6000)); await p.evaluate(() => $('#fab').click()); await w(450);
      const annulla = await p.evaluate(() => $('#toast').classList.contains('show') && !!$('#toast .toast-act'));
      dett[modo] = { avviso, sopra, annulla };
      ok(`1 ${modo}: all'apertura parte l'avviso «Hai un'idea da riprendere»`, avviso);
      ok(`2 ${modo}: aprendo subito l'editor l'avviso sparisce`, avviso && !sopra);
      ok(`3 ${modo}: un avviso con «Annulla» resta anche con l'editor aperto`, annulla);
      await ctx.close();
    }
    ok('4 nessun errore', errors.length === 0);
  } finally { await b.close(); }
  console.log(JSON.stringify(dett)); console.log(JSON.stringify(r, null, 1)); const fail = Object.entries(r).filter(([, v]) => !v);
  console.log(fail.length ? 'AVVISO-EDITOR: FALLITO ' + fail.map(x => x[0]).join(', ') : 'AVVISO-EDITOR: OK'); process.exit(fail.length ? 1 : 0);
})();
