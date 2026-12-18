// Collaudo «promemoria scaduto in alto nel Dettaglio»: se il promemoria è scaduto, «Visto / Rimanda» sta prima dello Stato (e sale sullo schermo);
// con promemoria futuro o assente l'ordine è quello di sempre (Stato, poi Promemoria); «Visto» e «Rimanda» funzionano; l'ordine con Tab segue.
// Telefono simulato (iPhone 13, 390 px), nessun cloud.
// Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/promemoria-scaduto-test.js
const { chromium, devices } = require('playwright'); const BASE = process.env.BASE || 'http://localhost:8765/';
(async () => {
  const b = await chromium.launch(), r = {}, ok = (k, v) => { r[k] = !!v; }, errors = [], dett = {};
  const w = ms => new Promise(res => setTimeout(res, ms));
  try {
    const ctx = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' }), p = await ctx.newPage();
    p.on('pageerror', e => errors.push(e.message));
    await p.goto(BASE); await p.waitForFunction(() => window.Sync && Sync.cfg && typeof DB !== 'undefined');
    await p.evaluate(async () => {
      for (const x of await DB.all('ideas')) await DB.del('ideas', x.id);
      const t = Date.now(), mk = (id, extra) => DB.put('ideas', normalizeIdea({ id, title: 'Idea ' + id, text: 'Testo breve di prova.', catId: null, createdAt: t - 36e5, updatedAt: t, blocks: [], status: 'nuova', ...extra }));
      await mk('D1', { remindAt: t - 6e4 });          // scaduto
      await mk('F1', { remindAt: t + 864e5 });        // futuro
      await mk('N1', {});                              // nessuno
      await mk('D2', { remindAt: t - 6e4 });          // scaduto (per Rimanda)
    });
    await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S.ideas.length === 4); await w(600);
    const apri = async id => { await p.evaluate(id => { document.querySelectorAll('.sheet:not([hidden])').forEach(s => s.id && closeSheet(s.id)); }, id); await w(300); await p.evaluate(id => document.querySelector(`.idea[data-id="${id}"]`).click(), id); await w(900); };
    const ordine = () => p.evaluate(() => { const h = [...document.querySelectorAll('#detBody .det-section h3')].map(x => x.textContent), top = s => { const e = [...document.querySelectorAll('#detBody .det-section')].find(x => x.querySelector('h3').textContent === s); return Math.round(e.getBoundingClientRect().top); }; return { h, topRem: top('Promemoria'), topSt: top('Stato'), vh: innerHeight }; });
    await apri('D1'); dett.scaduto = await ordine();
    ok('scaduto: Promemoria prima di Stato', dett.scaduto.h[0] === 'Promemoria' && dett.scaduto.h[1] === 'Stato');
    ok('scaduto: «Visto / Rimanda» più in alto dello Stato', dett.scaduto.topRem < dett.scaduto.topSt);
    const tab = await p.evaluate(() => { const bt = [...document.querySelectorAll('#detBody button')]; const iv = bt.findIndex(x => x.dataset.rem === 'done'), is = bt.findIndex(x => x.dataset.status); return { iv, is }; });
    ok('scaduto: con Tab si arriva a «Visto» prima che agli stati', tab.iv >= 0 && tab.iv < tab.is);
    await apri('F1'); dett.futuro = await ordine();
    ok('promemoria futuro: ordine di sempre (Stato, Promemoria)', dett.futuro.h[0] === 'Stato' && dett.futuro.h[1] === 'Promemoria');
    await apri('N1'); dett.nessuno = await ordine();
    ok('nessun promemoria: ordine di sempre', dett.nessuno.h[0] === 'Stato' && dett.nessuno.h[1] === 'Promemoria');
    await apri('D1'); await p.click('#detBody [data-rem="done"]'); await w(600);
    const dopo = await p.evaluate(() => { const i = S.ideas.find(x => x.id === 'D1'); return { due: isDue(i), attivo: RC.active(i) }; });
    ok('«Visto» chiude il promemoria scaduto', dopo.due === false);
    await apri('D2'); await p.click('#detBody [data-rem="snooze"]'); await w(600);
    ok('«Rimanda» toglie lo scaduto', await p.evaluate(() => !isDue(S.ideas.find(x => x.id === 'D2'))));
    ok('nessun errore', errors.length === 0);
    await ctx.close();
  } finally { await b.close(); }
  console.log(JSON.stringify(dett)); console.log(JSON.stringify(r, null, 1)); const fail = Object.entries(r).filter(([, v]) => !v);
  console.log(fail.length ? 'PROMEMORIA-SCADUTO: FALLITO ' + fail.map(x => x[0]).join(', ') : 'PROMEMORIA-SCADUTO: OK'); process.exit(fail.length ? 1 : 0);
})();
