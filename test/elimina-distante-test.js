// Collaudo «Elimina staccato dagli altri»: nel Dettaglio il cestino sta lontano dalla matita (almeno 16 px a 390 px, 8 px a 320 px), i pulsanti restano
// da 44 px, la testata non esce dallo schermo, e il cestino funziona ancora (domanda «Eliminare questa idea?»). Telefono simulato (iPhone 13), nessun cloud.
// Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/elimina-distante-test.js
const { chromium, devices } = require('playwright'); const BASE = process.env.BASE || 'http://localhost:8765/';
(async () => {
  const b = await chromium.launch(), r = {}, ok = (k, v) => { r[k] = !!v; }, errors = [], dett = {};
  const w = ms => new Promise(res => setTimeout(res, ms));
  try {
    for (const [largh, minimo, tema] of [[390, 16, 'light'], [320, 8, 'light'], [390, 16, 'dark']]) {
      const k = largh + (tema === 'dark' ? ' scuro' : '');
      const ctx = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block', colorScheme: tema }), p = await ctx.newPage();
      p.on('pageerror', e => errors.push(e.message));
      await p.setViewportSize({ width: largh, height: 700 });
      await p.goto(BASE); await p.waitForFunction(() => window.Sync && Sync.cfg && typeof DB !== 'undefined');
      await p.evaluate(async () => {
        for (const x of await DB.all('ideas')) await DB.del('ideas', x.id);
        await DB.put('ideas', normalizeIdea({ id: 'E1', title: 'Idea di prova', text: 'Testo', catId: null, createdAt: Date.now() - 36e5, updatedAt: Date.now(), blocks: [], status: 'nuova' }));
      });
      await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S.ideas.length === 1); await w(500);
      await p.evaluate(() => document.querySelector('.idea[data-id="E1"]').click()); await w(1000);
      const m = await p.evaluate(() => {
        const q = id => document.getElementById(id).getBoundingClientRect();
        const e = q('detEdit'), d = q('detDelete'), s = q('detShare');
        return { dist: Math.round(d.left - e.right), distSE: Math.round(e.left - s.right), w: Math.round(d.width), h: Math.round(d.height), destra: Math.round(innerWidth - d.right), sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth };
      });
      dett[k] = m;
      ok(k + ': Elimina a ' + m.dist + ' px da Modifica (≥ ' + minimo + ')', m.dist >= minimo);
      ok(k + ': più distante di Condividi da Modifica', m.dist > m.distSE);
      ok(k + ': pulsante ancora 44×44', m.w === 44 && m.h === 44);
      ok(k + ': dentro lo schermo, pagina non più larga', m.destra >= 0 && m.sw === m.cw);
      if (largh === 390 && tema === 'light') {
        await p.click('#detDelete'); await w(500);
        ok('Elimina chiede ancora conferma', await p.evaluate(() => /Eliminare/.test(document.body.innerText)));
      }
      await ctx.close();
    }
    ok('nessun errore', errors.length === 0);
  } finally { await b.close(); }
  console.log(JSON.stringify(dett)); console.log(JSON.stringify(r, null, 1)); const fail = Object.entries(r).filter(([, v]) => !v);
  console.log(fail.length ? 'ELIMINA-DISTANTE: FALLITO ' + fail.map(x => x[0]).join(', ') : 'ELIMINA-DISTANTE: OK'); process.exit(fail.length ? 1 : 0);
})();
