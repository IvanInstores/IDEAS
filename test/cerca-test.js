// Collaudo «Cerca con una sola ×» (v51): niente × del browser nel campo di ricerca (resta solo quella dell'app, 44×44),
// scritta grigia «Cerca nelle idee» leggibile (≥ 4,5:1), barra alta come prima, la × chiude la ricerca e svuota il testo.
// Chiaro e scuro, telefono simulato come Android (384×780). Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/cerca-test.js
const { chromium, devices } = require('playwright'); const BASE = process.env.BASE || 'http://localhost:8765/';
const ANDROID = { viewport: { width: 384, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: devices['Pixel 7'].userAgent };
const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
const rap = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + .05) / (y + .05); };
const rgb = s => s.match(/[\d.]+/g).slice(0, 3).map(Number);
(async () => {
  const b = await chromium.launch(), r = {}, ok = (k, v) => { r[k] = !!v; }, errors = [], dett = {};
  const w = ms => new Promise(res => setTimeout(res, ms));
  try {
    for (const scuro of [true, false]) {
      const modo = scuro ? 'scuro' : 'chiaro';
      const ctx = await b.newContext({ ...ANDROID, serviceWorkers: 'block', colorScheme: scuro ? 'dark' : 'light', locale: 'it-IT' }), p = await ctx.newPage();
      p.on('pageerror', e => errors.push(e.message));
      await p.goto(BASE); await p.waitForFunction(() => window.Sync && Sync.cfg && typeof DB !== 'undefined'); await w(1200);
      await p.evaluate(() => document.querySelector('#btnSearch').click()); await w(500);
      const vuota = await p.evaluate(() => { const q = $('#q'), bar = $('#searchbar'), c = $('#btnSearchClose').getBoundingClientRect();
        return { seg: getComputedStyle(q, '::placeholder').color, fondo: getComputedStyle(bar).backgroundColor, barH: Math.round(bar.getBoundingClientRect().height), cw: c.width, ch: c.height }; });
      await p.keyboard.type('vetrina'); await w(600);
      // pixel chiari a destra del testo, prima della × dell'app: lì disegna la sua × il browser
      const box = await p.evaluate(() => { const q = $('#q').getBoundingClientRect(); return { x: q.right - 34, y: q.top + 6, width: 32, height: q.height - 12 }; });
      const png = await p.screenshot({ clip: box });
      const chiari = await p.evaluate(async b64 => { const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
        const d = g.getImageData(0, 0, c.width, c.height).data, f = getComputedStyle($('#searchbar')).backgroundColor.match(/\d+/g).map(Number); let n = 0;
        for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - f[0]) + Math.abs(d[i + 1] - f[1]) + Math.abs(d[i + 2] - f[2]) > 120) n++; return n; }, png.toString('base64'));
      await p.evaluate(() => $('#btnSearchClose').click()); await w(400);
      const dopo = await p.evaluate(() => ({ chiusa: $('#searchbar').hidden, testo: $('#q').value, idee: document.querySelectorAll('.idea').length }));
      const c = rap(rgb(vuota.seg), rgb(vuota.fondo));
      dett[modo] = { ...vuota, contrasto: +c.toFixed(2), pixelCroceBrowser: chiari, ...dopo };
      ok(`1 ${modo}: niente × del browser accanto a quella dell'app`, chiari === 0);
      ok(`2 ${modo}: × dell'app («Chiudi ricerca») toccabile su 44×44`, vuota.cw >= 44 && vuota.ch >= 44);
      ok(`3 ${modo}: scritta «Cerca nelle idee» leggibile (≥ 4,5:1)`, c >= 4.5);
      ok(`4 ${modo}: barra alta come prima (47 px)`, vuota.barH === 47);
      ok(`5 ${modo}: la × chiude la ricerca e svuota il testo`, dopo.chiusa && dopo.testo === '');
      await ctx.close();
    }
    ok('6 nessun errore', errors.length === 0);
  } finally { await b.close(); }
  console.log(JSON.stringify(dett)); console.log(JSON.stringify(r, null, 1)); const fail = Object.entries(r).filter(([, v]) => !v);
  console.log(fail.length ? 'CERCA: FALLITO ' + fail.map(x => x[0]).join(', ') : 'CERCA: OK'); process.exit(fail.length ? 1 : 0);
})();
