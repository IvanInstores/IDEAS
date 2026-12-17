// Collaudo «zone da toccare e numerini»: su telefono stretto (iPhone 13, 390 px) ogni pulsante, filtro, selettore e chip di Home, «Da fare»,
// Dettaglio ed editor è alto almeno 44 px; i numerini dei filtri di «Da fare» hanno contrasto ≥ 4,5:1 (chiaro e scuro, filtro spento e acceso).
// Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/zone-tocco-test.js
const { chromium, devices } = require('playwright'); const BASE = process.env.BASE || 'http://localhost:8765/';
(async () => {
  const b = await chromium.launch(), r = {}, ok = (k, v) => { r[k] = !!v; }, errors = [], dett = {};
  const w = ms => new Promise(res => setTimeout(res, ms));
  async function apri(scuro) {
    const ctx = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block', colorScheme: scuro ? 'dark' : 'light' }), p = await ctx.newPage();
    p.on('pageerror', e => errors.push(e.message));
    await p.goto(BASE); await p.waitForFunction(() => window.Sync && Sync.cfg && typeof DB !== 'undefined');
    await p.evaluate(async () => {
      for (const k of await DB.all('ideas')) await DB.del('ideas', k.id);
      const t = Date.now(), cat = S.cats[0]?.id || null;
      await DB.put('ideas', normalizeIdea({ id: 'Z1', title: 'Idea con promemoria', text: 'Testo breve', catId: cat, createdAt: t - 36e5, updatedAt: t, blocks: [], status: 'corso', remindAt: t - 6e4 }));
      await DB.put('ideas', normalizeIdea({ id: 'Z2', title: 'Altra idea', text: 'Testo', catId: cat, createdAt: t - 72e5, updatedAt: t, blocks: [], status: 'nuova', remindAt: t + 864e5 }));
    });
    await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S.ideas.length === 2); await w(600);
    return { ctx, p };
  }
  const piccoli = p => p.evaluate(() => {
    const vis = e => { const q = e.getBoundingClientRect(); return q.width > 0 && q.height > 0 && getComputedStyle(e).visibility !== 'hidden' && e.offsetParent !== null; };
    const aperto = [...document.querySelectorAll('.sheet:not([hidden])')].pop() || document;
    return [...aperto.querySelectorAll('button,a,[role=button],select,.chip')].filter(vis).map(e => ({ t: (e.getAttribute('aria-label') || e.textContent || e.id).trim().slice(0, 20), h: Math.round(e.getBoundingClientRect().height) })).filter(x => x.h < 44);
  });
  try {
    const { ctx, p } = await apri(false);
    ok('Home: tutto ≥ 44 px', (dett.home = await piccoli(p)).length === 0);
    await p.tap('.idea[data-id="Z1"]'); await w(700);
    ok('Dettaglio: tutto ≥ 44 px', (dett.dettaglio = await piccoli(p)).length === 0);
    await p.evaluate(() => document.querySelectorAll('.sheet:not([hidden])').forEach(s => s.id && closeSheet(s.id))); await w(300);
    await p.tap('#btnTodo'); await w(700);
    ok('«Da fare»: tutto ≥ 44 px', (dett.dafare = await piccoli(p)).length === 0);
    await p.evaluate(() => document.querySelectorAll('.sheet:not([hidden])').forEach(s => s.id && closeSheet(s.id))); await w(300);
    await p.tap('#fab'); await w(700);
    ok('Editor: tutto ≥ 44 px', (dett.editor = await piccoli(p)).length === 0);
    await ctx.close();
    for (const scuro of [false, true]) {
      const { ctx: c2, p: p2 } = await apri(scuro);
      await p2.tap('#btnTodo'); await w(700);
      const cr = await p2.evaluate(() => {
        const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
        const px = (...st) => { cx.clearRect(0, 0, 1, 1); for (const c of st) { cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); } return [...cx.getImageData(0, 0, 1, 1).data].slice(0, 3); };
        const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
        const rapp = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
        const out = [];
        for (const chip of document.querySelectorAll('.todo-chips .chip')) {
          const n = chip.querySelector('b'); if (!n) continue;
          const cs = getComputedStyle(n), cc = getComputedStyle(chip), op = +cs.opacity;
          const [r, g, b] = px(cs.color);
          const fondo = px(cc.backgroundColor);
          out.push(Math.round(rapp(px(cc.backgroundColor, `rgba(${r},${g},${b},${op})`), fondo) * 100) / 100);
        }
        return out;
      });
      dett['numerini' + (scuro ? ' scuro' : ' chiaro')] = cr;
      ok('numerini ' + (scuro ? 'scuro' : 'chiaro') + ': contrasto ≥ 4,5', cr.length > 0 && cr.every(v => v >= 4.5));
      await c2.close();
    }
    ok('nessun errore', errors.length === 0);
  } finally { await b.close(); }
  console.log(JSON.stringify(dett)); console.log(JSON.stringify(r, null, 1)); const fail = Object.entries(r).filter(([, v]) => !v);
  console.log(fail.length ? 'ZONE-TOCCO: FALLITO ' + fail.map(x => x[0]).join(', ') : 'ZONE-TOCCO: OK'); process.exit(fail.length ? 1 : 0);
})();
