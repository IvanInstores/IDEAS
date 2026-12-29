// Collaudo del collegamento a Google Drive con un Google Drive FINTO (nessun accesso a Google né a Dropbox veri).
// Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/gdrive-test.js
// Il Drive finto imita il permesso «drive.file»: l'app vede solo i file creati da lei.
const { chromium } = require('playwright'); const BASE = 'http://localhost:8765/';
const FOLDER_T = 'application/vnd.google-apps.folder';

// ---------- Google Drive finto ----------
function fakeDrive() {
  const files = new Map(); let n = 0, clock = 0;
  const D = { files, log: [], refreshFails: false, appFiles: () => [...files.values()].filter(f => !f.external) };
  D.lag = 0;   // ritardo della ricerca di Drive: le cose nuove compaiono nelle ricerche dopo D.lag millisecondi
  D.add = (o) => { const f = { id: 'f' + (++n), trashed: false, createdTime: ++clock, visibleAt: Date.now() + D.lag, data: Buffer.alloc(0), ...o }; files.set(f.id, f); return f; };
  D.path = f => { const p = []; let x = f; while (x) { p.unshift(x.name); x = files.get(x.parents[0]); } return '/' + p.join('/'); };
  D.byPath = (p, all) => [...files.values()].filter(f => !f.trashed && (all || !f.external) && D.path(f) === p);
  const visible = f => !f.external;   // drive.file: solo ciò che ha creato l'app
  D.route = async (route) => {
    const r = route.request(), u = new URL(r.url()), m = r.method();
    if (u.host === 'accounts.google.com') { D.authUrl = u; return route.fulfill({ body: '<html>login Google finto</html>', contentType: 'text/html' }); }
    if (u.host === 'oauth2.googleapis.com' || u.pathname === '/gtoken') {
      if (u.pathname === '/gtoken') D.viaServer = (D.viaServer || 0) + 1;
      if (u.pathname === '/revoke') { D.log.push('revoke'); return route.fulfill({ json: {} }); }
      const b = new URLSearchParams(r.postData() || '');
      D.log.push('token ' + b.get('grant_type'));
      if (b.get('client_secret')) D.secretSent = true;
      if (b.get('grant_type') === 'authorization_code') return route.fulfill({ json: { access_token: 'gx', refresh_token: 'gr', expires_in: 3600, token_type: 'Bearer' } });
      if (D.refreshFails) return route.fulfill({ status: 400, json: { error: 'invalid_grant' } });
      return route.fulfill({ json: { access_token: 'gx2', expires_in: 3600 } });
    }
    if (!/^Bearer gx/.test(r.headers()['authorization'] || '')) return route.fulfill({ status: 401, json: {} });
    const mm = u.pathname.match(/^\/(upload\/)?drive\/v3\/files(?:\/([^/]+))?$/);
    if (!mm) return route.fulfill({ status: 404, json: {} });
    const [, up, id] = mm;
    if (!id && m === 'GET') {           // elenco con q
      const q = u.searchParams.get('q');
      const name = (q.match(/name = '((?:\\.|[^'\\])*)'/) || [])[1]?.replace(/\\(.)/g, '$1');
      const parent = (q.match(/'([^']+)' in parents/) || [])[1];
      const wantFolder = /mimeType = 'application\/vnd.google-apps.folder'/.test(q), noFolder = /mimeType != /.test(q);
      D.log.push('list ' + (name || '*'));
      const pf = parent && parent !== 'root' && files.get(parent);
      if (pf && Date.now() < pf.visibleAt) return route.fulfill({ status: 404, json: { error: { message: 'File not found: ' + parent } } });
      const out = [...files.values()].filter(f => visible(f) && !f.trashed && Date.now() >= f.visibleAt && (parent === undefined || f.parents[0] === parent) && (name === undefined || f.name === name)
        && (!wantFolder || f.mimeType === FOLDER_T) && (!noFolder || f.mimeType !== FOLDER_T)).sort((a, b) => a.createdTime - b.createdTime);
      return route.fulfill({ json: { files: out.map(f => ({ id: f.id, name: f.name })) } });
    }
    if (!id && m === 'POST' && !up) {   // nuova cartella
      const b = JSON.parse(r.postData()); D.log.push('mkdir ' + b.name);
      if (b.parents[0] !== 'root' && !files.get(b.parents[0])) return route.fulfill({ status: 404, json: {} });
      const f = D.add({ name: b.name, parents: b.parents, mimeType: b.mimeType });
      return route.fulfill({ json: { id: f.id } });
    }
    if (!id && m === 'POST' && up) {    // nuovo file (multipart)
      const buf = r.postDataBuffer(), bd = '--' + r.headers()['content-type'].split('boundary=')[1];
      const parts = []; let i = buf.indexOf(bd);
      while (i >= 0) { const j = buf.indexOf(bd, i + bd.length); if (j < 0) break; parts.push(buf.slice(i + bd.length + 2, j - 2)); i = j; }
      const split = p => { const k = p.indexOf('\r\n\r\n'); return { head: p.slice(0, k).toString(), body: p.slice(k + 4) }; };
      const meta = JSON.parse(split(parts[0]).body.toString()), media = split(parts[1]);
      if (!files.get(meta.parents[0])) return route.fulfill({ status: 404, json: {} });
      const f = D.add({ name: meta.name, parents: meta.parents, mimeType: (media.head.match(/Content-Type: (.*)/) || [])[1], data: media.body });
      D.log.push('create ' + D.path(f));
      return route.fulfill({ json: { id: f.id } });
    }
    const f = files.get(id);
    if (!f || !visible(f)) return route.fulfill({ status: 404, json: {} });
    if (m === 'GET' && u.searchParams.get('alt') === 'media') { D.log.push('download ' + D.path(f)); return route.fulfill({ body: f.data }); }
    if (m === 'GET') return route.fulfill({ json: { id: f.id, trashed: f.trashed } });
    if (m === 'PATCH' && up) { f.data = r.postDataBuffer(); D.log.push('update ' + D.path(f)); return route.fulfill({ json: { id } }); }
    if (m === 'PATCH') { const b = JSON.parse(r.postData()); if (b.trashed) { f.trashed = true; D.log.push('trash ' + D.path(f)); } return route.fulfill({ json: { id } }); }
    if (m === 'DELETE') { D.log.push('DELETE ' + D.path(f)); files.delete(id); return route.fulfill({ status: 204, body: '' }); }
    return route.fulfill({ status: 400, json: {} });
  };
  return D;
}

