// Collaudo «sfumatura sotto il dado»: in fondo allo schermo c'è una sfumatura nel colore della carta (chiaro e scuro) che sta sotto il dado
// e sopra la lista, non intercetta i tocchi (le card sotto restano toccabili), e la pagina non si allarga. Telefono simulato (iPhone 13, 390 px), nessun cloud.
// Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/sfumatura-dado-test.js
const { chromium, devices } = require('playwright'); const BASE = process.env.BASE || 'http://localhost:8765/';
(async () => {
  const b = await chromium.launch(), r = {}, ok = (k, v) => { r[k] = !!v; }, errors = [];
  const w = ms => new Promise(res => setTimeout(res, ms));
  try {
    for (const tema of ['light', 'dark']) {
      const ctx = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block', colorScheme: tema }), p = await ctx.newPage();
      p.on('pageerror', e => errors.push(e.message));
      await p.goto(BASE); await p.waitForFunction(() => window.Sync && Sync.cfg && typeof DB !== 'undefined');
      await p.evaluate(async () => {
        for (const k of await DB.all('ideas')) await DB.del('ideas', k.id);
        const t = Date.now() - 36e5;
        for (let k = 0; k < 14; k++) await DB.put('ideas', normalizeIdea({ id: 'P' + k, title: 'Idea di prova ' + k, text: 'Testo breve di prova.', catId: S.cats[0]?.id || null, createdAt: t - k * 6e4, updatedAt: t, blocks: [], status: 'nuova' }));
      });
      await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S.ideas.length === 14); await w(500);
      await p.evaluate(() => scrollTo(0, 600)); await w(300);
      const m = await p.evaluate(() => {
        const a = getComputedStyle(document.body, '::after'), f = document.getElementById('fab');
        const fz = +getComputedStyle(f).zIndex, az = +a.zIndex, h = parseFloat(a.height);
        const sopra = document.elementFromPoint(40, innerHeight - 4);
        const bg = a.backgroundImage;
        return { pos: a.position, h, az, fz, pe: a.pointerEvents, sfum: /gradient/.test(bg), sotto: !!(sopra && sopra.closest('.idea')), sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, fine: bg.slice(-60) };
      });
      ok(tema + ': sfumatura fissa in fondo', m.pos === 'fixed' && m.h >= 90);
      ok(tema + ': è una sfumatura', m.sfum);
      ok(tema + ': sta sotto il dado', m.az < m.fz);
      ok(tema + ': non intercetta i tocchi', m.pe === 'none' && m.sotto);
      ok(tema + ': pagina non più larga', m.sw === m.cw);
      await ctx.close();
    }
    ok('nessun errore', errors.length === 0);
  } finally { await b.close(); }
  console.log(JSON.stringify(r, null, 1)); const fail = Object.entries(r).filter(([, v]) => !v);
  console.log(fail.length ? 'SFUMATURA-DADO: FALLITO ' + fail.map(x => x[0]).join(', ') : 'SFUMATURA-DADO: OK'); process.exit(fail.length ? 1 : 0);
})();
