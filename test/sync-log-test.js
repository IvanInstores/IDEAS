// Collaudo dell'elenco «Ultime sincronizzazioni» (Dropbox finto, nessun accesso al Dropbox vero).
// Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/sync-log-test.js
const { chromium } = require('playwright'); const BASE = 'http://localhost:8765/', F = '/Prova';
(async () => {
  const b = await chromium.launch(), r = {}, ok = (k, v) => { r[k] = v; };
  const ctx = await b.newContext({ serviceWorkers: 'block' }), p = await ctx.newPage();
  const files = new Map(), errors = []; let failUpload = false;
  const now = Date.now();
  files.set(F + '/_app/idee.json', Buffer.from(JSON.stringify({ app: 'idee', version: 2, updatedAt: now, cats: [{ id: 'c1', name: 'A', color: '#4C7BD9', parentId: null, createdAt: now }],
    ideas: [{ id: 'i1', title: 'Idea', text: 'x', catId: 'c1', createdAt: now - 1e6, updatedAt: now - 1e6, blocks: [] },
            { id: 'i2', title: 'Foto', text: '', catId: 'c1', createdAt: now - 9e5, updatedAt: now - 9e5, blocks: [{ id: 'b1', type: 'photo', mime: 'image/jpeg', remotePath: F + '/Allegati/foto.jpg' }] }], deleted: {}, deletedCats: {} })));
  files.set(F + '/Allegati/foto.jpg', Buffer.from('JPG'));
  await ctx.route(/dropboxapi\.com/, async route => {
    const q = route.request(), u = new URL(q.url());
    if (u.pathname === '/oauth2/token') return route.fulfill({ json: { access_token: 'x', refresh_token: 'r', expires_in: 14400, account_id: 'a' } });
    const arg = q.headers()['dropbox-api-arg'] ? JSON.parse(q.headers()['dropbox-api-arg']) : null;
    if (u.pathname === '/2/files/download') { const f = files.get(arg.path); return f ? route.fulfill({ body: f }) : route.fulfill({ status: 409, json: { error_summary: 'path/not_found/' } }); }
    if (u.pathname === '/2/files/upload') { if (failUpload) return route.fulfill({ status: 500, body: 'x' }); files.set(arg.path, q.postDataBuffer()); return route.fulfill({ json: { path_display: arg.path } }); }
    return route.fulfill({ json: {} });
  });
  p.on('pageerror', e => errors.push(e.message));
  await p.goto(BASE); await p.waitForFunction(() => window.Sync && Sync.cfg);
  await p.evaluate(f => DB.setMeta('sync', { provider: 'dropbox', folder: f, auth: { refresh: 'r', access: 'x', exp: Date.now() + 1e7 }, lastSync: null, appKey: self.IDEE_CONFIG.dropboxAppKey }), F);
  await p.reload(); await p.waitForFunction(() => Sync.cfg.lastSync && !Sync.busy && Sync.log.length >= 1);
  const log = () => p.evaluate(() => Sync.log), panel = () => p.evaluate(() => document.querySelector('#syncPanel').innerText);

  let l = await log();
  ok('1 prima sincronizzazione (automatica): registrata, riuscita, 2 idee ricevute', l.length === 1 && l[0].ok && l[0].mode === 'auto' && l[0].pulled === 2 && !l[0].ro);
  await p.evaluate(() => Sync.run('manual')); await p.waitForFunction(() => Sync.log.length === 2 && !Sync.busy);
  l = await log(); ok('2 sincronizzazione a mano senza novità: registrata «nessuna novità»', l[0].ok && l[0].mode === 'manual' && !l[0].pulled && !l[0].pushed);

  failUpload = true;
  await p.evaluate(async () => { const t = Date.now(); const i = normalizeIdea({ id: 'n1', title: 'Nuova', text: 'y', catId: 'c1', createdAt: t, updatedAt: t, blocks: [] }); await DB.put('ideas', i); S.ideas.push(i); });
  await p.evaluate(() => Sync.run('manual')); await p.waitForFunction(() => Sync.log.length === 3 && !Sync.busy);
  l = await log(); ok('3 invio fallito: registrato con il motivo', !l[0].ok && /upload 500/.test(l[0].err));
  failUpload = false;
  await p.evaluate(() => Sync.run('manual')); await p.waitForFunction(() => Sync.log.length === 4 && !Sync.busy);
  l = await log(); ok('4 dopo l\'errore, la sincronizzazione successiva riesce', l[0].ok && l[1].ok === false);

  files.delete(F + '/Allegati/foto.jpg');
  await p.evaluate(async () => { for (const i of S.ideas.filter(x => x.id === 'i2')) { await DB.del('ideas', i.id); } S.ideas = S.ideas.filter(x => x.id !== 'i2'); });
  await p.evaluate(() => Sync.run('manual')); await p.waitForFunction(() => Sync.log.length === 5 && !Sync.busy);
  l = await log(); ok('5 allegato mancante: registrato «allegato mancante»', !l[0].ok && l[0].err === 'allegato mancante');
  await p.evaluate(() => { document.querySelector('#dlg')?.close?.(); Sync.asking = false; });

  const testo = await p.evaluate(() => { document.querySelector('#syncPanel details.synclog').open = true; return null; });
  await p.evaluate(() => Sync.render()); 
  ok('6 elenco aperto resta aperto dopo un aggiornamento del pannello', await p.evaluate(() => document.querySelector('#syncPanel details.synclog').open));
  const t = await panel();
  ok('7 il pannello mostra le righe (✓, ✗, a mano, automatica)', /Ultime sincronizzazioni/.test(t) && /✓/.test(t) && /✗ non riuscita \(upload 500\)/.test(t) && /a mano/.test(t) && /automatica/.test(t));
  ok('8 nel testo dell\'elenco non compaiono titoli delle idee', !/Nuova|Foto|Idea /.test(t.split('Ultime sincronizzazioni')[1] || ''));

  await p.reload(); await p.waitForFunction(() => Sync.log !== undefined && Sync.log.length >= 5);
  ok('9 dopo il riavvio l\'elenco è ricordato', (await log()).length >= 5);
  await p.evaluate(async () => { Sync.log = Array.from({ length: 25 }, (_, n) => ({ t: Date.now() - n, mode: 'auto', ok: true, pulled: 0, pushed: 0 })); await Sync.pushLog({ t: Date.now(), mode: 'auto', ok: true, pulled: 0, pushed: 0 }); });
  ok('10 l\'elenco tiene al massimo 20 voci e ne mostra 10', (await log()).length === 20 && await p.evaluate(() => { Sync.render(); return document.querySelectorAll('#syncPanel .synclog li').length === 10; }));
  ok('11 nessun errore nella pagina', errors.length === 0);
  const fail = Object.entries(r).filter(([, v]) => v !== true);
  console.log(JSON.stringify(r, null, 1)); if (errors.length) console.log(errors);
  console.log(fail.length ? 'ELENCO SINCRONIZZAZIONI: FALLITO ' + fail.map(f => f[0]).join('; ') : 'ELENCO SINCRONIZZAZIONI: OK'); await b.close();
})();