// ---------- Dropbox finto minimo (solo per il passaggio) ----------
function fakeDropbox() {
  const files = new Map(), X = { files, writes: [] };
  X.route = async route => {
    const r = route.request(), u = new URL(r.url());
    if (u.pathname === '/oauth2/token') return route.fulfill({ json: { access_token: 'x', refresh_token: 'r', expires_in: 14400 } });
    const arg = r.headers()['dropbox-api-arg'] ? JSON.parse(r.headers()['dropbox-api-arg']) : null;
    if (u.pathname === '/2/files/download') { const f = files.get(arg.path.toLowerCase()); return f ? route.fulfill({ body: f }) : route.fulfill({ status: 409, json: { error_summary: 'path/not_found/' } }); }
    if (u.pathname === '/2/files/upload') { X.writes.push('upload ' + arg.path); files.set(arg.path.toLowerCase(), r.postDataBuffer()); return route.fulfill({ json: { path_display: arg.path } }); }
    X.writes.push(u.pathname); return route.fulfill({ json: {} });
  };
  return X;
}

async function page(browser, D, X, { clientId = 'cid-test', url = BASE } = {}) {
  const ctx = await browser.newContext({ serviceWorkers: 'block' });
  await ctx.addInitScript(id => { Object.defineProperty(self, 'IDEE_CONFIG', { configurable: true, set(v) { Object.defineProperty(self, 'IDEE_CONFIG', { value: { ...v, googleClientId: id }, writable: true }); } }); }, clientId);
  await ctx.route(/accounts\.google\.com|googleapis\.com|workers\.dev\/gtoken/, D.route);
  const other = [];
  await ctx.route(/dropboxapi\.com/, X ? X.route : (rt => { other.push(rt.request().url()); rt.fulfill({ status: 500, body: '' }); }));
  const p = await ctx.newPage(); const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  await p.goto(url); await p.waitForFunction(() => window.Sync && Sync.cfg);
  return { ctx, p, errors, other };
}
const seedIdeas = p => p.evaluate(async () => {
  const t = Date.now();
  const mk = (id, title, blocks) => normalizeIdea({ id, title, text: 'testo ' + id, catId: S.cats[0]?.id, createdAt: t - 5000, updatedAt: t - 5000, blocks, status: 'valutazione' });
  const ideas = [mk('g1', 'Solo testo', []),
    mk('g2', "Con foto e l'apostrofo", [{ id: 'gb1', type: 'image', mime: 'image/jpeg', blob: new Blob(['FOTO-111'], { type: 'image/jpeg' }) },
                                       { id: 'gb2', type: 'audio', mime: 'audio/webm', blob: new Blob(['AUDIO-222'], { type: 'audio/webm' }) }])];
  await DB.putMany('ideas', ideas); S.ideas.push(...ideas); renderList();
});
const setDrive = (p, extra = {}) => p.evaluate(e => DB.setMeta('sync', { provider: 'gdrive', folder: '/09 - IDEE', auth: { refresh: 'gr', access: 'gx', exp: Date.now() + 3e6 }, appKey: 'cid-test', lastSync: Date.now() - 1e6, ...e }), extra);
const waitSync = (p, n) => p.waitForFunction(n => !Sync.busy && Sync.log.length >= n, n, { timeout: 20000 });
const confirm = async p => { await p.waitForSelector('#dlg[open]'); await p.click('#dlgOk'); };
// dalla versione 36, con un cloud collegato gli altri stanno sotto «Altri cloud» (chiuso): lo si apre come farebbe l'utente
const altri = async p => { if (await p.$('#syncPanel details.others:not([open])')) { await p.click('#syncPanel details.others summary'); await p.waitForTimeout(100); } };

