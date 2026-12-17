// Collaudo della sincronizzazione con un Dropbox finto (nessun accesso al Dropbox vero).
// Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/sync-test.js
// Variabile facoltativa ONLY=<lettera> per una sola prova (es. ONLY=G).
const { chromium } = require('playwright');
const BASE = 'http://localhost:8765/';
const FOLDER = '/Prova';
const jpg = Buffer.from('FAKEJPEGDATA'), mp3 = Buffer.from('FAKEAUDIO');
function remoteFixture({ missing = false } = {}) {
  const now = Date.now();
  const cats = [{ id: 'c1', name: 'Cat A', color: '#4C7BD9', parentId: null, createdAt: now - 9e6 },
                { id: 'c2', name: 'Cat B', color: '#5E9A84', parentId: 'c1', createdAt: now - 9e6 }];
  const ideas = [
    { id: 'i1', title: 'Idea testo', text: 'ciao', catId: 'c1', createdAt: now - 8e6, updatedAt: now - 8e6, blocks: [] },
    { id: 'i2', title: 'Idea foto', text: '', catId: 'c2', createdAt: now - 7e6, updatedAt: now - 7e6,
      blocks: [{ id: 'b1', type: 'photo', mime: 'image/jpeg', remotePath: FOLDER + '/Allegati/foto.jpg' }] },
    { id: 'i3', title: 'Idea audio', text: '', catId: 'c1', createdAt: now - 6e6, updatedAt: now - 6e6,
      blocks: [{ id: 'b2', type: 'audio', mime: 'audio/mpeg', remotePath: FOLDER + '/Allegati/audio.mp3' }] },
  ];
  const files = new Map();
  files.set(FOLDER + '/_app/idee.json', Buffer.from(JSON.stringify({ app: 'idee', version: 2, updatedAt: now, cats, ideas, deleted: {}, deletedCats: {} })));
  files.set(FOLDER + '/Elenco idee.md', Buffer.from('# Idee'));
  if (!missing) files.set(FOLDER + '/Allegati/foto.jpg', jpg);
  files.set(FOLDER + '/Allegati/audio.mp3', mp3);
  return files;
}
function moved(to, { keepOriginal = false } = {}) {
  const src = remoteFixture(), out = new Map();
  for (const [k, v] of src) { out.set(k.replace(FOLDER + '/', to + '/'), v); if (keepOriginal) out.set(k, Buffer.from('ORIGINALE')); }
  return out;
}
async function scenario(name, { files, ro = false, prep, check, lastSync = null, flow, folder = FOLDER, oldKey = false }) { if (process.env.ONLY && !name.startsWith(process.env.ONLY)) return true;
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ serviceWorkers: 'block' });
  const writes = [], other = [], reads = [];
  await ctx.route(/dropboxapi\.com/, async route => {
    const r = route.request(), u = new URL(r.url());
    if (u.pathname === '/oauth2/token') return route.fulfill({ json: { access_token: 'x', refresh_token: 'r', expires_in: 14400, account_id: 'a' } });
    if (u.pathname === '/2/files/list_folder') return route.fulfill({ json: { entries: [{ '.tag': 'folder', path_display: FOLDER }], has_more: false } });
    const arg = r.headers()['dropbox-api-arg'] ? JSON.parse(r.headers()['dropbox-api-arg']) : null;
    if (u.pathname === '/2/files/download') { reads.push(arg.path); const f = files.get(arg.path); return f ? route.fulfill({ body: f }) : route.fulfill({ status: 409, json: { error_summary: 'path/not_found/' } }); }
    if (u.pathname === '/2/files/upload' && files.failJson && arg.path.endsWith('idee.json')) return route.fulfill({ status: 500, body: 'x' });
    if (u.pathname === '/2/files/upload') { writes.push('upload ' + arg.path); files.set(arg.path, r.postDataBuffer()); return route.fulfill({ json: { path_display: arg.path } }); }
    writes.push(u.pathname + ' ' + (r.postData() || '')); if (u.pathname === '/2/files/delete_v2') files.delete(JSON.parse(r.postData()).path); return route.fulfill({ json: {} });
  });
  const page = await ctx.newPage();
  const toasts = [];
  page.on('pageerror', e => other.push('ERR ' + e.message));
  await page.goto(BASE + (ro ? '?sololettura=1' : ''));
  await page.waitForFunction(() => window.Sync && Sync.cfg);
  if (prep) await prep(page);
  if (flow && oldKey) await page.evaluate(f => DB.setMeta('sync', { provider: 'dropbox', folder: f, auth: { refresh: 'r', access: 'x', exp: Date.now() + 1e7 }, lastSync: Date.now() - 1e6 }), FOLDER).then(() => page.reload()).then(() => page.waitForFunction(() => window.Sync && Sync.cfg));
  if (flow) { const res = await flow({ page, writes, files, toasts }); console.log(`\n=== ${name}: ${res.ok ? 'OK' : 'FALLITO'}`); console.log(JSON.stringify({ ...res.info, writes, other }, null, 1)); await browser.close(); return res.ok; }
  await page.evaluate(a => DB.setMeta('sync', { provider: 'dropbox', folder: a.f, auth: { refresh: 'r', access: 'x', exp: Date.now() + 1e7 }, lastSync: a.ls, appKey: a.k ? 'chiave-vecchia' : self.IDEE_CONFIG.dropboxAppKey }), {f: folder, ls: lastSync, k: oldKey});
  await page.reload();
  await page.exposeFunction('_t', t => toasts.push(t)).catch(() => {});
  await page.evaluate(() => new MutationObserver(() => { const t = document.querySelector('#toast, .toast'); if (t && t.textContent) window._t(t.textContent); }).observe(document.body, { subtree: true, childList: true, characterData: true }));
  await page.waitForFunction(ls => Sync.cfg && ((Sync.cfg.lastSync && Sync.cfg.lastSync !== ls) || Sync.cfg.lastError) && !Sync.busy, lastSync, { timeout: 15000 });
  await page.waitForTimeout(300);
  const state = await page.evaluate(() => ({ ro: Sync.ro, err: Sync.cfg.lastError, cats: S.cats.map(c => c.name), ideas: S.ideas.map(i => ({ id: i.id, blobs: i.blocks.map(b => !!b.blob && b.blob.size) })) }));
  const res = await check({ state, writes, files, page, toasts, reads });
  console.log(`\n=== ${name}: ${res.ok ? 'OK' : 'FALLITO'}`); console.log(JSON.stringify({ ...res.info, writes, toasts: [...new Set(toasts)], other }, null, 1));
  await browser.close(); return res.ok;
}
(async () => {
  const results = [];
  // A. telefono nuovo e vuoto, modalità normale
  results.push(await scenario('A telefono vuoto (normale)', { files: remoteFixture(), check: async ({ state, writes, files }) => {
    const j = JSON.parse(files.get(FOLDER + '/_app/idee.json'));
    const ok = state.ideas.length === 3 && state.ideas.every(i => i.blobs.every(Boolean)) && state.cats.length === 2 && !state.err
      && j.ideas.length === 3 && j.cats.length === 2 && j.ideas.find(i => i.id === 'i2').blocks[0].remotePath === FOLDER + '/Allegati/foto.jpg'
      && !writes.some(w => !w.startsWith('upload')) && !writes.some(w => w.includes('Allegati'));
    return { ok, info: { state, remoteAfter: { ideas: j.ideas.length, cats: j.cats.map(c => c.name) } } };
  } }));
  // B. sola lettura: nessuna scrittura, anche dopo una modifica locale e sync manuale
  results.push(await scenario('B sola lettura', { files: remoteFixture(), ro: true, check: async ({ state, writes, page }) => {
    await page.evaluate(async () => { const i = S.ideas[0]; i.text = 'modifica locale'; i.updatedAt = Date.now(); await DB.put('ideas', i); await Sync.run('manual'); });
    await page.waitForTimeout(500);
    const pill = await page.evaluate(() => { openSheet?.('settings'); return document.querySelector('#syncPanel')?.textContent.includes('Sola lettura'); }).catch(() => 'n/d');
    const ok = state.ro && state.ideas.length === 3 && state.ideas.every(i => i.blobs.every(Boolean)) && state.cats.length === 2 && writes.length === 0;
    return { ok, info: { state, pillVisibile: pill } };
  } }));
  // C. allegato mancante: si ferma, avvisa, non scrive niente
  results.push(await scenario('C allegato mancante', { files: remoteFixture({ missing: true }), check: async ({ state, writes, files, page }) => {
    const j = JSON.parse(files.get(FOLDER + '/_app/idee.json'));
    const ok = writes.length === 0 && /allegato mancante/.test(state.err || '') && j.ideas.length === 3 && await page.evaluate(() => document.querySelector('#dlg').open);
    return { ok, info: { state } };
  } }));
  // C2. allegato perso davvero: «Ignora e continua» sblocca, l'idea resta senza l'allegato
  results.push(await scenario('C2 allegato mancante + Ignora e continua', { files: remoteFixture({ missing: true }), check: async ({ state, writes, files, page }) => {
    const dlg = await page.evaluate(() => document.querySelector('#dlg').open && document.querySelector('#dlgOk').textContent);
    const before = writes.length;
    await page.click('#dlgOk');
    await page.waitForFunction(() => !Sync.busy && !Sync.cfg.lastError && Sync.cfg.lastSync, null, { timeout: 10000 });
    await page.waitForTimeout(300);
    const after = await page.evaluate(() => S.ideas.map(i => i.id + ':' + i.blocks.length).sort());
    const j = JSON.parse(files.get(FOLDER + '/_app/idee.json'));
    const ok = dlg === 'Ignora e continua' && before === 0 && after.join() === 'i1:0,i2:0,i3:1' && j.ideas.length === 3 && j.ideas.find(i => i.id === 'i2').blocks.length === 0 && !writes.some(w => w.includes('delete'));
    return { ok, info: { dialogo: dlg, scrittePrimaDelSi: before, ideeDopo: after } };
  } }));
  // G. interruzione: idea con foto cancellata, la scrittura dell'elenco fallisce -> la foto NON deve sparire da Dropbox
  results.push(await scenario('G interruzione durante la scrittura', { files: remoteFixture(), lastSync: 1, check: async ({ files, page }) => {
    await page.evaluate(async () => { const i = S.ideas.find(x => x.id === 'i2'); Sync.tombstone(i.id, i.blocks.map(b => b.remotePath)); await DB.del('ideas', i.id); S.ideas = S.ideas.filter(x => x.id !== 'i2'); });
    files.failJson = true; await page.evaluate(() => Sync.run('manual')); await page.waitForTimeout(500);
    const fotoAncora = files.has(FOLDER + '/Allegati/foto.jpg'); const j1 = JSON.parse(files.get(FOLDER + '/_app/idee.json'));
    files.failJson = false; await page.evaluate(() => Sync.run('manual')); await page.waitForTimeout(500);
    const j2 = JSON.parse(files.get(FOLDER + '/_app/idee.json'));
    const ok = fotoAncora && j1.ideas.some(i => i.id === 'i2') && !files.has(FOLDER + '/Allegati/foto.jpg') && !j2.ideas.some(i => i.id === 'i2');
    return { ok, info: { fotoPresenteDopoInterruzione: fotoAncora, dopoRiprova: { fotoCancellata: !files.has(FOLDER + '/Allegati/foto.jpg'), ideaTolta: !j2.ideas.some(i => i.id === 'i2') } } };
  } }));
  // H. sola lettura con il vero giro di accesso: ?sololettura=1 -> Collega Dropbox -> ritorno dal login (indirizzo senza ?sololettura) -> scelta cartella
  results.push(await scenario('H sola lettura attraverso il login', { files: remoteFixture(), ro: true, flow: async ({ page, writes }) => {
    for (let k = 0; k < 30 && page.url() !== BASE; k++) await page.waitForTimeout(100); // l'app ripulisce l'indirizzo subito dopo l'apertura: aspetta (computer lenti)
    const urlDopo = page.url();
    await page.evaluate(() => localStorage.setItem('idee-oauth', JSON.stringify({ verifier: 'v', state: 's1', provider: 'dropbox', reconnect: false })));
    await page.goto(BASE + '?code=abc&state=s1');            // come il ritorno da Dropbox
    await page.waitForSelector('[data-folder]', { timeout: 10000 });
    await page.click(`[data-folder="${FOLDER}"]`);
    await page.waitForFunction(() => Sync.cfg.lastSync && !Sync.busy, null, { timeout: 10000 });
    await page.waitForTimeout(300);
    const st = await page.evaluate(() => ({ ro: Sync.ro, ideas: S.ideas.length, url: location.href, testo: document.querySelector('#wizProgress')?.textContent, titolo: document.querySelector('#wizBody .lead')?.textContent }));
    const ok = urlDopo === BASE && st.ro && st.ideas === 3 && writes.length === 0 && /sola lettura/i.test(st.testo) && !/completata/.test(st.testo) && /Sola lettura/.test(st.titolo);
    return { ok, info: { indirizzoDopoApertura: urlDopo, ...st } };
  } }));
  // I. copia della cartella: legge e cancella SOLO nella copia, mai nell'originale
  results.push(await scenario('I copia isolata', { files: moved('/Copia', { keepOriginal: true }), folder: '/Copia', check: async ({ state, writes, files, page, reads }) => {
    const blobsOk = await page.evaluate(async () => (await S.ideas.find(i => i.id === 'i2').blocks[0].blob.text()) === 'FAKEJPEGDATA');
    await page.evaluate(async () => { const i = S.ideas.find(x => x.id === 'i2'); Sync.tombstone(i.id, i.blocks.map(b => b.remotePath)); await DB.del('ideas', i.id); S.ideas = S.ideas.filter(x => x.id !== 'i2'); await Sync.run('manual'); });
    await page.waitForTimeout(500);
    const touchedOriginal = [...reads, ...writes].filter(x => x.includes(FOLDER + '/'));
    const ok = !state.err && blobsOk && touchedOriginal.length === 0 && !files.has('/Copia/Allegati/foto.jpg') && files.has(FOLDER + '/Allegati/foto.jpg');
    return { ok, info: { allegatiDallaCopia: blobsOk, toccatoOriginale: touchedOriginal, fotoCopiaCancellata: !files.has('/Copia/Allegati/foto.jpg'), fotoOriginaleIntatta: files.has(FOLDER + '/Allegati/foto.jpg') } };
  } }));
  // J. cartella spostata (l'originale non esiste più): nessun allegato «mancante»
  results.push(await scenario('J cartella spostata', { files: moved('/Nuova'), folder: '/Nuova', check: async ({ state, writes }) => {
    const ok = !state.err && state.ideas.length === 3 && state.ideas.every(i => i.blobs.every(Boolean)) && !writes.some(w => w.includes(FOLDER + '/'));
    return { ok, info: { state } };
  } }));
  // K. migrazione (punto 1): telefono con idee e allegati già caricati nella cartella vecchia si collega a una cartella NUOVA e VUOTA
  results.push(await scenario('K migrazione a cartella nuova vuota', { files: remoteFixture(), folder: '/Nuova', prep: async page => {
    await page.evaluate(async F => {
      const cs = (await DB.all('cats')).map(c => { delete c.seed; return c; }); await DB.putMany('cats', cs);
      const t = Date.now() - 5e6, mk = (id, title, blocks) => normalizeIdea({ id, title, text: '', catId: null, createdAt: t, updatedAt: t, blocks });
      await DB.putMany('ideas', [
        mk('m1', 'Solo testo', []),
        mk('m2', 'Con foto', [{ id: 'bf', type: 'image', mime: 'image/jpeg', remotePath: F + '/Allegati/foto.jpg', blob: new Blob(['FAKEJPEGDATA'], { type: 'image/jpeg' }) }]),
        mk('m3', 'Con audio', [{ id: 'ba', type: 'audio', mime: 'audio/mpeg', remotePath: F + '/Allegati/audio.mp3', blob: new Blob(['FAKEAUDIO'], { type: 'audio/mpeg' }) }]),
      ]);
    }, FOLDER);
  }, check: async ({ state, writes, files, reads, toasts }) => {
    const j = files.get('/Nuova/_app/idee.json') && JSON.parse(files.get('/Nuova/_app/idee.json'));
    const fotoNuova = files.get('/Nuova/Allegati/foto.jpg')?.toString(), audioNuova = files.get('/Nuova/Allegati/audio.mp3')?.toString();
    const touchedOld = [...reads, ...writes].filter(x => x.includes(FOLDER + '/'));
    const ok = !state.err && !!j && j.ideas.length === 3 && fotoNuova === 'FAKEJPEGDATA' && audioNuova === 'FAKEAUDIO' && touchedOld.length === 0
      && j.ideas.every(i => i.blocks.every(b => b.remotePath.startsWith('/Nuova/Allegati/')));
    return { ok, info: { err: state.err, ideeNuova: j?.ideas.length, fotoNellaNuova: !!fotoNuova, audioNellaNuova: !!audioNuova, toccataVecchia: touchedOld, avvisi: toasts } };
  } }));
  // L. dopo la migrazione: un'app nuova (es. PC) collegata alla cartella nuova ritrova tutto
  // (copre il caso in cui la cartella nuova contiene l'elenco della migrazione: vedi J per l'elenco con percorsi vecchi)
  // M. cambio di app Dropbox (chiave nuova): il telefono collegato con la chiave vecchia si scollega da solo,
  //    non scrive niente; poi Collega Dropbox -> Crea «Idee» -> carica idee e allegati nella cartella nuova; nessun reset ai riavvii
  results.push(await scenario('M nuova app Dropbox', { files: remoteFixture(), oldKey: true, prep: async page => {
    await page.evaluate(async F => {
      const t = Date.now() - 5e6, mk = (id, title, blocks) => normalizeIdea({ id, title, text: '', catId: null, createdAt: t, updatedAt: t, blocks });
      await DB.putMany('ideas', [ mk('m1', 'Solo testo', []),
        mk('m2', 'Con foto', [{ id: 'bf', type: 'image', mime: 'image/jpeg', remotePath: F + '/Allegati/foto.jpg', blob: new Blob(['FAKEJPEGDATA'], { type: 'image/jpeg' }) }]) ]);
    }, FOLDER);
  }, flow: async ({ page, writes, files, toasts }) => {
    await page.waitForTimeout(2500);
    const dopoAvvio = await page.evaluate(() => ({ on: Sync.on, folder: Sync.cfg.folder, idee: S.ideas.length, toast: document.body.innerText.includes('Dropbox aggiornato') }));
    const scrittePrima = writes.length;
    await page.evaluate(() => localStorage.setItem('idee-oauth', JSON.stringify({ verifier: 'v', state: 's1', provider: 'dropbox', reconnect: !!Sync.cfg?.folder })));
    await page.goto(BASE + '?code=abc&state=s1');
    await page.waitForSelector('#wizNew', { timeout: 10000 });
    await page.fill('#wizNew', 'Idee'); await page.click('[data-go="mkdir"]');
    await page.waitForFunction(() => Sync.cfg.lastSync && !Sync.busy, null, { timeout: 10000 });
    await page.waitForTimeout(300);
    const dopo = await page.evaluate(() => ({ folder: Sync.cfg.folder, chiave: Sync.cfg.appKey === self.IDEE_CONFIG.dropboxAppKey, err: Sync.cfg.lastError }));
    await page.reload(); await page.waitForFunction(() => window.Sync && Sync.cfg); await page.waitForTimeout(2000);
    const dopoRiavvio = await page.evaluate(() => ({ on: Sync.on, folder: Sync.cfg.folder }));
    const j = files.get('/Idee/_app/idee.json') && JSON.parse(files.get('/Idee/_app/idee.json'));
    const vecchia = writes.filter(w => w.includes(FOLDER + '/'));
    const ok = !dopoAvvio.on && dopoAvvio.folder === null && dopoAvvio.idee === 2 && dopoAvvio.toast && scrittePrima === 0
      && dopo.folder === '/Idee' && dopo.chiave && !dopo.err && j && j.ideas.length === 2 && files.get('/Idee/Allegati/foto.jpg')?.toString() === 'FAKEJPEGDATA'
      && vecchia.length === 0 && dopoRiavvio.on && dopoRiavvio.folder === '/Idee';
    return { ok, info: { dopoAvvio, scrittePrima, dopo, dopoRiavvio, ideeNuova: j?.ideas.length, fotoNuova: !!files.get('/Idee/Allegati/foto.jpg'), toccataVecchia: vecchia } };
  } }));
  // N. ritorno alla cartella vecchia (cambio di chiave): il telefono ha TUTTE le idee e gli allegati, con percorsi della cartella nuova
  //    (comprese idee nate lì), e si ricollega alla cartella vecchia che ne contiene solo una parte. Nessun avviso, niente perso, niente doppioni,
  //    cartella nuova mai toccata.
  results.push(await scenario('N ritorno alla cartella vecchia', { files: remoteFixture(), prep: async page => {
    await page.evaluate(async () => {
      const now = Date.now(), N = '/Idee/Allegati/';
      for (const c of await DB.all('cats')) await DB.del('cats', c.id);
      await DB.putMany('cats', [{ id: 'c1', name: 'Cat A', color: '#4C7BD9', parentId: null, createdAt: now - 9e6 },
                                { id: 'c2', name: 'Cat B', color: '#5E9A84', parentId: 'c1', createdAt: now - 9e6 }]);
      const mk = (id, title, catId, t, blocks) => normalizeIdea({ id, title, text: '', catId, createdAt: t, updatedAt: t, blocks });
      const blob = (s, type) => new Blob([s], { type });
      await DB.putMany('ideas', [
        mk('i1', 'Idea testo', 'c1', now - 8e6, []),
        mk('i2', 'Idea foto', 'c2', now - 7e6, [{ id: 'b1', type: 'photo', mime: 'image/jpeg', remotePath: N + 'foto.jpg', blob: blob('FAKEJPEGDATA', 'image/jpeg') }]),
        mk('i3', 'Idea audio', 'c1', now - 6e6, [{ id: 'b2', type: 'audio', mime: 'audio/mpeg', remotePath: N + 'audio.mp3', blob: blob('FAKEAUDIO', 'audio/mpeg') }]),
        mk('n1', 'Nata nella nuova', null, now - 1e6, [{ id: 'b9', type: 'image', mime: 'image/jpeg', remotePath: N + 'test2.jpg', blob: blob('NUOVAFOTO', 'image/jpeg') }]),
      ]);
      // collegato alla cartella nuova con la chiave della nuova app
      await DB.setMeta('sync', { provider: 'dropbox', folder: '/Idee', appKey: 'chiave-nuova-app', auth: { refresh: 'r', access: 'x', exp: now + 1e7 }, lastSync: now - 1e5 });
    });
    await page.reload(); await page.waitForFunction(() => window.Sync && Sync.cfg);
  }, flow: async ({ page, writes, files, toasts }) => {
    await page.waitForTimeout(2500);
    const dopoAvvio = await page.evaluate(() => ({ on: Sync.on, folder: Sync.cfg.folder, avviso: document.body.innerText.includes('Dropbox aggiornato') }));
    const scrittePrima = writes.length;
    await page.evaluate(() => localStorage.setItem('idee-oauth', JSON.stringify({ verifier: 'v', state: 's1', provider: 'dropbox', reconnect: !!Sync.cfg?.folder })));
    await page.goto(BASE + '?code=abc&state=s1');
    await page.waitForSelector(`[data-folder="${FOLDER}"]`, { timeout: 10000 });
    await page.click(`[data-folder="${FOLDER}"]`);
    await page.waitForFunction(() => Sync.cfg.lastSync && !Sync.busy, null, { timeout: 10000 });
    await page.waitForTimeout(500);
    const st = await page.evaluate(() => ({ err: Sync.cfg.lastError, folder: Sync.cfg.folder, ideas: S.ideas.map(i => i.id).sort(), cats: S.cats.map(c => c.name).sort(),
      dialogo: document.querySelector('#dlg').open, blobs: S.ideas.flatMap(i => i.blocks.map(b => !!b.blob)) }));
    const j = JSON.parse(files.get(FOLDER + '/_app/idee.json'));
    const ids = j.ideas.map(i => i.id).sort(), catNames = j.cats.map(c => c.name).sort();
    const allegati = ['foto.jpg', 'audio.mp3', 'test2.jpg'].map(n => [n, files.get(FOLDER + '/Allegati/' + n)?.toString()]);
    const nuova = writes.filter(w => w.includes('/Idee'));
    const cancellazioni = writes.filter(w => w.includes('delete'));
    const ok = !dopoAvvio.on && dopoAvvio.avviso && scrittePrima === 0 && !st.err && !st.dialogo && st.folder === FOLDER
      && st.ideas.join() === 'i1,i2,i3,n1' && ids.join() === 'i1,i2,i3,n1' && st.cats.join() === 'Cat A,Cat B' && catNames.join() === 'Cat A,Cat B'
      && st.blobs.every(Boolean) && allegati[0][1] === 'FAKEJPEGDATA' && allegati[1][1] === 'FAKEAUDIO' && allegati[2][1] === 'NUOVAFOTO'
      && j.ideas.every(i => i.blocks.every(b => b.remotePath.startsWith(FOLDER + '/Allegati/'))) && nuova.length === 0 && cancellazioni.length === 0;
    return { ok, info: { dopoAvvio, scrittePrima, ...st, ideeNellaVecchia: ids, categorieNellaVecchia: catNames, allegati: allegati.map(([n, v]) => n + ':' + !!v), toccataNuova: nuova, cancellazioni } };
  } }));
  // D. utente nuovo, Dropbox vuoto: le categorie di esempio restano e vengono salvate
  results.push(await scenario('D Dropbox vuoto (utente nuovo)', { files: new Map(), check: async ({ state, files }) => {
    const j = JSON.parse(files.get(FOLDER + '/_app/idee.json') || '{"cats":[]}');
    const ok = state.cats.length === 10 && j.cats.length === 10 && !state.err;
    return { ok, info: { cats: state.cats.length, remoteCats: j.cats.length } };
  } }));
  // E. telefono già in uso (lastSync impostato) con idea nuova locale: unisce e carica come prima
  results.push(await scenario('E app nuova con un idea locale (primo collegamento)', { files: remoteFixture(), prep: async page => {
    await page.evaluate(async () => { const i = { id: 'loc1', title: 'Locale', text: 'x', catId: null, createdAt: Date.now(), updatedAt: Date.now(), blocks: [{ id: 'bx', type: 'photo', mime: 'image/png', blob: new Blob(['PNG'], { type: 'image/png' }) }] }; await DB.put('ideas', normalizeIdea(i)); });
  }, check: async ({ state, writes, files }) => {
    const j = JSON.parse(files.get(FOLDER + '/_app/idee.json'));
    // app con idee locali: le categorie di esempio sono state create al primo avvio; con dati remoti vengono tolte solo se mai usate
    const ok = state.ideas.length === 4 && j.ideas.length === 4 && writes.some(w => w.includes('/Allegati/')) && !state.err;
    return { ok, info: { ideas: state.ideas.length, remoteIdeas: j.ideas.length, cats: state.cats } };
  } }));
  // F. telefono già in uso (già sincronizzato, categorie vere senza contrassegno): non si tocca niente delle categorie
  results.push(await scenario('F telefono gia sincronizzato', { files: remoteFixture(), lastSync: Date.now() - 1e6, prep: async page => {
    await page.evaluate(async () => { const cs = (await DB.all('cats')).map(c => { delete c.seed; return c; }); await DB.putMany('cats', cs); });
  }, check: async ({ state, files }) => {
    const j = JSON.parse(files.get(FOLDER + '/_app/idee.json'));
    const ok = state.cats.length === 12 && j.cats.length === 12 && state.ideas.length === 3 && !state.err;
    return { ok, info: { cats: state.cats.length, remoteCats: j.cats.length } };
  } }));
  console.log('\nRISULTATO:', results.every(Boolean) ? 'TUTTI OK' : 'CI SONO ERRORI', results);
})();
