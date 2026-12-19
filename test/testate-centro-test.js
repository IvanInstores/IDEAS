// Collaudo «titoli delle testate al centro» (v54): in Da fare, Categorie, Backup e dati e Collega il titolo (o i pallini) è al centro dello schermo (±2 px),
// pulsanti ai lati al loro posto, testata alta come prima (65 px); Dettaglio ed editor come prima; sotto 341 px (zoom 200%) come prima, pagina mai più larga.
// Chiaro e scuro, telefono simulato come Android (384×780). Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/testate-centro-test.js
const { chromium, devices } = require('playwright'); const BASE = process.env.BASE || 'http://localhost:8765/';
const ANDROID = { viewport: { width: 384, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: devices['Pixel 7'].userAgent };
(async () => {
  const b = await chromium.launch(), r = {}, ok = (k, v) => { r[k] = !!v; }, errors = [], dett = {};
  const w = ms => new Promise(res => setTimeout(res, ms));
  try {
    for (const [scuro, larg] of [[true, 384], [false, 384], [true, 320]]) {
      const modo = (scuro ? 'scuro' : 'chiaro') + ' ' + larg;
      const ctx = await b.newContext({ ...ANDROID, viewport: { width: larg, height: 780 }, serviceWorkers: 'block', colorScheme: scuro ? 'dark' : 'light', locale: 'it-IT' }), p = await ctx.newPage();
      p.on('pageerror', e => errors.push(e.message));
      await p.goto(BASE); await p.waitForFunction(() => window.Sync && Sync.cfg && typeof DB !== 'undefined');
      await p.evaluate(async () => { for (const x of await DB.all('ideas')) await DB.del('ideas', x.id); await DB.put('ideas', normalizeIdea({ id: 'T', title: 'Prova', text: '', status: 'nuova', createdAt: Date.now(), updatedAt: Date.now(), blocks: [] })); });
      await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S.ideas.length === 1); await w(500);
      const mis = {};
      for (const [nome, apri] of [['dafare', "$('#btnTodo').click()"], ['categorie', "$('#btnCats').click()"], ['impostazioni', "$('#btnSettings').click()"], ['collega', "$('#btnSettings').click(); Sync.connect()"], ['dettaglio', "document.querySelector('.idea[data-id=\"T\"]').click()"], ['editor', "$('#fab').click()"]]) {
        await p.evaluate(() => { document.querySelectorAll('.sheet:not([hidden])').forEach(s => s.id && closeSheet(s.id)); }); await w(400);
        await p.evaluate(apri); await w(1000);
        mis[nome] = await p.evaluate(() => { const h = [...document.querySelectorAll('.sheet:not([hidden]) .sheet-head')].pop(), k = [...h.children].map(x => x.getBoundingClientRect());
          return { centro: Math.round(k[1].left + k[1].width / 2), sx: Math.round(k[0].left), dx: Math.round(k[2].right), alt: Math.round(h.getBoundingClientRect().height), larg: document.documentElement.scrollWidth }; });
      }
      dett[modo] = mis;
      const titolate = ['dafare', 'categorie', 'impostazioni', 'collega'];
      if (larg === 384) {
        ok(`1 ${modo}: titolo al centro dello schermo in Da fare, Categorie, Backup e dati, Collega`, titolate.every(n => Math.abs(mis[n].centro - 192) <= 2));
        ok(`2 ${modo}: pulsanti ai lati al loro posto (12 e 372 px), testata alta 65 px`, titolate.every(n => mis[n].sx === 12 && mis[n].alt === 65) && ['categorie'].every(n => mis[n].dx === 372));
        ok(`3 ${modo}: Dettaglio ed editor come prima (data a 134 e 167 px)`, Math.abs(mis.dettaglio.centro - 134) <= 3 && Math.abs(mis.editor.centro - 167) <= 3);
      } else ok(`4 ${modo}: sotto 341 px come prima (Categorie a 131, Da fare a 182)`, Math.abs(mis.categorie.centro - 131) <= 3 && Math.abs(mis.dafare.centro - 182) <= 3);
      ok(`5 ${modo}: pagina mai più larga dello schermo`, Object.values(mis).every(m => m.larg === larg));
      await ctx.close();
    }
    ok('6 nessun errore', errors.length === 0);
  } finally { await b.close(); }
  console.log(JSON.stringify(dett)); console.log(JSON.stringify(r, null, 1)); const fail = Object.entries(r).filter(([, v]) => !v);
  console.log(fail.length ? 'TESTATE-CENTRO: FALLITO ' + fail.map(x => x[0]).join(', ') : 'TESTATE-CENTRO: OK'); process.exit(fail.length ? 1 : 0);
})();
