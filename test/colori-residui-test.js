// Collaudo «colori rimasti di prima» (17/12/2026, dall'analisi del passo 2): ombre, disegno, registrazione e categorie di esempio
// usano la palette campione; nessun colore della palette vecchia rimasto nel foglio di stile.
// Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/colori-residui-test.js
const { chromium, devices } = require('playwright'); const fs = require('fs'); const BASE = process.env.BASE || 'http://localhost:8765/';
const PALETTE = ['#2F4B6E', '#3A8DC0', '#8DB0CC', '#1F7A85', '#4A7A50', '#A3BE8C', '#6E6A3A', '#C9A24B', '#BF6448', '#6B4636', '#8C3041', '#CF8A97', '#80508A', '#8480BE', '#A79B8E', '#FFFFFF'];
const hex = s => '#' + (s.match(/\d+/g) || []).slice(0, 3).map(n => (+n).toString(16).padStart(2, '0')).join('').toUpperCase();
(async () => {
  const b = await chromium.launch(), r = {}, ok = (k, v) => { r[k] = !!v; }, errors = [];
  const css = fs.readFileSync(__dirname + '/../styles.css', 'utf8'), app = fs.readFileSync(__dirname + '/../app.js', 'utf8'), sw = fs.readFileSync(__dirname + '/../sw.js', 'utf8');
  ok('1 nel foglio di stile non resta nessun colore della palette di prima (#18233F, rgba 24,35,63 / 238,93,108 / 234,238,244)', !/#18233F|rgba\(24,\s*35,\s*63|rgba\(238,\s*93,\s*108|rgba\(234,\s*238,\s*244/i.test(css));
  const dc = /const DRAW_COLORS = \[([^\]]*)\]/.exec(app)[1].match(/#[0-9A-Fa-f]{6}/g).map(x => x.toUpperCase());
  ok('2 i 7 colori del disegno sono della palette campione (l\'ultimo, bianco, è la gomma)', dc.length === 7 && dc.every(c => PALETTE.includes(c)) && dc[6] === '#FFFFFF' && /color: '#2F4B6E'/.test(app));
  const ctx = await b.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block', colorScheme: 'light' }), p = await ctx.newPage();
  p.on('pageerror', e => errors.push(e.message));
  await p.goto(BASE); await p.waitForFunction(() => window.Sync && Sync.cfg && typeof S !== 'undefined' && S.cats.length > 0); await p.waitForTimeout(600);
  const cats = await p.evaluate(() => S.cats.map(c => c.color.toUpperCase()));
  ok('3 le categorie di esempio di un\'app nuova usano colori della palette (' + cats.join(' ') + ')', cats.length >= 5 && cats.every(c => PALETTE.includes(c)));
  const sh = await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--shadow'));
  ok('4 l\'ombra delle schede è blu notte (47,75,110), non il blu di prima', /47,\s*75,\s*110/.test(sh) && !/24,\s*35,\s*63/.test(sh));
  await p.evaluate(() => openDraw()); await p.waitForTimeout(500);
  const dis = await p.evaluate(() => ({ sw: [...document.querySelectorAll('#swatches .sw')].map(x => x.dataset.c.toUpperCase()), btn: getComputedStyle(document.querySelector('.draw-top .btn.primary')).backgroundColor,
    bar: getComputedStyle(document.querySelector('.draw-bottom')).backgroundColor }));
  ok('5 nel disegno i pallini sono quelli della palette e il pulsante è blu notte (' + hex(dis.btn) + ')', JSON.stringify(dis.sw) === JSON.stringify(dc) && hex(dis.btn) === '#2F4B6E');
  ok('6 la barra in basso del disegno ha il fondo della carta nuova (237,242,246)', /237,\s*242,\s*246/.test(dis.bar));
  ok('7 versione della cache almeno 42', +/idee-v(\d+)/.exec(sw)[1] >= 42);
  ok('8 nessun errore nella pagina', !errors.length);
  await b.close();
  for (const [k, v] of Object.entries(r)) console.log((v ? 'OK  ' : 'KO  ') + k);
  if (errors.length) console.log(errors.slice(0, 3));
  console.log(Object.values(r).every(Boolean) ? 'COLORI RESIDUI: OK' : 'COLORI RESIDUI: ERRORE'); process.exit(Object.values(r).every(Boolean) ? 0 : 1);
})();
