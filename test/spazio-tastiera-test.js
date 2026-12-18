// Collaudo «editor: più spazio per scrivere con la tastiera aperta» (Android come il telefono dell'utente: la pagina si accorcia).
// Pillole su una riga sola nell'ordine Categoria, Promemoria, Stato (scorre di lato, sfuma se c'è altro, non allarga la pagina); pillole larghe quanto
// la voce scelta; con la tastiera aperta barra Detta/Audio/… più bassa con le scritte nascoste a vista ma lette (nome accessibile) e zone ≥ 44 px;
// tastiera chiusa: scritte di nuovo visibili. Spazio per scrivere ≥ 190 px (con la v44: ~124). Telefono simulato 384×780 → 384×444.
// Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/spazio-tastiera-test.js
const { chromium } = require('playwright'); const BASE = process.env.BASE || 'http://localhost:8765/';
const S25 = { viewport: { width: 384, height: 780 }, deviceScaleFactor: 2.4, isMobile: true, hasTouch: true, serviceWorkers: 'block', userAgent: 'Mozilla/5.0 (Linux; Android 15; SM-S931B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36' };
(async () => {
  const b = await chromium.launch(), r = {}, ok = (k, v) => { r[k] = !!v; }, errors = [], dett = {};
  const w = ms => new Promise(res => setTimeout(res, ms));
  try {
    const ctx = await b.newContext(S25), p = await ctx.newPage();
    p.on('pageerror', e => errors.push(e.message));
    await p.goto(BASE); await p.waitForFunction(() => window.Sync && Sync.cfg && typeof DB !== 'undefined');
    await p.evaluate(async () => {
      for (const x of await DB.all('ideas')) await DB.del('ideas', x.id); for (const x of await DB.all('cats')) await DB.del('cats', x.id);
      const t = Date.now();
      await DB.putMany('cats', [{ id: 'c1', name: 'Negozi', color: '#4C7BD9', parentId: null, createdAt: t }, { id: 'c2', name: 'Categoria con un nome davvero molto lungo', color: '#A14CD9', parentId: null, createdAt: t }]);
      await DB.put('ideas', normalizeIdea({ id: 'R', title: 'Con promemoria', text: 'x', catId: 'c1', status: 'valutazione', createdAt: t - 1e3, updatedAt: t, remindAt: t + 36e5, blocks: [] }));
    });
    await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S.ideas.length === 1); await w(600);
    const m = () => p.evaluate(() => { const row = $('#composer .meta-row'), kids = [...row.children].filter(k => !k.hidden).map(k => k.id || k.querySelector('select')?.id), bar = $('#composer .toolbar').getBoundingClientRect(), ta = $('#cmpText').getBoundingClientRect(), d = $('#tDictate');
      return { kids, rigaH: Math.round(row.getBoundingClientRect().height), more: row.classList.contains('more-r'), kb: document.documentElement.classList.contains('kb-open'), barraH: Math.round(bar.height), spazio: Math.round(bar.top - ta.top), toolH: Math.round(d.getBoundingClientRect().height), scritta: d.querySelector('span').getBoundingClientRect().width, cat: Math.round($('#cmpCat').getBoundingClientRect().width), remVis: $('#cmpRemind').getBoundingClientRect().right <= innerWidth, pagina: document.documentElement.scrollWidth }; });
    await p.evaluate(() => openComposer(S.ideas[0])); await w(900);
    let a = await m(); dett.chiusa = a;
    ok('1 pillole su una riga sola, ordine Categoria, Promemoria, Stato', a.rigaH < 70 && a.kids.join() === 'cmpCat,cmpRemind,cmpStatus');
    ok('2 promemoria in vista, la pagina non si allarga, sfuma a destra se c\'è altro', a.remVis && a.pagina <= 384 && a.more);
    ok('3 categoria larga quanto la voce scelta (non quanto la più lunga)', a.cat < 160);
    ok('4 tastiera chiusa: barra con le scritte', !a.kb && a.scritta > 10 && a.barraH >= 70);
    await p.click('#cmpText'); await p.setViewportSize({ width: 384, height: 444 }); await w(500);
    a = await m(); dett.aperta = a;
    ok('5 tastiera aperta: barra più bassa, scritte nascoste a vista', a.kb && a.barraH <= 56 && a.scritta <= 1);
    ok('6 i pulsanti restano alti ≥ 44 px e hanno ancora il nome («Detta»)', a.toolH >= 44 && await p.evaluate(() => document.querySelector('#tDictate').textContent.trim() === 'Detta'));
    ok('7 spazio per scrivere ≥ 190 px', a.spazio >= 190);
    await p.setViewportSize({ width: 384, height: 780 }); await w(500); a = await m();
    ok('8 tastiera richiusa: scritte di nuovo visibili', !a.kb && a.scritta > 10);
    await p.selectOption('#cmpCat', 'c2'); await w(200); const largo = await p.evaluate(() => $('#cmpCat').getBoundingClientRect().width);
    ok('9 scegliendo una categoria lunga la pillola si allarga', largo > a.cat + 40);
    await p.evaluate(() => closeSheet('composer')); await w(400);
    await p.evaluate(() => document.querySelector('#fab').click()); await w(900); a = await m(); dett.nuova = a;
    ok('10 idea nuova: Categoria e Promemoria in vista sulla stessa riga', a.rigaH < 70 && a.remVis);
    ok('11 nessun errore', errors.length === 0);
    await ctx.close();
  } finally { await b.close(); }
  console.log(JSON.stringify(dett)); console.log(JSON.stringify(r, null, 1)); const fail = Object.entries(r).filter(([, v]) => !v);
  console.log(fail.length ? 'SPAZIO-TASTIERA: FALLITO ' + fail.map(x => x[0]).join(', ') : 'SPAZIO-TASTIERA: OK'); process.exit(fail.length ? 1 : 0);
})();
