// Collaudo «dado fatto con Blender» (17/12/2026): le sei facce del cubo sono immagini (icons/dado-*.webp) che si caricano, hanno il giusto
// peso e dentro c'è ocra e blu notte; niente più icone disegnate dentro il cubo; le immagini sono nel «guscio» di sw.js (aperture senza rete);
// versione della cache almeno 41.
// Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/dado-test.js
const { chromium, devices } = require('playwright'); const fs = require('fs'); const BASE = process.env.BASE || 'http://localhost:8765/';
const FACCE = { 'f-front': 'davanti', 'f-back': 'dietro', 'f-right': 'destra', 'f-left': 'sinistra', 'f-top': 'sopra', 'f-bottom': 'sotto' };
(async () => {
  const b = await chromium.launch(), r = {}, ok = (k, v) => { r[k] = !!v; }, errors = [];
  const ctx = await b.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block' }), p = await ctx.newPage();
  p.on('pageerror', e => errors.push(e.message)); const richieste = {};
  p.on('response', x => { if (/dado-/.test(x.url())) richieste[x.url().split('/').pop()] = x.status(); });
  await p.goto(BASE); await p.waitForFunction(() => window.Sync && Sync.cfg && typeof S !== 'undefined'); await p.waitForTimeout(1200);
  const dati = await p.evaluate(async (FACCE) => {
    const out = {};
    for (const [cl, nome] of Object.entries(FACCE)) {
      const e = document.querySelector('.cube .' + cl), cs = getComputedStyle(e), m = /url\("?([^")]+)"?\)/.exec(cs.backgroundImage);
      const o = { url: m ? m[1] : null, figli: e.children.length, testo: e.textContent.trim() };
      if (o.url) {
        const img = new Image(); img.src = o.url; try { await img.decode(); } catch (x) { o.errore = String(x); }
        o.w = img.naturalWidth; o.h = img.naturalHeight;
        if (o.w) { const c = document.createElement('canvas'); c.width = o.w; c.height = o.h; const g = c.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, o.w, o.h).data;
          let blu = 0, ocra = 0, trasp = 0; for (let i = 0; i < d.length; i += 4) { const [R, G, B, A] = [d[i], d[i + 1], d[i + 2], d[i + 3]]; if (A < 40) trasp++; else if (B > R && B > 60 && R < 120) blu++; else if (R > 150 && G > 110 && B < 130) ocra++; }
          o.blu = blu; o.ocra = ocra; o.trasp = trasp; o.tot = o.w * o.h; }
      }
      out[nome] = o;
    }
    return out;
  }, FACCE);
  const nomi = Object.values(FACCE);
  ok('1 ogni faccia del cubo ha la sua immagine icons/dado-<nome>.webp', nomi.every(n => dati[n].url && dati[n].url.endsWith(`icons/dado-${n}.webp`)));
  ok('2 le sei immagini si caricano (200) e sono 192×192', nomi.every(n => dati[n].w === 192 && dati[n].h === 192 && richieste[`dado-${n}.webp`] === 200));
  ok('3 dentro ogni immagine c\'è il simbolo blu notte (almeno 1,5% dei punti) sull\'ocra (almeno 50%)', nomi.every(n => dati[n].blu > dati[n].tot * .015 && dati[n].ocra > dati[n].tot * .5));
  ok('4 le immagini pesano poco (ciascuna sotto 30 KB, insieme sotto 120 KB)', (() => { const t = nomi.map(n => fs.statSync(`${__dirname}/../icons/dado-${n}.webp`).size); return t.every(x => x < 30e3) && t.reduce((a, c) => a + c, 0) < 120e3; })());
  ok('5 niente icone disegnate dentro il cubo (facce senza figli né testo)', nomi.every(n => dati[n].figli === 0 && dati[n].testo === ''));
  const sw = fs.readFileSync(__dirname + '/../sw.js', 'utf8');
  ok('6 le sei immagini sono nel guscio di sw.js (l\'app si apre anche senza rete)', nomi.every(n => sw.includes(`'icons/dado-${n}.webp'`)));
  ok('7 versione della cache almeno 41', +/idee-v(\d+)/.exec(sw)[1] >= 41);
  ok('8 nessun errore nella pagina', !errors.length);
  await b.close();
  for (const [k, v] of Object.entries(r)) console.log((v ? 'OK  ' : 'KO  ') + k);
  if (errors.length) console.log(errors.slice(0, 3)); if (Object.values(r).some(x => !x)) console.log(JSON.stringify(dati).slice(0, 800));
  console.log(Object.values(r).every(Boolean) ? 'DADO: OK' : 'DADO: ERRORE'); process.exit(Object.values(r).every(Boolean) ? 0 : 1);
})();
