// Collaudo «sfumatura dei filtri»: la riga dei filtri (Home e «Da fare») che scorre sfuma sul bordo destro finché c'è altro da vedere
// (classe more-r con maschera), non sfuma a fine corsa né quando tutto sta, ed è ancora toccabile. Telefono simulato (iPhone 13, 390 px), nessun cloud.
// Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/sfumatura-filtri-test.js
const { chromium, devices } = require('playwright'); const BASE = process.env.BASE || 'http://localhost:8765/';
(async () => {
  const b = await chromium.launch(), r = {}, ok = (k, v) => { r[k] = !!v; }, errors = [], dett = {};
  const w = ms => new Promise(res => setTimeout(res, ms));
  try {
    const ctx = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' }), p = await ctx.newPage();
    p.on('pageerror', e => errors.push(e.message));
    await p.goto(BASE); await p.waitForFunction(() => window.Sync && Sync.cfg && typeof DB !== 'undefined');
    const prepara = (ncat) => p.evaluate(async ncat => {
      for (const x of await DB.all('ideas')) await DB.del('ideas', x.id);
      for (const x of await DB.all('cats')) await DB.del('cats', x.id);
      const t = Date.now(), cats = [];
      for (let k = 0; k < ncat; k++) cats.push({ id: 'c' + k, name: ncat > 3 ? 'Categoria numero ' + k : 'C' + k, color: '#4C7BD9', parentId: null, createdAt: t });
      await DB.putMany('cats', cats);
      for (let k = 0; k < Math.max(ncat, 1); k++) await DB.put('ideas', normalizeIdea({ id: 'I' + k, title: 'Idea ' + k, text: 'x', catId: ncat ? 'c' + k : null, createdAt: t - k * 6e4, updatedAt: t, blocks: [], status: 'corso', remindAt: t - 6e4 }));
      try { localStorage.setItem('idee-seeded', '1'); } catch {}
    }, ncat);
    const stato = sel => p.evaluate(sel => { const e = document.querySelector(sel); const m = getComputedStyle(e).maskImage || getComputedStyle(e).webkitMaskImage; return { more: e.classList.contains('more-r'), maschera: /gradient/.test(m) && /\d+px/.test(m), tocca: e.scrollWidth > e.clientWidth }; }, sel);
    // molte categorie: la riga scorre
    await prepara(7); await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S.ideas.length === 7); await w(700);
    dett.home0 = await stato('#chips');
    ok('Home, in partenza: sfuma a destra (c\'è altro)', dett.home0.tocca && dett.home0.more && dett.home0.maschera);
    await p.evaluate(() => { const e = document.getElementById('chips'); e.scrollLeft = 99999; }); await w(400);
    dett.home1 = await stato('#chips');
    ok('Home, a fine corsa: niente sfumatura', !dett.home1.more);
    await p.evaluate(() => document.getElementById('btnTodo').click()); await w(1000);
    dett.todo0 = await stato('#todoChips');
    ok('«Da fare», in partenza: sfuma a destra', dett.todo0.tocca && dett.todo0.more && dett.todo0.maschera);
    await p.evaluate(() => { const e = document.getElementById('todoChips'); e.scrollLeft = 99999; }); await w(400);
    dett.todo1 = await stato('#todoChips');
    ok('«Da fare», a fine corsa: niente sfumatura', !dett.todo1.more);
    await p.evaluate(() => { const e = document.getElementById('todoChips'); e.scrollLeft = 0; }); await w(300);
    ok('«Da fare», tornando all\'inizio: la sfumatura torna', (await stato('#todoChips')).more);
    const tocco = await p.evaluate(() => { const c = document.querySelector('#todoChips .chip:not(.on)'); const q = c.getBoundingClientRect(); const e = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return c === e || c.contains(e); });
    ok('«Da fare»: i chip si toccano ancora', tocco);
    // nessuna categoria: niente scorrimento, niente sfumatura
    await p.evaluate(() => document.getElementById('todoBack')?.click()); await p.evaluate(() => closeSheet('todo')); await w(400);
    await prepara(0); await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S.ideas.length === 1); await w(700);
    dett.poche = await stato('#chips');
    ok('nessuna categoria: niente scorrimento e niente sfumatura', !dett.poche.tocca && !dett.poche.more);
    ok('nessun errore', errors.length === 0);
    await ctx.close();
  } finally { await b.close(); }
  console.log(JSON.stringify(dett)); console.log(JSON.stringify(r, null, 1)); const fail = Object.entries(r).filter(([, v]) => !v);
  console.log(fail.length ? 'SFUMATURA-FILTRI: FALLITO ' + fail.map(x => x[0]).join(', ') : 'SFUMATURA-FILTRI: OK'); process.exit(fail.length ? 1 : 0);
})();
