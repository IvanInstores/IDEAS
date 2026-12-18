// Collaudo «titolo della card a 3 righe»: un titolo scritto a mano lunghissimo occupa al massimo 3 righe (con i puntini), un titolo automatico da 90 caratteri
// si legge tutto (3 righe), un titolo corto resta di una riga; vale in Home e in «Da fare»; il testo resta intero nel Dettaglio. Telefono simulato (iPhone 13, 390 px).
// Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/titolo-card-test.js
const { chromium, devices } = require('playwright'); const BASE = process.env.BASE || 'http://localhost:8765/';
(async () => {
  const b = await chromium.launch(), r = {}, ok = (k, v) => { r[k] = !!v; }, errors = [], dett = {};
  const w = ms => new Promise(res => setTimeout(res, ms));
  try {
    const ctx = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' }), p = await ctx.newPage();
    p.on('pageerror', e => errors.push(e.message));
    await p.goto(BASE); await p.waitForFunction(() => window.Sync && Sync.cfg && typeof DB !== 'undefined');
    const LUNGO = 'Titolo scritto a mano molto lungo '.repeat(6).trim(), T90 = 'Richiamare il fornitore dei pensili per chiedere i nuovi tempi di consegna del lotto di gennaio';
    await p.evaluate(async ([LUNGO, T90]) => {
      for (const x of await DB.all('ideas')) await DB.del('ideas', x.id);
      const t = Date.now(), mk = (id, extra) => DB.put('ideas', normalizeIdea({ id, text: 'x', catId: null, createdAt: t - 1e3, updatedAt: t, blocks: [], status: 'corso', ...extra }));
      await mk('L', { title: LUNGO }); await mk('A', { title: '', text: T90 + '. Altro testo dopo.' }); await mk('C', { title: 'Corto' });
    }, [LUNGO, T90]);
    await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S.ideas.length === 3); await w(700);
    const righe = () => p.evaluate(() => Object.fromEntries([...document.querySelectorAll('.idea')].map(c => { const h = c.querySelector('h4'), lh = parseFloat(getComputedStyle(h).lineHeight); return [c.dataset.id, { righe: Math.round(h.getBoundingClientRect().height / lh), tagliato: h.scrollHeight > h.clientHeight + 1 }]; })));
    for (const dove of ['Home', 'Da fare']) {
      if (dove === 'Da fare') { await p.evaluate(() => document.getElementById('btnTodo').click()); await w(1000); }
      const m = await righe(); dett[dove] = m;
      ok(dove + ': titolo lunghissimo a 3 righe, tagliato con i puntini', m.L.righe === 3 && m.L.tagliato);
      ok(dove + ': titolo automatico da 90 caratteri letto tutto', m.A.righe <= 3 && !m.A.tagliato);
      ok(dove + ': titolo corto a una riga', m.C.righe === 1);
    }
    await p.evaluate(() => { closeSheet('todo'); }); await w(400);
    await p.evaluate(() => document.querySelector('.idea[data-id="L"]').click()); await w(900);
    ok('Dettaglio: il titolo è intero', await p.evaluate(L => document.querySelector('#detBody .det-title').textContent === L, LUNGO));
    ok('nessun errore', errors.length === 0);
    await ctx.close();
  } finally { await b.close(); }
  console.log(JSON.stringify(dett)); console.log(JSON.stringify(r, null, 1)); const fail = Object.entries(r).filter(([, v]) => !v);
  console.log(fail.length ? 'TITOLO-CARD: FALLITO ' + fail.map(x => x[0]).join(', ') : 'TITOLO-CARD: OK'); process.exit(fail.length ? 1 : 0);
})();
