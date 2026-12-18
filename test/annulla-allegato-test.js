// Collaudo «editor: allegato tolto con la × → Annulla»: la × resta 32 px a vista ma si tocca su 44 px; dopo il tocco compare
// «Foto tolta · Annulla» (6 s) e Annulla rimette l'allegato al suo posto; testo giusto per audio («Audio tolto»); chiudendo l'editor l'avviso sparisce
// e non rimette niente; salvando, l'allegato resta tolto. Telefono simulato (iPhone 13, 390 px).
// Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/annulla-allegato-test.js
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
      const png = c => new Promise(res => { const cv = document.createElement('canvas'); cv.width = 40; cv.height = 30; const g = cv.getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, 40, 30); cv.toBlob(res, 'image/png'); });
      const t = Date.now(), blk = async (id, type, c) => { const blob = type === 'audio' ? new Blob([new Uint8Array(50)], { type: 'audio/webm' }) : await png(c); return { id, type, blob, mime: blob.type, addedAt: t }; };
      await DB.put('ideas', normalizeIdea({ id: 'F', title: 'Con allegati', text: 'x', catId: null, createdAt: t - 1e3, updatedAt: t, blocks: [await blk('f1', 'image', '#c00'), await blk('f2', 'image', '#0c0'), await blk('a1', 'audio')] }));
    });
    await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S.ideas.length === 1); await w(600);
    const ids = () => p.evaluate(() => draft.blocks.map(x => x.id).join());
    const apri = async () => { await p.evaluate(() => { $('#toast').classList.remove('show', 'act'); openComposer(S.ideas[0]); }); await w(700); };
    const tocca = (k, dx = 0) => p.evaluate(([k, dx]) => { const r = document.querySelectorAll('.block .rm')[k].getBoundingClientRect(), x = r.x + r.width / 2 + dx, y = r.y + r.height / 2, e = document.elementFromPoint(x, y); if (e) e.dispatchEvent(new MouseEvent('click', { bubbles: true })); return { w: r.width, colpito: !!e?.closest('[data-rm]') }; }, [k, dx]);
    const avviso = () => p.evaluate(() => ({ testo: $('#toast').textContent, si: $('#toast').classList.contains('show'), tasto: !!$('#toast .toast-act') }));
    await apri();
    const t1 = await tocca(0, 20); dett.t1 = t1;   // 20 px dal centro: fuori dal cerchio da 32, dentro la zona da 44
    ok('1 × di 32 px a vista, si tocca anche a 20 px dal centro (zona 44 px)', t1.w === 32 && t1.colpito);
    await w(300); let a = await avviso(); dett.a1 = a;
    ok('2 tolta la prima foto, avviso «Foto tolta» con «Annulla»', (await ids()) === 'f2,a1' && a.si && a.tasto && a.testo.startsWith('Foto tolta'));
    { const btn = await p.$('#toast .toast-act'); if (btn) await btn.click(); } await w(300);
    ok('3 «Annulla» rimette la foto al suo posto', (await ids()) === 'f1,f2,a1');
    await tocca(2); await w(300); a = await avviso();
    ok('4 audio: «Audio tolto»', (await ids()) === 'f1,f2' && a.testo.startsWith('Audio tolto'));
    await p.evaluate(() => { closeComposer(); }); await w(500);   // senza aspettare: con modifiche chiede «Scartare?»
    if (await p.evaluate(() => $('#dlg').open)) { await p.evaluate(() => { $('#dlg').close('ok'); }); await w(400); }
    a = await avviso(); dett.chiuso = a;
    ok('5 editor chiuso: l\'avviso con «Annulla» non resta', !(a.si && a.tasto && a.testo.startsWith('Audio tolto')));
    await apri(); await tocca(0); await w(300); await p.click('#cmpSave'); await w(800);
    ok('6 salvando, l\'allegato resta tolto', await p.evaluate(() => S.ideas[0].blocks.map(x => x.id).join() === 'f2,a1'));
    ok('7 nessun errore', errors.length === 0);
    await ctx.close();
  } finally { await b.close(); }
  console.log(JSON.stringify(dett)); console.log(JSON.stringify(r, null, 1)); const fail = Object.entries(r).filter(([, v]) => !v);
  console.log(fail.length ? 'ANNULLA-ALLEGATO: FALLITO ' + fail.map(x => x[0]).join(', ') : 'ANNULLA-ALLEGATO: OK'); process.exit(fail.length ? 1 : 0);
})();
