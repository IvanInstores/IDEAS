// Collaudo «nomi degli allegati nel Dettaglio»: audio e video hanno un nome per i lettori di schermo, le immagini un testo alternativo che le distingue
// («Foto 2 di 3», «Disegno», «Registrazione audio 1 di 2»; senza numero se ce n'è una sola di quel tipo). Telefono simulato (iPhone 13), nessun cloud.
// Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/allegati-nomi-test.js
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
      const png = () => new Promise(r => { const c = document.createElement('canvas'); c.width = 40; c.height = 30; c.getContext('2d').fillRect(0, 0, 40, 30); c.toBlob(r, 'image/png'); });
      const blk = async (type) => { const blob = type === 'audio' ? new Blob([new Uint8Array(50)], { type: 'audio/webm' }) : type === 'video' ? new Blob([new Uint8Array(50)], { type: 'video/webm' }) : await png(); return { id: 'b' + Math.random().toString(36).slice(2), type, blob, mime: blob.type, addedAt: Date.now() }; };
      const t = Date.now();
      await DB.put('ideas', normalizeIdea({ id: 'A1', title: 'Con allegati', text: 'x', catId: null, createdAt: t, updatedAt: t, status: 'nuova', blocks: [await blk('image'), await blk('image'), await blk('image'), await blk('drawing'), await blk('audio'), await blk('audio'), await blk('video')] }));
      await DB.put('ideas', normalizeIdea({ id: 'A2', title: 'Un audio solo', text: 'x', catId: null, createdAt: t - 1, updatedAt: t, status: 'nuova', blocks: [await blk('audio')] }));
    });
    await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S.ideas.length === 2); await w(600);
    await p.evaluate(() => document.querySelector('.idea[data-id="A1"]').click()); await w(900);
    const nomi = await p.evaluate(() => [...document.querySelectorAll('#detBody .det-media > *')].map(e => e.tagName + ':' + (e.getAttribute('aria-label') || e.getAttribute('alt') || '')));
    dett.nomi = nomi;
    ok('foto numerate «Foto 1 di 3» … «Foto 3 di 3»', nomi.filter(x => x.startsWith('IMG:Foto')).join('|') === 'IMG:Foto 1 di 3|IMG:Foto 2 di 3|IMG:Foto 3 di 3');
    ok('disegno unico: «Disegno» senza numero', nomi.includes('IMG:Disegno'));
    ok('audio numerati «Registrazione audio 1 di 2» e «2 di 2»', nomi.includes('AUDIO:Registrazione audio 1 di 2') && nomi.includes('AUDIO:Registrazione audio 2 di 2'));
    ok('video con nome «Video»', nomi.includes('VIDEO:Video'));
    await p.evaluate(() => { closeSheet('detail'); }); await w(400);
    await p.evaluate(() => document.querySelector('.idea[data-id="A2"]').click()); await w(900);
    ok('un solo audio: «Registrazione audio» senza numero', await p.evaluate(() => document.querySelector('#detBody audio').getAttribute('aria-label') === 'Registrazione audio'));
    ok('nessun errore', errors.length === 0);
    await ctx.close();
  } finally { await b.close(); }
  console.log(JSON.stringify(dett)); console.log(JSON.stringify(r, null, 1)); const fail = Object.entries(r).filter(([, v]) => !v);
  console.log(fail.length ? 'ALLEGATI-NOMI: FALLITO ' + fail.map(x => x[0]).join(', ') : 'ALLEGATI-NOMI: OK'); process.exit(fail.length ? 1 : 0);
})();
