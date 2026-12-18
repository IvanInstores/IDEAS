// Collaudo «editor: bordeaux solo per il promemoria scaduto»: nella pillola del promemoria dell'editor un promemoria futuro (singolo o ripetuto)
// è in inchiostro con bordo ≥ 3:1 (chiaro e scuro), uno scaduto è bordeaux con la campanella che suona (come nelle card); senza promemoria resta «Promemoria».
// Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/promemoria-editor-test.js
const { chromium, devices } = require('playwright'); const BASE = process.env.BASE || 'http://localhost:8765/';
const lum = c => { const [r, g, b] = c.match(/[\d.]+/g).slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
(async () => {
  const b = await chromium.launch(), r = {}, ok = (k, v) => { r[k] = !!v; }, errors = [], dett = {};
  const w = ms => new Promise(res => setTimeout(res, ms));
  try {
    for (const scuro of [false, true]) {
      const tema = scuro ? 'scuro' : 'chiaro';
      const ctx = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block', colorScheme: scuro ? 'dark' : 'light' }), p = await ctx.newPage();
      p.on('pageerror', e => errors.push(e.message));
      await p.goto(BASE); await p.waitForFunction(() => window.Sync && Sync.cfg && typeof DB !== 'undefined');
      await p.evaluate(async () => {
        for (const x of await DB.all('ideas')) await DB.del('ideas', x.id);
        const t = Date.now(), mk = (id, extra) => DB.put('ideas', normalizeIdea({ id, title: id, text: 'x', catId: null, createdAt: t - 1e3, updatedAt: t, blocks: [], status: 'corso', ...extra }));
        await mk('F', { remindAt: t + 2 * 864e5 }); await mk('R', { remindAt: t + 3 * 36e5, remindRepeat: 'weekly' }); await mk('S', { remindAt: t - 36e5 }); await mk('N', {});
      });
      await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S.ideas.length === 4); await w(500);
      const pill = async id => { await p.evaluate(id => { closeSheet('composer'); openComposer(S.ideas.find(i => i.id === id)); }, id); await w(600);
        return p.evaluate(() => { const e = $('#cmpRemind'), cs = getComputedStyle(e); return { cls: e.className, icona: e.querySelector('[data-lucide], svg')?.getAttribute('data-lucide') || e.querySelector('svg')?.getAttribute('class') || '', testo: e.textContent, colore: cs.color, bordo: cs.borderTopColor, carta: getComputedStyle(document.body).backgroundColor, coral: getComputedStyle(document.documentElement).getPropertyValue('--coral').trim() }; }); };
      const coralRgb = await p.evaluate(() => { const d = document.createElement('div'); d.style.color = 'var(--coral)'; document.body.append(d); const c = getComputedStyle(d).color; d.remove(); return c; });
      const F = await pill('F'), R = await pill('R'), Sc = await pill('S'), N = await pill('N'); dett[tema] = { F, Sc };
      ok(`1 ${tema}: promemoria futuro non bordeaux, bordo ≥ 3:1`, F.colore !== coralRgb && F.bordo !== coralRgb && cr(F.bordo, F.carta) >= 3 && !/\bdue\b/.test(F.cls));
      ok(`2 ${tema}: promemoria ripetuto futuro non bordeaux`, R.colore !== coralRgb && /repeat/.test(R.icona));
      ok(`3 ${tema}: promemoria scaduto bordeaux con la campanella che suona`, Sc.colore === coralRgb && Sc.bordo === coralRgb && /\bdue\b/.test(Sc.cls) && /bell-ring/.test(Sc.icona));
      ok(`4 ${tema}: senza promemoria resta «Promemoria»`, N.testo.trim() === 'Promemoria' && !/\bset\b/.test(N.cls));
      await ctx.close();
    }
    ok('5 nessun errore', errors.length === 0);
  } finally { await b.close(); }
  console.log(JSON.stringify(dett).slice(0, 600)); console.log(JSON.stringify(r, null, 1)); const fail = Object.entries(r).filter(([, v]) => !v);
  console.log(fail.length ? 'PROMEMORIA-EDITOR: FALLITO ' + fail.map(x => x[0]).join(', ') : 'PROMEMORIA-EDITOR: OK'); process.exit(fail.length ? 1 : 0);
})();
