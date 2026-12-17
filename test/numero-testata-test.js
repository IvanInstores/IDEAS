// Collaudo «numero accanto a Idee»: conta tutte le idee (anche con un filtro acceso), ha un nome per i lettori di schermo («N idee in tutto»,
// singolare con una sola), sparisce senza idee. Telefono simulato (iPhone 13), nessun cloud.
// Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/numero-testata-test.js
const { chromium, devices } = require('playwright'); const BASE = process.env.BASE || 'http://localhost:8765/';
(async () => {
  const b = await chromium.launch(), r = {}, ok = (k, v) => { r[k] = !!v; }, errors = [], dett = {};
  const w = ms => new Promise(res => setTimeout(res, ms));
  try {
    const ctx = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' }), p = await ctx.newPage();
    p.on('pageerror', e => errors.push(e.message));
    await p.goto(BASE); await p.waitForFunction(() => window.Sync && Sync.cfg && typeof DB !== 'undefined');
    const metti = n => p.evaluate(async n => {
      for (const k of await DB.all('ideas')) await DB.del('ideas', k.id);
      const t = Date.now(), cat = S.cats[0]?.id || null;
      for (let k = 0; k < n; k++) await DB.put('ideas', normalizeIdea({ id: 'N' + k, title: 'Idea ' + k, text: 'x', catId: k ? null : cat, createdAt: t - k * 6e4, updatedAt: t, blocks: [], status: 'nuova' }));
    }, n);
    const leggi = () => p.evaluate(() => { const c = document.getElementById('count'); return { t: c.textContent, role: c.getAttribute('role'), label: c.getAttribute('aria-label'), title: c.title }; });
    await metti(3); await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S.ideas.length === 3); await w(500);
    dett.tre = await leggi();
    ok('3 idee: numero 3 e nome «3 idee in tutto»', dett.tre.t === '3' && dett.tre.label === '3 idee in tutto' && dett.tre.title === '3 idee in tutto' && dett.tre.role === 'img');
    ok('esposto ai lettori di schermo (immagine con nome)', await p.getByRole('img', { name: '3 idee in tutto' }).count() === 1);
    const primaCat = await p.evaluate(() => S.cats[0]?.id);
    await p.evaluate(id => { S.filter = id; renderList(); }, primaCat); await w(300);
    dett.filtro = await leggi();
    ok('con un filtro acceso il numero resta il totale (3)', dett.filtro.t === '3' && dett.filtro.label === '3 idee in tutto');
    await metti(1); await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S.ideas.length === 1); await w(500);
    dett.una = await leggi();
    ok('1 idea: «1 idea in tutto» (singolare)', dett.una.label === '1 idea in tutto');
    await metti(0); await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined'); await w(500);
    dett.zero = await leggi();
    ok('0 idee: niente numero, niente nome', dett.zero.t === '' && dett.zero.role === null && dett.zero.label === null);
    ok('nessun errore', errors.length === 0);
    await ctx.close();
  } finally { await b.close(); }
  console.log(JSON.stringify(dett)); console.log(JSON.stringify(r, null, 1)); const fail = Object.entries(r).filter(([, v]) => !v);
  console.log(fail.length ? 'NUMERO-TESTATA: FALLITO ' + fail.map(x => x[0]).join(', ') : 'NUMERO-TESTATA: OK'); process.exit(fail.length ? 1 : 0);
})();
