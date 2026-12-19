// Collaudo «data in testata del Dettaglio su una riga» (v52): idea di quest'anno «ven 18 dic · 03:44» (senza anno),
// idea di un altro anno «3 nov 2025 · 09:15» (con l'anno, senza giorno della settimana); una riga anche con la data più lunga.
// Con i caratteri dell'app (Figtree) si controlla la riga sola; con i caratteri di riserva (più larghi, come sul server del collaudo) al massimo due.
// Chiaro e scuro, telefono simulato come Android (384×780). Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/dettaglio-data-test.js
const { chromium, devices } = require('playwright'); const BASE = process.env.BASE || 'http://localhost:8765/';
const ANDROID = { viewport: { width: 384, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: devices['Pixel 7'].userAgent };
(async () => {
  const b = await chromium.launch(), r = {}, ok = (k, v) => { r[k] = !!v; }, errors = [], dett = {};
  const w = ms => new Promise(res => setTimeout(res, ms));
  try {
    for (const scuro of [true, false]) {
      const modo = scuro ? 'scuro' : 'chiaro';
      const ctx = await b.newContext({ ...ANDROID, serviceWorkers: 'block', colorScheme: scuro ? 'dark' : 'light', locale: 'it-IT', timezoneId: 'Europe/Rome' }), p = await ctx.newPage();
      p.on('pageerror', e => errors.push(e.message));
      await p.goto(BASE); await p.waitForFunction(() => window.Sync && Sync.cfg && typeof DB !== 'undefined');
      await p.evaluate(async () => {
        for (const x of await DB.all('ideas')) await DB.del('ideas', x.id);
        const a = new Date().getFullYear(), mk = (id, d) => normalizeIdea({ id, title: 'Prova ' + id, text: '', status: 'nuova', createdAt: d.getTime(), updatedAt: d.getTime(), blocks: [] });
        for (const i of [mk('Q', new Date(a, 11, 18, 3, 44)), mk('V', new Date(a - 1, 10, 3, 9, 15)), mk('L', new Date(a - 1, 4, 30, 23, 58))]) await DB.put('ideas', i);
      });
      await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S.ideas.length === 3); await p.evaluate(() => document.fonts.ready); await w(600);
      const font = await p.evaluate(() => document.fonts.check('600 14px Figtree'));
      const leggi = async id => { await p.evaluate(() => document.querySelectorAll('.sheet:not([hidden])').forEach(s => s.id && closeSheet(s.id))); await w(300);
        await p.evaluate(id => document.querySelector(`.idea[data-id="${id}"]`).click(), id); await w(900);
        return p.evaluate(() => { const s = $('#detStamp'); return { t: s.textContent, h: Math.round(s.getBoundingClientRect().height), b: !!s.querySelector('b') }; }); };
      const q = await leggi('Q'), v = await leggi('V'), l = await leggi('L'), riga = font ? 22 : 40;
      dett[modo] = { font, q, v, l };
      ok(`1 ${modo}: idea di quest'anno «ven 18 dic · 03:44», senza anno`, /^[a-zì]{3} 18 dic · 03:44$/.test(q.t));
      ok(`2 ${modo}: idea di un altro anno «3 nov AAAA · 09:15», con l'anno`, /^3 nov \d{4} · 09:15$/.test(v.t));
      ok(`3 ${modo}: su una riga (anche la data più lunga, «30 mag AAAA · 23:58»), senza grassetto`, [q, v, l].every(x => x.h <= riga && !x.b));
      await ctx.close();
    }
    ok('4 nessun errore', errors.length === 0);
  } finally { await b.close(); }
  console.log(JSON.stringify(dett)); console.log(JSON.stringify(r, null, 1)); const fail = Object.entries(r).filter(([, v]) => !v);
  console.log(fail.length ? 'DETTAGLIO-DATA: FALLITO ' + fail.map(x => x[0]).join(', ') : 'DETTAGLIO-DATA: OK'); process.exit(fail.length ? 1 : 0);
})();
