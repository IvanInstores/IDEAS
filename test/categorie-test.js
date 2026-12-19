// Collaudo «pulsanti di Categorie a 44 px» (v53): sottocategoria, rinomina ed elimina toccabili su 44×44 in ogni riga,
// righe alte come prima (52 px), nomi larghi come prima anche al 5° livello (nessun «Livell…»), cestino ancora bordeaux, pagina non più larga.
// Chiaro e scuro, telefono simulato come Android (384×780). Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/categorie-test.js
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
      await p.evaluate(async () => {
        for (const x of await DB.all('cats')) await DB.del('cats', x.id);
        const cats = [{ id: 'A', name: 'Clienti', color: '#D9734C', parentId: null }]; let par = 'A';
        for (let k = 1; k <= 5; k++) { cats.push({ id: 'L' + k, name: 'Livello ' + k, color: '#4C7BD9', parentId: par }); par = 'L' + k; }
        await DB.putMany('cats', cats.map(c => ({ ...c, createdAt: Date.now() })));
      });
      await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S.cats.length === 6); await p.evaluate(() => document.fonts.ready); await w(500);
      await p.evaluate(() => document.querySelector('#btnCats').click()); await w(1000);
      const m = await p.evaluate(() => {
        const zona = el => { const b = el.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2, hit = (x, y) => { const e = document.elementFromPoint(x, y); return e && (e === el || el.contains(e)); };
          let u = 0, d = 0, l = 0, rr = 0; while (u < 30 && hit(cx, cy - u - 1)) u++; while (d < 30 && hit(cx, cy + d + 1)) d++; while (l < 30 && hit(cx - l - 1, cy)) l++; while (rr < 30 && hit(cx + rr + 1, cy)) rr++; return [l + rr + 1, u + d + 1]; };
        const btn = [...document.querySelectorAll('.tree .icon-btn')], li = [...document.querySelectorAll('.tree li')];
        return { zone: btn.map(zona), righe: li.map(x => Math.round(x.getBoundingClientRect().height)),
          tagliati: [...document.querySelectorAll('.tree .name')].filter(n => n.scrollWidth > n.clientWidth).map(n => n.textContent),
          font: document.fonts.check('600 16px Figtree'), cestino: getComputedStyle(document.querySelector('.tree .danger')).color, coral: getComputedStyle(document.documentElement).getPropertyValue('--coral').trim(), larg: document.documentElement.scrollWidth };
      });
      const hex = c => '#' + c.match(/\d+/g).slice(0, 3).map(x => (+x).toString(16).padStart(2, '0')).join('').toUpperCase();
      dett[modo] = { righe: m.righe, tagliati: m.tagliati, cestino: hex(m.cestino), zoneMin: Math.min(...m.zone.flat()) };
      ok(`1 ${modo}: i 18 pulsanti di Categorie toccabili su 44×44`, m.zone.length === 18 && m.zone.every(([x, y]) => x >= 44 && y >= 44));
      ok(`2 ${modo}: righe alte come prima (52 px)`, m.righe.every(h => h === 52));
      ok(`3 ${modo}: nessun nome tagliato fino al 5° livello (solo con i caratteri dell'app; con quelli di riserva, più larghi, non si controlla)`, !m.font || m.tagliati.length === 0);
      ok(`4 ${modo}: cestino ancora bordeaux, pagina larga 384`, hex(m.cestino) === m.coral.toUpperCase() && m.larg === 384);
      await ctx.close();
    }
    ok('5 nessun errore', errors.length === 0);
  } finally { await b.close(); }
  console.log(JSON.stringify(dett)); console.log(JSON.stringify(r, null, 1)); const fail = Object.entries(r).filter(([, v]) => !v);
  console.log(fail.length ? 'CATEGORIE: FALLITO ' + fail.map(x => x[0]).join(', ') : 'CATEGORIE: OK'); process.exit(fail.length ? 1 : 0);
})();
