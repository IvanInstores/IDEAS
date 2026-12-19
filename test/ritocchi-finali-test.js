// Collaudo «ritocchi piccoli» (v57): lettore audio del Dettaglio con il fondo delle card (non il grigio di Chrome), alto come prima;
// campo Cerca con l'anello ocra mentre si scrive (come la casella dell'editor), barra alta come prima.
// Chiaro e scuro, telefono simulato come Android (384×780). Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/ritocchi-finali-test.js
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
        const blob = new Blob([new Uint8Array(200)], { type: 'audio/webm' });
        await DB.put('ideas', normalizeIdea({ id: 'A', title: 'Vetrina con audio', text: '', status: 'nuova', createdAt: Date.now(), updatedAt: Date.now(), blocks: [{ id: 'b1', type: 'audio', blob, mime: blob.type, addedAt: Date.now() }] })); });
      await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S.ideas.length === 1); await w(500);
      await p.evaluate(() => document.querySelector('.idea[data-id="A"]').click()); await w(1000);
      const au = await p.evaluate(() => { const a = document.querySelector('#detBody audio'); return { fondo: getComputedStyle(a).backgroundColor, card: getComputedStyle(document.querySelector('#detail')).getPropertyValue('--card').trim(), alt: Math.round(a.getBoundingClientRect().height) }; });
      const hex = c => '#' + c.match(/\d+/g).slice(0, 3).map(x => (+x).toString(16).padStart(2, '0')).join('').toUpperCase();
      await p.evaluate(() => closeSheet('detail')); await w(500);
      await p.tap('#btnSearch'); await w(400); await p.keyboard.type('vetrina'); await w(500);
      const ce = await p.evaluate(() => { const cs = getComputedStyle($('#searchbar')); return { stile: cs.outlineStyle, colore: cs.outlineColor, spark: getComputedStyle(document.documentElement).getPropertyValue('--spark').trim(), barH: Math.round($('#searchbar').getBoundingClientRect().height) }; });
      dett[modo] = { au, ce };
      ok(`1 ${modo}: lettore audio con il fondo delle card, alto come prima (54 px)`, hex(au.fondo) === au.card.toUpperCase() && au.alt === 54);
      ok(`2 ${modo}: campo Cerca con l'anello ocra mentre si scrive`, ce.stile === 'solid' && hex(ce.colore) === ce.spark.toUpperCase());
      ok(`3 ${modo}: barra di ricerca alta come prima (47 px): l'anello non sposta niente`, ce.barH === 47);
      await ctx.close();
    }
    ok('4 nessun errore', errors.length === 0);
  } finally { await b.close(); }
  console.log(JSON.stringify(dett)); console.log(JSON.stringify(r, null, 1)); const fail = Object.entries(r).filter(([, v]) => !v);
  console.log(fail.length ? 'RITOCCHI-FINALI: FALLITO ' + fail.map(x => x[0]).join(', ') : 'RITOCCHI-FINALI: OK'); process.exit(fail.length ? 1 : 0);
})();
