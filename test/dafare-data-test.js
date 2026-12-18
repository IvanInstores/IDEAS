// Collaudo «Da fare: data di creazione con "creata"» (v49): in Da fare ogni card ha «creata» in piccolo sopra la data (leggibile ≥ 4,5:1,
// su una riga, chiaro e scuro); il lettore di schermo dice «creata …» e legge il promemoria della card; in Home la data resta senza «creata».
// Telefono simulato come Android (384×780). Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/dafare-data-test.js
const { chromium, devices } = require('playwright'); const BASE = process.env.BASE || 'http://localhost:8765/';
const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const rgb = s => s.match(/[\d.]+/g).slice(0, 3).map(Number);
const ANDROID = { viewport: { width: 384, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: devices['Pixel 7'].userAgent };
(async () => {
  const b = await chromium.launch(), r = {}, ok = (k, v) => { r[k] = !!v; }, errors = [], dett = {};
  const w = ms => new Promise(res => setTimeout(res, ms));
  try {
    for (const scuro of [false, true]) {
      const tema = scuro ? 'scuro' : 'chiaro';
      const ctx = await b.newContext({ ...ANDROID, serviceWorkers: 'block', colorScheme: scuro ? 'dark' : 'light', locale: 'it-IT', timezoneId: 'Europe/Rome' }), p = await ctx.newPage();
      p.on('pageerror', e => errors.push(e.message));
      await p.goto(BASE); await p.waitForFunction(() => window.Sync && Sync.cfg && typeof DB !== 'undefined');
      await p.evaluate(async () => {
        for (const x of await DB.all('ideas')) await DB.del('ideas', x.id);
        const t = Date.now(), D = 864e5, mk = (id, extra) => DB.put('ideas', normalizeIdea({ id, title: 'Idea ' + id, text: 'x', catId: null, createdAt: t - 3 * D, updatedAt: t, blocks: [], status: 'corso', ...extra }));
        await mk('P', { remindAt: t + 2 * D }); await mk('V', { status: 'valutazione', createdAt: t - 20 * D }); await mk('C', {});
      });
      await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S.ideas.length === 3); await w(500);
      const home = await p.evaluate(() => [...document.querySelectorAll('#list .idea .time, .idea .time')].map(t => t.textContent));
      await p.evaluate(() => openTodo()); await w(600);
      const carte = await p.evaluate(() => [...document.querySelectorAll('#todoBody .idea')].map(c => { const t = c.querySelector('.time'), s = t.querySelector('small');
        let bg = getComputedStyle(c).backgroundColor;
        return { id: c.dataset.id, nome: c.getAttribute('aria-label'), parola: s?.textContent || '', data: t.textContent.replace(s?.textContent || '', ''),
          colore: s && getComputedStyle(s).color, bg, alta: s ? s.getBoundingClientRect().height : 0, riga: s ? parseFloat(getComputedStyle(s).lineHeight) || 16 : 0, dentro: s ? s.getBoundingClientRect().right <= t.getBoundingClientRect().right + 1 : false }; }));
      dett[tema] = carte.map(c => ({ id: c.id, nome: c.nome, parola: c.parola, data: c.data }));
      ok(`1 ${tema}: in Da fare ogni card ha «creata» sopra la data`, carte.length === 3 && carte.every(c => c.parola === 'creata' && /^\d{1,2} \S+/.test(c.data)));
      ok(`2 ${tema}: «creata» leggibile (≥ 4,5:1) e su una riga dentro la colonna`, carte.every(c => c.colore && cr(rgb(c.colore), rgb(c.bg)) >= 4.5 && c.alta < c.riga * 1.8 && c.dentro));
      ok(`3 ${tema}: il lettore di schermo dice «creata …»`, carte.every(c => new RegExp('creata ' + c.data.trim() + '$').test(c.nome)));
      ok(`4 ${tema}: il lettore di schermo legge il promemoria (solo dove c'è)`, /promemoria \S/.test(carte.find(c => c.id === 'P').nome) && !/promemoria/.test(carte.find(c => c.id === 'C').nome));
      await p.evaluate(() => closeSheet('todo')); await w(500);
      const homeDopo = await p.evaluate(() => [...document.querySelectorAll('.idea')].filter(c => !c.closest('#todo')).map(c => c.querySelector('.time').textContent));
      ok(`5 ${tema}: in Home la data resta senza «creata»`, homeDopo.length === 3 && homeDopo.every(t => !/creata/.test(t)));
      await ctx.close();
    }
    ok('6 nessun errore', errors.length === 0);
  } finally { await b.close(); }
  console.log(JSON.stringify(dett).slice(0, 900)); console.log(JSON.stringify(r, null, 1)); const fail = Object.entries(r).filter(([, v]) => !v);
  console.log(fail.length ? 'DAFARE-DATA: FALLITO ' + fail.map(x => x[0]).join(', ') : 'DAFARE-DATA: OK'); process.exit(fail.length ? 1 : 0);
})();
