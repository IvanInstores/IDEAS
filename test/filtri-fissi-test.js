// Collaudo «filtri fissi in cima»: scorrendo una lista lunga la fila dei filtri resta ferma attaccata sotto la testata (anche su schermo stretto
// dove la testata va a capo, e nel tema scuro), in cima alla lista sta dov'è sempre stata, la pagina non si allarga, i filtri si toccano ancora.
// Telefono simulato (iPhone 13 a 390, 320 px), nessun cloud.
// Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/filtri-fissi-test.js
const { chromium, devices } = require('playwright'); const BASE = process.env.BASE || 'http://localhost:8765/';
(async () => {
  const b = await chromium.launch(), r = {}, ok = (k, v) => { r[k] = !!v; }, errors = [], dett = {};
  const w = ms => new Promise(res => setTimeout(res, ms));
  try {
    for (const [largh, tema] of [[390, 'light'], [320, 'light'], [390, 'dark']]) {
      const k = largh + (tema === 'dark' ? ' scuro' : '');
      const ctx = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block', colorScheme: tema }), p = await ctx.newPage();
      p.on('pageerror', e => errors.push(e.message));
      await p.setViewportSize({ width: largh, height: 700 });
      await p.goto(BASE); await p.waitForFunction(() => window.Sync && Sync.cfg && typeof DB !== 'undefined');
      await p.evaluate(async () => {
        for (const x of await DB.all('ideas')) await DB.del('ideas', x.id);
        const t = Date.now();
        for (let i = 0; i < 25; i++) await DB.put('ideas', normalizeIdea({ id: 'F' + i, title: 'Idea di prova ' + i, text: 'Testo di prova per allungare la lista.', catId: S.cats[i % S.cats.length]?.id || null, createdAt: t - i * 864e5 / 3, updatedAt: t, blocks: [], status: 'nuova' }));
      });
      await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S.ideas.length === 25); await w(700);
      const pos = () => p.evaluate(() => { const f = document.querySelector('.filters').getBoundingClientRect(), t = document.querySelector('.topbar').getBoundingClientRect(); return { fTop: Math.round(f.top), tBot: Math.round(t.bottom), sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, y: Math.round(scrollY) }; });
      const cima = await pos();
      await p.evaluate(() => scrollTo(0, 1500)); await w(500);
      const giu = await pos(); dett[k] = { cima, giu };
      ok(k + ': scorrendo (y=' + giu.y + ') i filtri stanno sotto la testata (' + giu.fTop + ' vs ' + giu.tBot + ')', giu.y > 800 && Math.abs(giu.fTop - giu.tBot) <= 1);
      ok(k + ': in cima i filtri sono sotto la testata come sempre', cima.y === 0 && cima.fTop >= cima.tBot - 1);
      ok(k + ': pagina non più larga', giu.sw === giu.cw);
      const tocca = await p.evaluate(() => { const f = document.querySelector('.filters'), c = f.querySelector('#chips .chip:not(.on)'); const q = c.getBoundingClientRect(); const e = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return c === e || c.contains(e); });
      ok(k + ': i filtri si toccano (non coperti)', tocca);
      if (largh === 390 && tema === 'light') {
        await p.tap('#chips .chip:not(.on)'); await w(400);
        ok('toccando un filtro la lista si filtra', await p.evaluate(() => !!S.filter));
      }
      await ctx.close();
    }
    ok('nessun errore', errors.length === 0);
  } finally { await b.close(); }
  console.log(JSON.stringify(dett)); console.log(JSON.stringify(r, null, 1)); const fail = Object.entries(r).filter(([, v]) => !v);
  console.log(fail.length ? 'FILTRI-FISSI: FALLITO ' + fail.map(x => x[0]).join(', ') : 'FILTRI-FISSI: OK'); process.exit(fail.length ? 1 : 0);
})();
