// Collaudo di «Scarica backup» e «Ripristina backup» (nessun accesso a Dropbox o al server).
// Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/backup-test.js
// Prova: telefono con idee (testo, foto, audio, categorie) -> Scarica backup -> app nuova (vuota) -> Ripristina backup
const { chromium } = require('playwright'); const BASE = 'http://localhost:8765/';
(async () => {
  const b = await chromium.launch(), out = {};
  // 1. "telefono": crea idee con allegati e scarica il backup
  let ctx = await b.newContext({ serviceWorkers: 'block', acceptDownloads: true }), p = await ctx.newPage();
  await p.goto(BASE); await p.waitForFunction(() => window.Sync && Sync.cfg);
  await p.evaluate(async () => {
    for (const k of await DB.all('cats')) await DB.del('cats', k.id);
    const t = Date.now(); const c = { id: 'cv1', name: 'Categoria vera', color: '#4C7BD9', parentId: null, createdAt: t };
    await DB.put('cats', c);
    const mk = (id, title, blocks, catId = 'cv1') => normalizeIdea({ id, title, text: 'testo ' + id, catId, createdAt: t, updatedAt: t, blocks, status: 'valutazione', remindAt: t + 864e5 });
    await DB.putMany('ideas', [ mk('x1', 'Solo testo', []),
      mk('x2', 'Con foto e audio', [{ id: 'f1', type: 'image', mime: 'image/jpeg', blob: new Blob(['JPEG-1234567890'], { type: 'image/jpeg' }) },
                                    { id: 'a1', type: 'audio', mime: 'audio/webm', blob: new Blob(['AUDIO-abcdef'], { type: 'audio/webm' }) }]) ]);
  });
  await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S.ideas.length === 2);
  const [dl] = await Promise.all([p.waitForEvent('download'), p.evaluate(() => exportBackup())]);
  const file = require('os').tmpdir() + '/idee-backup-prova.json'; await dl.saveAs(file); out.fileBackup = dl.suggestedFilename(); out.dimensione = require('fs').statSync(file).size;
  await ctx.close();
  // 2. app nuova e vuota (come un PC in incognito): ripristina
  ctx = await b.newContext({ serviceWorkers: 'block' }); p = await ctx.newPage();
  const net = []; ctx.on('request', r => { if (/dropbox|workers\.dev/.test(r.url())) net.push(r.url()); });
  await p.goto(BASE); await p.waitForFunction(() => window.Sync && Sync.cfg);
  out.prima = await p.evaluate(() => ({ idee: S.ideas.length, categorie: S.cats.length }));
  await p.setInputFiles('#inImport', file); await p.waitForTimeout(1500);
  out.dopo = await p.evaluate(async () => ({ idee: S.ideas.length, categorie: S.cats.map(c => c.name),
    x2: await Promise.all(S.ideas.find(i => i.id === 'x2').blocks.map(async b => b.type + ':' + await b.blob.text())),
    stato: S.ideas.find(i => i.id === 'x2').status, promemoria: !!S.ideas.find(i => i.id === 'x2').remindAt, toast: document.body.innerText.match(/Ripristinate[^\n]*/)?.[0] }));
  // 3. ripristino ripetuto: non deve creare doppioni
  await p.setInputFiles('#inImport', file); await p.waitForTimeout(1500);
  out.secondoRipristino = await p.evaluate(() => ({ idee: S.ideas.length, toast: document.body.innerText.match(/Ripristinate[^\n]*/)?.[0] }));
  await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S.ideas.length >= 2);
  out.dopoRiavvio = await p.evaluate(async () => ({ idee: S.ideas.length, foto: await S.ideas.find(i => i.id === 'x2').blocks[0].blob.text() }));
  out.richiesteDropboxOServer = net;
  const ok = out.dopo.idee === 2 && out.dopo.x2.join() === 'image:JPEG-1234567890,audio:AUDIO-abcdef' && out.dopo.categorie.join() === 'Categoria vera'
    && out.dopo.stato === 'valutazione' && out.dopo.promemoria && out.secondoRipristino.idee === 2 && out.dopoRiavvio.foto === 'JPEG-1234567890' && net.length === 0;
  console.log(JSON.stringify(out, null, 1)); console.log(ok ? 'BACKUP: OK' : 'BACKUP: FALLITO'); await b.close();
})();
