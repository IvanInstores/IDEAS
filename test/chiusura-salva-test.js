// Collaudo «tocco dopo Salva» (v50): mentre l'editor esce con l'animazione (dopo «Salva») la Home risponde subito:
// il «+» toccato 150 ms dopo apre un editor nuovo che resta aperto, nessun tocco finisce sull'editor che esce;
// riaprire un pannello mentre esce annulla la chiusura; con «movimento ridotto» tutto come prima.
// Telefono simulato come Android (384×780). Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/chiusura-salva-test.js
const { chromium, devices } = require('playwright'); const BASE = process.env.BASE || 'http://localhost:8765/';
const ANDROID = { viewport: { width: 384, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: devices['Pixel 7'].userAgent };
(async () => {
  const b = await chromium.launch(), r = {}, ok = (k, v) => { r[k] = !!v; }, errors = [], dett = {};
  const w = ms => new Promise(res => setTimeout(res, ms));
  try {
    for (const ridotto of [false, true]) {
      const modo = ridotto ? 'movimento ridotto' : 'animazioni';
      const ctx = await b.newContext({ ...ANDROID, serviceWorkers: 'block', colorScheme: 'dark', reducedMotion: ridotto ? 'reduce' : 'no-preference', locale: 'it-IT' }), p = await ctx.newPage();
      p.on('pageerror', e => errors.push(e.message));
      await p.goto(BASE); await p.waitForFunction(() => window.Sync && Sync.cfg && typeof DB !== 'undefined');
      await p.evaluate(async () => { for (const x of await DB.all('ideas')) await DB.del('ideas', x.id); });
      await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined'); await w(2000);
      // «Salva» e subito «+» (150 ms dopo)
      await p.tap('#fab'); await w(900); await p.fill('#cmpText', 'Prima idea');
      await p.evaluate(() => { window.__tocchi = []; document.addEventListener('click', e => window.__tocchi.push(e.target.closest('button')?.id || e.target.id || e.target.className), true); });
      await p.tap('#cmpSave'); await w(150); await p.tap('#fab', { force: true }); await w(1500);
      const st = await p.evaluate(() => ({ editor: !$('#composer').hidden, uscita: $('#composer').classList.contains('leaving'), testo: $('#cmpText').value, tocchi: window.__tocchi, salvate: S.ideas.length }));
      dett[modo] = st;
      ok(`1 ${modo}: «+» toccato subito dopo «Salva» apre un editor nuovo, vuoto, che resta aperto`, st.editor && !st.uscita && st.testo === '' && st.salvate === 1);
      ok(`2 ${modo}: il tocco arriva al «+», non all'editor che esce`, st.tocchi.includes('fab') && st.tocchi.filter(t => t !== 'cmpSave' && t !== 'fab').length === 0);
      if (!ridotto) {
        // riaperto mentre esce: la chiusura in corso si annulla
        p.evaluate(() => closeComposer()).catch(() => {}); await w(800);
        await p.evaluate(() => { openSheet('detail'); closeSheet('detail', true); }); await w(120);
        const libera = await p.evaluate(() => !document.querySelector('#fab').closest('[inert]'));
        await p.evaluate(() => openSheet('detail')); await w(1000);
        const riaperto = await p.evaluate(() => ({ visibile: !$('#detail').hidden, uscita: $('#detail').classList.contains('leaving') }));
        dett.riaperto = { libera, ...riaperto };
        ok('3: mentre un pannello esce la Home è già libera; riaperto a metà resta aperto', libera && riaperto.visibile && !riaperto.uscita);
      }
      await ctx.close();
    }
    ok('4 nessun errore', errors.length === 0);
  } finally { await b.close(); }
  console.log(JSON.stringify(dett)); console.log(JSON.stringify(r, null, 1)); const fail = Object.entries(r).filter(([, v]) => !v);
  console.log(fail.length ? 'CHIUSURA-SALVA: FALLITO ' + fail.map(x => x[0]).join(', ') : 'CHIUSURA-SALVA: OK'); process.exit(fail.length ? 1 : 0);
})();
