// Collaudo «ritocchi del Dettaglio»: (1) data e ora di creazione in testata su una riga sola e discreta, niente riga «Creata…» in fondo (restano
// «Modificata…» e la storia degli stati, senza righe vuote); (2) il pulsante del promemoria si chiama «Cambia ora» e apre ancora la scelta dell'orario;
// (3) toccando una foto si apre a tutto schermo (si chiude con la X, toccando la foto o con Esc), anche con più foto. Telefono simulato (iPhone 13), nessun cloud.
// Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/dettaglio-ritocchi-test.js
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
      const png = (col) => new Promise(r => { const c = document.createElement('canvas'); c.width = 80; c.height = 60; const g = c.getContext('2d'); g.fillStyle = col; g.fillRect(0, 0, 80, 60); c.toBlob(r, 'image/png'); });
      const t = Date.now(), blk = async col => { const blob = await png(col); return { id: 'b' + Math.random().toString(36).slice(2), type: 'image', blob, mime: blob.type, addedAt: t }; };
      await DB.put('ideas', normalizeIdea({ id: 'R1', title: 'Con foto e promemoria', text: 'Testo', catId: null, createdAt: t - 36e5, updatedAt: t, status: 'nuova', remindAt: t + 864e5, blocks: [await blk('#c00'), await blk('#0a0')] }));
      await DB.put('ideas', normalizeIdea({ id: 'R2', title: 'Modificata', text: 'Testo', catId: null, createdAt: t - 72e5, updatedAt: t, editedAt: t - 1e5, status: 'nuova', blocks: [] }));
    });
    await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S.ideas.length === 2); await w(600);
    const apri = async id => { await p.evaluate(() => document.querySelectorAll('.sheet:not([hidden])').forEach(s => s.id && closeSheet(s.id))); await w(300); await p.evaluate(id => document.querySelector(`.idea[data-id="${id}"]`).click(), id); await w(900); };
    await apri('R1');
    dett.stamp = await p.evaluate(() => { const s = document.getElementById('detStamp'); return { t: s.textContent, b: !!s.querySelector('b'), h: Math.round(s.getBoundingClientRect().height) }; });
    ok('testata: data e ora in un solo testo «gio 17 dic · hh:mm» (anno solo se diverso, v52), senza il grassetto di prima', / · \d{2}:\d{2}$/.test(dett.stamp.t) && !dett.stamp.b && dett.stamp.h <= 40);   // una riga con i caratteri dell'app; con i caratteri di riserva (più larghi, come sul server del collaudo) al massimo due
    ok('in fondo niente «Creata»', !(await p.evaluate(() => /Creata/.test(document.getElementById('detBody').innerText))));
    ok('senza modifiche né storia: nessun paragrafo vuoto in fondo', await p.evaluate(() => !document.querySelector('#detBody .det-meta')));
    const rem = await p.evaluate(() => [...document.querySelectorAll('#detBody [data-rem]')].map(x => x.dataset.rem + ':' + x.textContent.trim()));
    dett.rem = rem;
    ok('pulsante «Cambia ora» (e non più «Modifica»)', rem.includes('edit:Cambia ora') && !rem.some(x => x === 'edit:Modifica'));
    await p.click('#detBody [data-rem="edit"]'); await w(500);
    ok('«Cambia ora» apre ancora la scelta del promemoria', await p.evaluate(() => document.getElementById('remDlg').open));
    await p.evaluate(() => document.getElementById('remCancel').click()); await w(400);
    // foto
    const n = await p.evaluate(() => document.querySelectorAll('#detBody img').length); ok('due foto nel dettaglio', n === 2);
    for (const modo of ['X', 'foto', 'Esc']) {
      await p.evaluate(() => document.querySelectorAll('#detBody img')[1].click()); await w(400);
      const v = await p.evaluate(() => { const d = document.getElementById('viewDlg'), im = document.getElementById('viewImg'), src = document.querySelectorAll('#detBody img')[1].src; return { open: d.open, ugual: im.src === src, alt: im.alt, w: Math.round(d.getBoundingClientRect().width), vw: innerWidth }; });
      dett['foto ' + modo] = v;
      ok(`foto (chiusura con ${modo}): si apre a tutto schermo con la foto giusta e il nome «Foto 2 di 2»`, v.open && v.ugual && v.alt === 'Foto 2 di 2' && v.w === v.vw);
      if (modo === 'X') await p.evaluate(() => document.querySelector('#viewDlg [data-close]').click());
      else if (modo === 'foto') await p.evaluate(() => document.getElementById('viewImg').click());
      else await p.keyboard.press('Escape');
      await w(300);
      ok(`foto: si chiude con ${modo}`, await p.evaluate(() => !document.getElementById('viewDlg').open));
      ok(`foto (${modo}): il dettaglio sotto è ancora aperto`, await p.evaluate(() => !document.getElementById('detail').hidden));
    }
    // gesto «indietro» con la foto aperta: si chiude la foto, il dettaglio resta
    await p.evaluate(() => document.querySelectorAll('#detBody img')[0].click()); await w(400);
    await p.goBack().catch(() => {}); await w(500);
    ok('gesto indietro: chiude la foto e lascia il dettaglio', await p.evaluate(() => !document.getElementById('viewDlg').open && !document.getElementById('detail').hidden));
    await apri('R2');
    const meta = await p.evaluate(() => document.querySelector('#detBody .det-meta')?.innerText || '');
    dett.meta = meta; ok('con modifica: in fondo «Modificata …», senza righe vuote', /^Modificata /.test(meta) && !/Creata/.test(meta));
    ok('nessun errore', errors.length === 0);
    await ctx.close();
  } finally { await b.close(); }
  console.log(JSON.stringify(dett)); console.log(JSON.stringify(r, null, 1)); const fail = Object.entries(r).filter(([, v]) => !v);
  console.log(fail.length ? 'DETTAGLIO-RITOCCHI: FALLITO ' + fail.map(x => x[0]).join(', ') : 'DETTAGLIO-RITOCCHI: OK'); process.exit(fail.length ? 1 : 0);
})();
