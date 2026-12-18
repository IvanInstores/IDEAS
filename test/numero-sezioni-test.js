// Collaudo «numero delle sezioni di Da fare»: il conteggio accanto al titolo di ogni sezione sta in una pastiglia leggibile (contrasto ≥ 4,5:1, chiaro e scuro),
// «Da riprendere ora» lo ha rosso come il titolo, e il titolo letto dai lettori di schermo è «Da riprendere ora, 1» (non «Da riprendere ora1»).
// Telefono simulato (iPhone 13, 390 px), nessun cloud.
// Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/numero-sezioni-test.js
const { chromium, devices } = require('playwright'); const BASE = process.env.BASE || 'http://localhost:8765/';
(async () => {
  const b = await chromium.launch(), r = {}, ok = (k, v) => { r[k] = !!v; }, errors = [], dett = {};
  const w = ms => new Promise(res => setTimeout(res, ms));
  try {
    for (const tema of ['light', 'dark']) {
      const ctx = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block', colorScheme: tema }), p = await ctx.newPage();
      p.on('pageerror', e => errors.push(e.message));
      await p.goto(BASE); await p.waitForFunction(() => window.Sync && Sync.cfg && typeof DB !== 'undefined');
      await p.evaluate(async () => {
        for (const x of await DB.all('ideas')) await DB.del('ideas', x.id);
        const t = Date.now(), mk = (id, extra) => DB.put('ideas', normalizeIdea({ id, title: 'Idea ' + id, text: 'x', catId: null, createdAt: t - 36e5, updatedAt: t, blocks: [], status: 'nuova', ...extra }));
        await mk('A', { remindAt: t - 6e4 }); await mk('B', { remindAt: t + 864e5, status: 'corso' }); await mk('C', { status: 'corso' }); await mk('D', { status: 'corso' }); await mk('E', { status: 'valutazione' });
      });
      await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S.ideas.length === 5); await w(600);
      await p.evaluate(() => document.getElementById('btnTodo').click()); await w(1000);
      const m = await p.evaluate(() => {
        const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
        const px = (...st) => { cx.clearRect(0, 0, 1, 1); for (const c of st) { cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); } return [...cx.getImageData(0, 0, 1, 1).data].slice(0, 3); };
        const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
        const rapp = (a, b) => { const x = lum(a), y = lum(b); return Math.round((Math.max(x, y) + .05) / (Math.min(x, y) + .05) * 100) / 100; };
        const carta = getComputedStyle(document.body).backgroundColor;
        return [...document.querySelectorAll('#todoBody .todo-sec')].map(sec => {
          const h = sec.querySelector('h3'), n = h.querySelector('.n'), cs = getComputedStyle(n);
          const fondo = px(carta, cs.backgroundColor);
          return { titolo: h.childNodes[1].textContent, n: n.textContent, colore: cs.color, contrasto: rapp(px(cs.color), fondo), nome: [...h.childNodes].filter(x => !x.tagName || x.tagName !== 'I').map(x => x.textContent).join('').trim(), due: sec.classList.contains('due'), tcol: getComputedStyle(h).color };
        });
      });
      dett[tema] = m;
      ok(tema + ': quattro sezioni con il numero', m.length === 4 && m.every(x => /^\d+$/.test(x.n)));
      ok(tema + ': numero leggibile (contrasto ≥ 4,5)', m.every(x => x.contrasto >= 4.5));
      ok(tema + ': «Da riprendere ora» ha il numero dello stesso colore del titolo', m.filter(x => x.due).every(x => x.colore === x.tcol));
      ok(tema + ': nome per i lettori «Da riprendere ora, 1»', m.some(x => x.nome === 'Da riprendere ora, 1'));
      await ctx.close();
    }
    ok('nessun errore', errors.length === 0);
  } finally { await b.close(); }
  console.log(JSON.stringify(dett)); console.log(JSON.stringify(r, null, 1)); const fail = Object.entries(r).filter(([, v]) => !v);
  console.log(fail.length ? 'NUMERO-SEZIONI: FALLITO ' + fail.map(x => x[0]).join(', ') : 'NUMERO-SEZIONI: OK'); process.exit(fail.length ? 1 : 0);
})();