(async () => {
  const b = await chromium.launch(), r = {}, ok = (k, v) => { r[k] = v; if (v !== true) console.log('  ✗', k); };
  const D = fakeDrive();

  // A. collegamento da zero dal telefono: login Google (finto), cartella creata dall'app, prima sincronizzazione
  {
    const { ctx, p, errors, other } = await page(b, D);
    await seedIdeas(p);
    await p.evaluate(() => GoogleDrive.connect()).catch(() => {});
    await p.waitForTimeout(500);
    const au = D.authUrl;
    ok('A1 login Google: permesso drive.file, PKCE S256, offline, ritorno all\'app', !!au && au.searchParams.get('scope') === 'https://www.googleapis.com/auth/drive.file'
      && au.searchParams.get('code_challenge_method') === 'S256' && au.searchParams.get('access_type') === 'offline' && au.searchParams.get('client_id') === 'cid-test'
      && au.searchParams.get('redirect_uri') === BASE);
    await p.goto(BASE + '?code=CODICE&state=' + au.searchParams.get('state'));
    await p.waitForSelector('#wizNew');
    ok('A2 nome proposto per la cartella: «09 - IDEE»', await p.inputValue('#wizNew') === '09 - IDEE');
    await p.click('[data-go="mkdir"]');
    await p.waitForFunction(() => Sync.cfg.lastSync && !Sync.busy, null, { timeout: 20000 });
    ok('A3 l\'app non invia mai il «client secret»; l\'accesso passa dal server dei promemoria', !D.secretSent && D.viaServer > 0);
    const json = D.byPath('/09 - IDEE/_app/idee.json')[0], md = D.byPath('/09 - IDEE/Elenco idee.md')[0];
    const att = D.appFiles().filter(f => !f.trashed && D.path(f).startsWith('/09 - IDEE/Allegati/'));
    ok('A4 su Drive: cartella 09 - IDEE con _app/idee.json, Elenco idee.md e i 2 allegati', !!json && !!md && att.length === 2 && D.byPath('/09 - IDEE').length === 1);
    const data = json && JSON.parse(json.data.toString());
    ok('A5 idee.json: 2 idee, allegati con percorso nella cartella Allegati di Drive', data?.ideas.length === 2 && data.ideas.find(i => i.id === 'g2').blocks.every(x => x.remotePath.startsWith('/09 - IDEE/Allegati/')));
    ok('A6 contenuto degli allegati identico', att.map(f => f.data.toString()).sort().join() === 'AUDIO-222,FOTO-111');
    await p.reload(); await waitSync(p, 1);
    ok('A7 dopo il riavvio resta collegato (chiave di Google ricordata) e sincronizza', await p.evaluate(() => Sync.on && Sync.cfg.provider === 'gdrive' && !Sync.cfg.lastError && Sync.cfg.appKey === 'cid-test'));
    ok('A8 nessuna richiesta a Dropbox, nessun errore', other.length === 0 && errors.length === 0);
    await ctx.close();
  }

  // B. secondo telefono vuoto: riceve idee e allegati da Drive
  {
    const { ctx, p, errors } = await page(b, D);
    await setDrive(p, { lastSync: null }); await p.reload(); await waitSync(p, 1);
    const st = await p.evaluate(async () => ({ err: Sync.cfg.lastError, ideas: S.ideas.map(i => i.id).sort().join(), blobs: await Promise.all((S.ideas.find(i => i.id === 'g2')?.blocks || []).map(x => x.blob.text())) }));
    ok('B1 secondo telefono: 2 idee ricevute con gli allegati giusti', !st.err && st.ideas === 'g1,g2' && st.blobs.sort().join() === 'AUDIO-222,FOTO-111');
    // C. cancellazione: allegato nel Cestino di Drive, solo dopo aver aggiornato l'elenco
    D.log.length = 0;
    await p.evaluate(async () => { const dead = S.ideas.find(i => i.id === 'g2'); await DB.del('ideas', 'g2'); S.ideas = S.ideas.filter(i => i.id !== 'g2'); renderList(); Sync.tombstone('g2', dead.blocks.filter(x => x.remotePath).map(x => x.remotePath)); });
    await p.evaluate(() => Sync.run('manual')); await p.waitForFunction(() => !Sync.busy);
    const trashed = D.appFiles().filter(f => f.trashed).map(f => D.path(f));
    const iJson = D.log.findIndex(l => l === 'update /09 - IDEE/_app/idee.json'), iTrash = D.log.findIndex(l => l.startsWith('trash '));
    ok('C1 idea cancellata: i 2 allegati vanno nel Cestino di Drive (non cancellati per sempre)', trashed.length === 2 && !D.log.some(l => l.startsWith('DELETE')));
    ok('C2 il Cestino arriva solo dopo l\'aggiornamento dell\'elenco', iJson >= 0 && iTrash > iJson);
    ok('C3 idee.json non elenca più l\'idea cancellata', JSON.parse(D.byPath('/09 - IDEE/_app/idee.json')[0].data.toString()).ideas.map(i => i.id).join() === 'g1');
    // D. niente doppioni dopo più giri; una copia esterna (es. fatta da un'altra chat) con lo stesso nome non viene vista né toccata
    const ext = D.add({ name: '09 - IDEE', parents: ['root'], mimeType: FOLDER_T, external: true });
    const extJson = D.add({ name: 'idee.json', parents: [ext.id], mimeType: 'application/json', external: true, data: Buffer.from('COPIA ESTERNA') });
    for (let k = 0; k < 3; k++) { await p.evaluate(() => Sync.run('manual')); await p.waitForFunction(() => !Sync.busy); }
    const names = D.appFiles().filter(f => !f.trashed).map(f => D.path(f)), dup = names.filter((x, i) => names.indexOf(x) !== i);
    ok('D1 dopo 3 giri nessun file o cartella doppia', dup.length === 0);
    ok('D2 la copia esterna con lo stesso nome resta intatta e ignorata', extJson.data.toString() === 'COPIA ESTERNA' && !extJson.trashed && await p.evaluate(() => !Sync.cfg.lastError));
    // F. accesso scaduto
    await p.evaluate(() => { Sync.cfg.auth.exp = 0; Sync.cfg.auth.access = null; });
    D.refreshFails = true; await p.evaluate(() => Sync.run('manual')); await p.waitForFunction(() => !Sync.busy); D.refreshFails = false;
    ok('F1 accesso scaduto: messaggio chiaro e pulsante «Accedi di nuovo»', await p.evaluate(() => /Accesso scaduto: ricollega Google Drive/.test(Sync.cfg.lastError) && !!document.querySelector('[data-sync="relogin"]')));
    ok('B2 nessun errore nella pagina', errors.length === 0);
    await ctx.close();
  }

  // E. passaggio da Dropbox a Google Drive (stessa cartella «09 - IDEE»), poi ritorno a Dropbox
  {
    const D2 = fakeDrive(), X = fakeDropbox();
    const { ctx, p, errors } = await page(b, D2, X);
    await seedIdeas(p);
    await p.evaluate(() => DB.setMeta('sync', { provider: 'dropbox', folder: '/09 - IDEE', auth: { refresh: 'r', access: 'x', exp: Date.now() + 1e7 }, appKey: self.IDEE_CONFIG.dropboxAppKey, lastSync: null }));
    await p.reload(); await waitSync(p, 1);
    const dbxFiles = [...X.files.keys()].sort();
    ok('E1 prima: tutto su Dropbox (idee.json, elenco, 2 allegati)', dbxFiles.length === 4 && await p.evaluate(() => !Sync.cfg.lastError));
    await p.click('#btnSettings'); await p.waitForTimeout(200);
    await altri(p);
    ok('E2 nel pannello c\'è «Passa a Google Drive»', await p.evaluate(() => !!document.querySelector('[data-sync="switch"][data-p="gdrive"]')));
    const nW = X.writes.length;
    await p.click('[data-sync="switch"][data-p="gdrive"]'); await confirm(p);
    for (let k = 0; k < 100 && !D2.authUrl; k++) await new Promise(res => setTimeout(res, 200));
    const au = D2.authUrl;
    ok('E3 prima del passaggio: un giro con Dropbox, poi login Google', !!au && X.writes.length > nW);
    const snap = JSON.stringify([...X.files.entries()].map(([k, v]) => [k, v.toString('base64')])), wAfter = X.writes.length;
    await p.goto(BASE + '?code=CODICE2&state=' + au.searchParams.get('state'));
    await p.waitForSelector('#wizNew'); await p.click('[data-go="mkdir"]');
    await p.waitForFunction(() => Sync.cfg.lastSync && !Sync.busy, null, { timeout: 20000 });
    const att = D2.appFiles().filter(f => !f.trashed && D2.path(f).startsWith('/09 - IDEE/Allegati/'));
    ok('E4 dopo il passaggio: su Drive idee.json, elenco e i 2 allegati ricaricati (anche con lo stesso nome di cartella)', !!D2.byPath('/09 - IDEE/_app/idee.json')[0] && !!D2.byPath('/09 - IDEE/Elenco idee.md')[0] && att.length === 2);
    ok('E5 Dropbox non toccato dopo il passaggio (nessuna scrittura, file identici)', X.writes.length === wAfter && JSON.stringify([...X.files.entries()].map(([k, v]) => [k, v.toString('base64')])) === snap);
    ok('E6 Dropbox «messo da parte», non scollegato (nessuna revoca)', await p.evaluate(() => Sync.cfg.parked?.provider === 'dropbox' && !!Sync.cfg.parked.auth?.refresh) && !X.writes.some(w => /revoke/.test(w)));
    await p.click('[data-go="close"]'); await p.waitForTimeout(200);
    await p.click('#btnSettings'); await p.waitForTimeout(200);
    await altri(p);
    ok('E7 pannello: Google Drive attivo, Dropbox «Messo da parte» con «Torna a Dropbox»', await p.evaluate(() => /Messo da parte/.test(document.querySelector('#syncPanel').innerText) && !!document.querySelector('[data-sync="switch"][data-p="dropbox"]')));
    await p.click('[data-sync="switch"][data-p="dropbox"]'); await confirm(p);
    await p.waitForFunction(() => Sync.cfg.provider === 'dropbox' && Sync.on && !Sync.busy && Sync.cfg.lastSync, null, { timeout: 20000 });
    ok('E8 ritorno a Dropbox senza nuovo login; Google Drive messo da parte', await p.evaluate(() => !Sync.cfg.lastError && Sync.cfg.parked?.provider === 'gdrive'));
    ok('E9 nessun errore nella pagina', errors.length === 0);
    await ctx.close();
  }

  // G. senza Client ID (come oggi su main): Google Drive resta «In arrivo», nessun pulsante per passare
  {
    const X = fakeDropbox(), D3 = fakeDrive();
    const { ctx, p, errors } = await page(b, D3, X, { clientId: '' });
    await p.evaluate(() => DB.setMeta('sync', { provider: 'dropbox', folder: '/09 - IDEE', auth: { refresh: 'r', access: 'x', exp: Date.now() + 1e7 }, appKey: self.IDEE_CONFIG.dropboxAppKey, lastSync: Date.now() - 1e6 }));
    await p.reload(); await waitSync(p, 1);
    await p.click('#btnSettings'); await p.waitForTimeout(200);
    await altri(p);
    const t = await p.evaluate(() => document.querySelector('#syncPanel').innerText);
    ok('G1 senza Client ID: «Google Drive – In arrivo», nessun «Passa a»', /Google Drive\s*Da attivare\s*In arrivo/.test(t) && !(await p.$('[data-sync="switch"]')));
    ok('G2 Dropbox funziona come prima', await p.evaluate(() => Sync.on && !Sync.cfg.lastError));
    ok('G3 nessuna richiesta a Google', D3.log.length === 0 && errors.length === 0);
    await ctx.close();
  }

  // I. passaggio interrotto: il login Google non riesce (annullato o rifiutato) → si torna a Dropbox senza perdere niente
  for (const how of ['annullato', 'token rifiutato']) {
    const D4 = fakeDrive(), X = fakeDropbox();
    if (how === 'token rifiutato') { const orig = D4.route; D4.route = async rt => { const u = new URL(rt.request().url()); if (u.pathname === '/gtoken' || (u.host === 'oauth2.googleapis.com' && u.pathname === '/token')) return rt.fulfill({ status: 400, json: { error: 'invalid_request', error_description: 'client_secret is missing.' } }); return orig(rt); }; }
    const { ctx, p, errors } = await page(b, D4, X);
    await seedIdeas(p);
    await p.evaluate(() => DB.setMeta('sync', { provider: 'dropbox', folder: '/09 - IDEE', auth: { refresh: 'r', access: 'x', exp: Date.now() + 1e7 }, appKey: self.IDEE_CONFIG.dropboxAppKey, lastSync: null }));
    await p.reload(); await waitSync(p, 1);
    await p.click('#btnSettings'); await p.waitForTimeout(200);
    await altri(p);
    await p.click('[data-sync="switch"][data-p="gdrive"]'); await confirm(p);
    for (let k = 0; k < 100 && !D4.authUrl; k++) await new Promise(res => setTimeout(res, 200));
    const st = D4.authUrl.searchParams.get('state');
    await p.goto(BASE + (how === 'annullato' ? '?error=access_denied&state=' + st : '?code=CODICE&state=' + st));
    await p.waitForFunction(() => window.Sync && Sync.cfg && !Sync.busy); await p.waitForTimeout(500);
    if (await p.$('#wizard:not([hidden]) [data-go="close"]')) await p.click('#wizard:not([hidden]) [data-go="close"]');
    await p.waitForTimeout(200);
    if (!(await p.evaluate(() => !document.querySelector('#settings').hidden))) { await p.click('#btnSettings'); await p.waitForTimeout(200); }
    ok(`I1 login ${how}: niente collegato, «Torna a Dropbox» disponibile`, await p.evaluate(() => !Sync.on && Sync.cfg.parked?.provider === 'dropbox' && !!document.querySelector('[data-sync="switch"][data-p="dropbox"]')));
    const before = await p.evaluate(() => S.ideas.length);
    await p.click('[data-sync="switch"][data-p="dropbox"]'); await confirm(p);
    await p.waitForFunction(() => Sync.cfg.provider === 'dropbox' && Sync.on && !Sync.busy && Sync.cfg.lastSync, null, { timeout: 20000 });
    ok(`I2 login ${how}: di nuovo su Dropbox, sincronizzazione OK, idee tutte presenti`, await p.evaluate(n => !Sync.cfg.lastError && S.ideas.length === n && S.ideas.length === 2, before));
    ok(`I3 login ${how}: nessun errore nella pagina`, errors.length === 0);
    await ctx.close();
  }

  // J. L'utente sposta a mano «09 - IDEE» dentro «00 - ARCHIVIO» (cartella non creata dall'app): l'app la ritrova, niente cartella nuova
  {
    const arch = D.add({ name: '00 - ARCHIVIO', parents: ['root'], mimeType: FOLDER_T, external: true });
    const top = D.byPath('/09 - IDEE')[0]; top.parents = [arch.id];
    const { ctx, p, errors } = await page(b, D);
    await setDrive(p); await p.reload(); await waitSync(p, 1);
    await p.evaluate(async () => { const t = Date.now(); const i = normalizeIdea({ id: 'g9', title: 'Dopo lo spostamento', text: 'x', createdAt: t, updatedAt: t, blocks: [] }); await DB.put('ideas', i); S.ideas.push(i); });
    await p.evaluate(() => Sync.run('manual')); await p.waitForFunction(() => !Sync.busy);
    const json = D.byPath('/00 - ARCHIVIO/09 - IDEE/_app/idee.json', true)[0];
    ok('J1 cartella spostata in 00 - ARCHIVIO: l\'app la ritrova e scrive lì', !!json && JSON.parse(json.data.toString()).ideas.some(i => i.id === 'g9') && await p.evaluate(() => !Sync.cfg.lastError));
    ok('J2 nessuna nuova «09 - IDEE» creata nella radice', D.appFiles().filter(f => !f.trashed && f.name === '09 - IDEE').length === 1);
    // telefono nuovo: nel collegamento guidato trova la cartella spostata
    const q2 = await page(b, D);
    await q2.p.evaluate(() => DB.setMeta('sync', { provider: 'gdrive', folder: null, auth: { refresh: 'gr', access: 'gx', exp: Date.now() + 3e6 }, appKey: 'cid-test' }));
    await q2.p.reload(); await q2.p.waitForFunction(() => window.Sync && Sync.cfg);
    await q2.p.evaluate(() => Wizard.open('folder')); await q2.p.waitForSelector('[data-folder]');
    const list = await q2.p.$$eval('[data-folder]', els => els.map(e => e.dataset.folder));
    ok('J3 telefono nuovo: il collegamento guidato propone «09 - IDEE» (non Allegati né _app)', list.join() === '/09 - IDEE');
    await q2.p.click('[data-folder="/09 - IDEE"]'); await q2.p.waitForFunction(() => Sync.cfg.lastSync && !Sync.busy, null, { timeout: 20000 });
    ok('J4 telefono nuovo: riceve tutte le idee dalla cartella spostata', await q2.p.evaluate(() => !Sync.cfg.lastError && S.ideas.some(i => i.id === 'g9') && S.ideas.some(i => i.id === 'g1')));
    ok('J5 nessun errore nella pagina', errors.length === 0 && q2.errors.length === 0);
    await ctx.close(); await q2.ctx.close();
  }

  // K. ritardo della ricerca di Drive (com'è successo dal vivo il 15/12): niente doppioni
  {
    const D5 = fakeDrive(); D5.lag = 2500;
    const { ctx, p, errors } = await page(b, D5);
    await seedIdeas(p);
    await p.evaluate(() => GoogleDrive.connect()).catch(() => {});
    for (let k = 0; k < 50 && !D5.authUrl; k++) await new Promise(res => setTimeout(res, 100));
    await p.goto(BASE + '?code=CODICE&state=' + D5.authUrl.searchParams.get('state'));
    await p.waitForSelector('#wizNew');
    await p.evaluate(() => { const x = document.querySelector('[data-go="mkdir"]'); x.click(); x.click(); });   // doppio tocco su «Crea»
    const done = () => p.waitForFunction(() => !Sync.busy && (Sync.cfg.lastSync || Sync.cfg.lastError), null, { timeout: 30000 }).catch(() => {});
    await done();
    for (let k = 0; k < 3; k++) { await p.evaluate(() => Sync.run('manual')); await done(); }
    const live = D5.appFiles().filter(f => !f.trashed), paths = live.map(f => D5.path(f)).sort();
    const dup = paths.filter((x, i) => paths.indexOf(x) !== i);
    ok('K1 con il ritardo della ricerca: una sola «09 - IDEE», nessun doppione dopo 4 giri ravvicinati', live.filter(f => f.name === '09 - IDEE').length === 1 && dup.length === 0);
    ok('K2 tutto nella stessa cartella: idee.json, elenco e 2 allegati', paths.includes('/09 - IDEE/_app/idee.json') && paths.includes('/09 - IDEE/Elenco idee.md') && paths.filter(x => x.startsWith('/09 - IDEE/Allegati/')).length === 2);
    await p.reload(); await waitSync(p, 1).catch(() => {}); await p.evaluate(() => Sync.run('manual')); await done();
    const paths2 = D5.appFiles().filter(f => !f.trashed).map(f => D5.path(f)).sort();
    ok('K3 dopo il riavvio (id ricordati): ancora nessun doppione', JSON.stringify(paths2) === JSON.stringify(paths) && await p.evaluate(() => !Sync.cfg.lastError));
    ok('K4 nessun errore nella pagina', errors.length === 0);
    await ctx.close();
  }
  // L. il Drive di oggi: due «09 - IDEE» (elenco in una, idee.json nell'altra). L'app usa sempre la più vecchia, senza crearne altre
  {
    const D6 = fakeDrive();
    const A = D6.add({ name: '09 - IDEE', parents: ['root'], mimeType: FOLDER_T });
    const B = D6.add({ name: '09 - IDEE', parents: ['root'], mimeType: FOLDER_T });
    const bApp = D6.add({ name: '_app', parents: [B.id], mimeType: FOLDER_T });
    D6.add({ name: 'idee.json', parents: [bApp.id], mimeType: 'application/json', data: Buffer.from(JSON.stringify({ app: 'idee', version: 2, cats: [], ideas: [], deleted: {}, deletedCats: {} })) });
    D6.add({ name: 'Elenco idee.md', parents: [A.id], mimeType: 'text/markdown', data: Buffer.from('# Idee') });
    const { ctx, p, errors } = await page(b, D6);
    await seedIdeas(p); await setDrive(p); await p.reload(); await waitSync(p, 1);
    for (let k = 0; k < 2; k++) { await p.evaluate(() => Sync.run('manual')); await p.waitForFunction(() => !Sync.busy); }
    const json = D6.byPath('/09 - IDEE/_app/idee.json').filter(f => f.parents[0] !== bApp.id);
    const inA = json.length === 1 && (() => { let x = json[0]; while (x.parents[0] !== 'root') x = D6.files.get(x.parents[0]); return x.id === A.id; })();
    ok('L1 due cartelle con lo stesso nome: l\'app scrive sempre nella più vecchia, con tutte le idee', inA && JSON.parse(json[0].data.toString()).ideas.length === 2);
    ok('L2 nessuna terza cartella creata, nessun errore', D6.appFiles().filter(f => f.name === '09 - IDEE').length === 2 && errors.length === 0 && await p.evaluate(() => !Sync.cfg.lastError));
    await ctx.close();
  }

  // H. sola lettura con Google Drive: legge ma non scrive niente
  {
    const { ctx, p, errors } = await page(b, D);
    await setDrive(p, { lastSync: null });
    D.log.length = 0;
    await p.goto(BASE + '?sololettura=1'); await waitSync(p, 1);
    const writes = D.log.filter(l => /^(create|update|trash|mkdir|DELETE)/.test(l));
    ok('H1 sola lettura su Drive: idee ricevute, nessuna scrittura', writes.length === 0 && await p.evaluate(() => S.ideas.some(i => i.id === 'g1') && !Sync.cfg.lastError));
    ok('H2 nessun errore nella pagina', errors.length === 0);
    await ctx.close();
  }

  const fail = Object.entries(r).filter(([, v]) => v !== true);
  console.log(JSON.stringify(r, null, 1));
  console.log(fail.length ? 'GOOGLE DRIVE: FALLITO ' + fail.map(x => x[0]).join('; ') : 'GOOGLE DRIVE: OK'); await b.close();
})();
