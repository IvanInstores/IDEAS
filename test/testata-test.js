// Collaudo «testata che non lascia vedere cosa scorre sotto»: un riquadro rosso puro messo dietro la testata (chiaro e scuro) deve spostare
// il colore della testata di pochissimo (al massimo 14 punti su 255 per canale): prima si vedeva troppo. Telefono simulato (iPhone 13, 390 px).
// Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/testata-test.js
const { chromium, devices } = require('playwright'); const BASE = process.env.BASE || 'http://localhost:8765/';
(async () => {
  const b = await chromium.launch(), r = {}, ok = (k, v) => { r[k] = !!v; }, errors = [], dett = {};
  const w = ms => new Promise(res => setTimeout(res, ms));
  try {
    for (const tema of ['light', 'dark']) {
      const ctx = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block', colorScheme: tema, deviceScaleFactor: 1 }), p = await ctx.newPage();
      p.on('pageerror', e => errors.push(e.message));
      await p.goto(BASE); await p.waitForFunction(() => window.Sync && Sync.cfg && typeof DB !== 'undefined'); await w(500);
      await p.evaluate(() => { const d = document.createElement('div'); d.id = 'rosso'; d.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:140px;background:#ff0000;z-index:1;'; document.body.appendChild(d); });
      await w(200);
      const buf = await p.screenshot({ clip: { x: 150, y: 2, width: 40, height: 20 } });
      // il riquadro rosso (z-index 1) sta dietro la testata (z-index 5): si legge il colore medio della testata nel riquadro
      const px = await p.evaluate(async b64 => {
        const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
        const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0);
        const d = cx.getImageData(0, 0, img.width, img.height).data; let R = 0, G = 0, B = 0, n = d.length / 4;
        for (let k = 0; k < d.length; k += 4) { R += d[k]; G += d[k + 1]; B += d[k + 2]; }
        const paper = (() => { const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d'); x.fillStyle = getComputedStyle(document.body).backgroundColor; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3); })();
        return { m: [R / n, G / n, B / n].map(Math.round), paper };
      }, buf.toString('base64'));
      const dev = Math.max(...px.m.map((v, k) => Math.abs(v - px.paper[k])));
      dett[tema] = { ...px, dev };
      ok(tema + ': dietro la testata il rosso quasi non si vede (scarto ' + dev + ' ≤ 14)', dev <= 14);
      await ctx.close();
    }
    ok('nessun errore', errors.length === 0);
  } finally { await b.close(); }
  console.log(JSON.stringify(dett)); console.log(JSON.stringify(r, null, 1)); const fail = Object.entries(r).filter(([, v]) => !v);
  console.log(fail.length ? 'TESTATA: FALLITO ' + fail.map(x => x[0]).join(', ') : 'TESTATA: OK'); process.exit(fail.length ? 1 : 0);
})();
