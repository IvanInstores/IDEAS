// Collaudo «testi lunghi»: un link incollato o una categoria lunga non devono allargare la pagina. Telefono simulato, nessun cloud.
// Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/testi-lunghi-test.js
const { chromium, devices } = require('playwright'); const BASE = process.env.BASE || 'http://localhost:8765/';
(async () => {
  const b = await chromium.launch(), r = {}, ok = (k, v) => { r[k] = v; };
  const ctx = await b.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block' }), p = await ctx.newPage();
  const errors = []; p.on('pageerror', e => errors.push(e.message));
  await p.goto(BASE); await p.waitForFunction(() => window.Sync && Sync.cfg);
  await p.evaluate(async () => {
    for (const k of await DB.all('cats')) await DB.del('cats', k.id); for (const k of await DB.all('ideas')) await DB.del('ideas', k.id);
    const t = Date.now() - 36e5;
    await DB.putMany('cats', [{ id: 'c1', name: 'Organizzazione', color: '#E9A21B', parentId: null, createdAt: t },
      { id: 'c2', name: 'Apertura nuovo punto vendita', color: '#E9A21B', parentId: 'c1', createdAt: t },
      { id: 'c3', name: 'Allestimento vetrine e luci', color: '#E9A21B', parentId: 'c2', createdAt: t }]);
    await DB.put('ideas', normalizeIdea({ id: 'L1', title: 'Fornitore nuovo', text: 'https://www.esempio-fornitore-maniglie.it/catalogo/maniglie-ad-incasso-nero-opaco-lunghezza-320mm?utm_source=whatsapp&utm_medium=chat', catId: 'c1', createdAt: t, updatedAt: t, blocks: [], status: 'nuova' }));
    await DB.put('ideas', normalizeIdea({ id: 'L2', title: 'Organizzazione›Negozi›Apertura›nuovo›punto›vendita›Allestimento', text: 'Breve.', catId: 'c3', createdAt: t - 1000, updatedAt: t - 1000, blocks: [], status: 'valutazione' }));
  });
  await p.reload(); await p.waitForFunction(() => S.ideas.length === 2); await p.waitForTimeout(500);
  const fits = () => p.evaluate(() => document.documentElement.scrollWidth <= screen.width + 1);
  const inView = sel => p.evaluate(s => { const rc = $(s).getBoundingClientRect(); return rc.right <= screen.width + 1 && rc.left >= -1; }, sel);
  ok('1 home: la pagina non si allarga con un link e una categoria lunghi', await fits());
  ok('2 home: il pulsante «Nuova idea» resta dentro lo schermo', await inView('#fab'));
  ok('3 home: gli stati delle card restano dentro lo schermo', await p.evaluate(() => [...document.querySelectorAll('.idea .sbadge')].every(e => e.getBoundingClientRect().right <= screen.width + 1)));
  await p.tap('.idea[data-id="L1"]'); await p.waitForTimeout(500);
  ok('4 dettaglio: il link va a capo, la pagina non si allarga', await fits() && await inView('.det-text'));
  await p.evaluate(() => closeSheet('detail')); await p.waitForTimeout(300);
  await p.tap('.idea[data-id="L2"]'); await p.waitForTimeout(500);
  ok('5 dettaglio: un titolo senza spazi va a capo', await fits() && await inView('.det-title'));
  ok('6 nessun errore nella pagina', errors.length === 0);
  console.log(JSON.stringify(r, null, 1)); if (errors.length) console.log('Errori:', errors);
  const all = Object.values(r).every(Boolean); console.log(all ? 'TESTI LUNGHI: OK' : 'TESTI LUNGHI: ERRORI');
  await b.close(); process.exit(all ? 0 : 1);
})();
