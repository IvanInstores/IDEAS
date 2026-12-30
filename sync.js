/* Idee — sincronizzazione cloud.
   Provider: Dropbox (OAuth PKCE, nessun server) e Google Drive (permesso ristretto drive.file; vede solo ciò che crea l'app). OneDrive: da attivare.
   Struttura nella cartella scelta (default "/09 - IDEE"):
     Elenco idee.md          → elenco leggibile da PC
     Allegati/…              → foto, video, audio, disegni con nomi leggibili
     _app/idee.json          → dati per l'app (non modificare a mano)
*/
'use strict';

const CONFIG = window.IDEE_CONFIG || {};
const REDIRECT = location.origin + location.pathname;

const b64url = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const asciiJson = o => JSON.stringify(o).replace(/[\u007f-￿]/g, c => '\\u' + ('000' + c.charCodeAt(0).toString(16)).slice(-4));
const safeName = t => (t || '').replace(/[\\/:*?"<>|#%\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 50);

/* ---------------- Dropbox ---------------- */
const Dropbox = {
  id: 'dropbox',
  label: 'Dropbox',
  appKey() { return CONFIG.dropboxAppKey || ''; },
  async connect() {
    const key = this.appKey();
    if (!key) throw new Error('nokey');
    const verifier = b64url(crypto.getRandomValues(new Uint8Array(48)));
    const challenge = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
    const state = b64url(crypto.getRandomValues(new Uint8Array(12)));
    localStorage.setItem('idee-oauth', JSON.stringify({ verifier, state, provider: 'dropbox', reconnect: !!Sync.cfg?.folder }));
    const u = new URL('https://www.dropbox.com/oauth2/authorize');
    Object.entries({ client_id: key, response_type: 'code', code_challenge: challenge, code_challenge_method: 'S256',
      token_access_type: 'offline', redirect_uri: REDIRECT, state }).forEach(([k, v]) => u.searchParams.set(k, v));
    location.href = u.toString();
  },
  async finish(code, pending) {
    const body = new URLSearchParams({ code, grant_type: 'authorization_code', code_verifier: pending.verifier, client_id: this.appKey(), redirect_uri: REDIRECT });
    const r = await fetch('https://api.dropboxapi.com/oauth2/token', { method: 'POST', body });
    if (!r.ok) throw new Error('token ' + r.status);
    const t = await r.json();
    return { refresh: t.refresh_token, access: t.access_token, exp: Date.now() + (t.expires_in - 60) * 1000, account: t.account_id };
  },
  async token(auth) {
    if (auth.access && auth.exp > Date.now()) return auth.access;
    const body = new URLSearchParams({ grant_type: 'refresh_token', refresh_token: auth.refresh, client_id: this.appKey() });
    const r = await fetch('https://api.dropboxapi.com/oauth2/token', { method: 'POST', body });
    if (r.status === 400 || r.status === 401) throw new Error('auth');
    if (!r.ok) throw new Error('token ' + r.status);
    const t = await r.json();
    auth.access = t.access_token; auth.exp = Date.now() + (t.expires_in - 60) * 1000;
    await Sync.saveAuth();
    return auth.access;
  },
  async rpc(auth, ep, arg) {
    const r = await fetch('https://api.dropboxapi.com/2/' + ep, { method: 'POST',
      headers: { Authorization: 'Bearer ' + await this.token(auth), 'Content-Type': 'application/json' }, body: JSON.stringify(arg) });
    if (r.status === 409) return null;
    if (r.status === 401) throw new Error('auth');
    if (!r.ok) throw new Error(ep + ' ' + r.status);
    return r.json();
  },
  async upload(auth, path, blob) {
    const r = await fetch('https://content.dropboxapi.com/2/files/upload', { method: 'POST',
      headers: { Authorization: 'Bearer ' + await this.token(auth), 'Content-Type': 'application/octet-stream',
        'Dropbox-API-Arg': asciiJson({ path, mode: 'overwrite', mute: true, autorename: false }) }, body: blob });
    if (r.status === 401) throw new Error('auth');
    if (!r.ok) throw new Error('upload ' + r.status);
    return r.json();
  },
  async download(auth, path) {
    const r = await fetch('https://content.dropboxapi.com/2/files/download', { method: 'POST',
      headers: { Authorization: 'Bearer ' + await this.token(auth), 'Dropbox-API-Arg': asciiJson({ path }) } });
    if (r.status === 409) return null;
    if (r.status === 401) throw new Error('auth');
    if (!r.ok) throw new Error('download ' + r.status);
    return r.blob();
  },
  remove(auth, path) { return this.rpc(auth, 'files/delete_v2', { path }); },
  async folders(auth) {
    let r = await this.rpc(auth, 'files/list_folder', { path: '', recursive: false, limit: 500 });
    const out = [];
    while (r) {
      out.push(...r.entries.filter(e => e['.tag'] === 'folder').map(e => e.path_display));
      r = r.has_more ? await this.rpc(auth, 'files/list_folder/continue', { cursor: r.cursor }) : null;
    }
    return out.sort((a, b) => a.localeCompare(b, 'it'));
  },
  async mkdir(auth, path) { await this.rpc(auth, 'files/create_folder_v2', { path, autorename: false }); },
  async revoke(auth) { try { await fetch('https://api.dropboxapi.com/2/auth/token/revoke', { method: 'POST', headers: { Authorization: 'Bearer ' + await this.token(auth) } }); } catch {} },
};

/* ---------------- Google Drive ----------------
   Permesso «drive.file»: l'app vede solo cartelle e file creati da lei (mai il resto del Drive).
   Drive lavora con id, non con percorsi: qui i percorsi (/09 - IDEE/_app/idee.json) vengono tradotti in id.
   Non crea mai doppioni: prima cerca per nome nella cartella, poi crea. Cancellare = Cestino (recuperabile). */
const GoogleDrive = {
  id: 'gdrive',
  label: 'Google Drive',
  appKey() { return CONFIG.googleClientId || ''; },
  async connect() {
    const key = this.appKey();
    if (!key) throw new Error('nokey');
    const verifier = b64url(crypto.getRandomValues(new Uint8Array(48)));
    const challenge = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
    const state = b64url(crypto.getRandomValues(new Uint8Array(12)));
    localStorage.setItem('idee-oauth', JSON.stringify({ verifier, state, provider: 'gdrive', reconnect: !!Sync.cfg?.folder }));
    const u = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    Object.entries({ client_id: key, redirect_uri: REDIRECT, response_type: 'code', scope: 'https://www.googleapis.com/auth/drive.file',
      code_challenge: challenge, code_challenge_method: 'S256', access_type: 'offline', prompt: 'consent', state }).forEach(([k, v]) => u.searchParams.set(k, v));
    location.href = u.toString();
  },
  tokenUrl() { return CONFIG.googleTokenUrl || 'https://oauth2.googleapis.com/token'; },
  async finish(code, pending) {
    const body = new URLSearchParams({ code, grant_type: 'authorization_code', code_verifier: pending.verifier, client_id: this.appKey(), redirect_uri: REDIRECT });
    const r = await fetch(this.tokenUrl(), { method: 'POST', body });
    if (!r.ok) throw new Error('token ' + r.status);
    const t = await r.json();
    if (!t.refresh_token) throw new Error('norefresh');
    this.checked.clear();
    return { refresh: t.refresh_token, access: t.access_token, exp: Date.now() + (t.expires_in - 60) * 1000 };
  },
  async token(auth) {
    if (auth.access && auth.exp > Date.now()) return auth.access;
    const body = new URLSearchParams({ grant_type: 'refresh_token', refresh_token: auth.refresh, client_id: this.appKey() });
    const r = await fetch(this.tokenUrl(), { method: 'POST', body });
    if (r.status === 400 || r.status === 401) throw new Error('auth');
    if (!r.ok) throw new Error('token ' + r.status);
    const t = await r.json();
    auth.access = t.access_token; auth.exp = Date.now() + (t.expires_in - 60) * 1000;
    await Sync.saveAuth();
    return auth.access;
  },
  async api(auth, url, init = {}) {
    const r = await fetch(url, { ...init, headers: { Authorization: 'Bearer ' + await this.token(auth), ...(init.headers || {}) } });
    if (r.status === 401) throw new Error('auth');
    return r;
  },
  esc: t => t.replace(/\\/g, '\\\\').replace(/'/g, "\\'"),
  segs: path => path.split('/').filter(Boolean),
  /* La ricerca di Drive mostra le cose nuove con qualche secondo di ritardo: cercare per nome subito dopo averle create
     porta a doppioni. Quindi l'app si ricorda l'id di ogni cartella e file (percorso → id, salvato con il collegamento)
     e cerca per nome solo ciò che non conosce (per esempio da un telefono nuovo). La lettura per id è sempre aggiornata. */
  checked: new Set(),   // id già verificati in questa sessione
  ids(auth) { return auth.fid || (auth.fid = {}); },
  remember(auth, path, id) { const m = this.ids(auth); if (m[path] !== id) { m[path] = id; this.dirty = true; } this.checked.add(id); },
  forget(auth, path) { const m = this.ids(auth); if (path in m) { delete m[path]; this.dirty = true; } },
  async save() { if (this.dirty) { this.dirty = false; await Sync.saveAuth(); } },
  async alive(auth, id) {
    if (this.checked.has(id)) return true;
    const r = await this.api(auth, `https://www.googleapis.com/drive/v3/files/${id}?fields=id,trashed`);
    if (r.status === 404) return false;
    if (!r.ok) throw new Error('get ' + r.status);
    if ((await r.json()).trashed) return false;
    this.checked.add(id); return true;
  },
  async known(auth, path) {
    const id = this.ids(auth)[path];
    if (!id) return null;
    if (await this.alive(auth, id)) return id;
    this.forget(auth, path); return null;
  },
  async find(auth, parent, name, folder) {
    const q = `name = '${this.esc(name)}'${parent ? ` and '${parent}' in parents` : ''} and trashed = false and mimeType ${folder ? '=' : '!='} 'application/vnd.google-apps.folder'`;
    for (let k = 0; ; k++) {
      const r = await this.api(auth, 'https://www.googleapis.com/drive/v3/files?' + new URLSearchParams({ q, fields: 'files(id)', orderBy: 'createdTime', pageSize: '10', spaces: 'drive' }));
      if (r.status === 404 && k < 3) { await new Promise(res => setTimeout(res, 1500)); continue; }   // cartella appena creata: Drive non la «vede» ancora
      if (!r.ok) throw new Error('find ' + r.status);
      return (await r.json()).files?.[0]?.id || null;
    }
  },
  async mkfolder(auth, parent, name) {
    const r = await this.api(auth, 'https://www.googleapis.com/drive/v3/files?fields=id', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, mimeType: 'application/vnd.google-apps.folder', parents: [parent] }) });
    if (!r.ok) throw new Error('mkdir ' + r.status);
    return (await r.json()).id;
  },
  // percorso di una cartella → id; con create crea ciò che manca. La cartella principale si cerca ovunque (si può spostare a mano).
  async folderId(auth, segs, create) {
    let parent = 'root', key = '';
    for (const s of segs) {
      key += '/' + s;
      let id = await this.known(auth, key);
      if (!id) {
        id = await this.find(auth, parent === 'root' ? null : parent, s, true);
        if (!id && create) id = await this.mkfolder(auth, parent, s);
        if (!id) return null;
        this.remember(auth, key, id);
      }
      parent = id;
    }
    return parent;
  },
  async fileId(auth, path, parent) {
    let id = await this.known(auth, path);
    if (id) return id;
    if (parent === undefined) { const segs = this.segs(path); segs.pop(); parent = await this.folderId(auth, segs, false); }
    if (!parent) return null;
    id = await this.find(auth, parent, this.segs(path).pop(), false);
    if (id) this.remember(auth, path, id);
    return id;
  },
  async upload(auth, path, blob) {
    const segs = this.segs(path), name = segs.pop();
    const parent = await this.folderId(auth, segs, true);
    let id = await this.fileId(auth, path, parent);
    const type = blob.type || 'application/octet-stream';
    let r;
    if (id) {
      r = await this.api(auth, `https://www.googleapis.com/upload/drive/v3/files/${id}?uploadType=media&fields=id`, { method: 'PATCH', headers: { 'Content-Type': type }, body: blob });
      if (r.status === 404) { this.forget(auth, path); id = null; }
    }
    if (!id) {
      const bd = 'idee' + b64url(crypto.getRandomValues(new Uint8Array(12)));
      const body = new Blob([`--${bd}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name, parents: [parent] })}\r\n--${bd}\r\nContent-Type: ${type}\r\n\r\n`, blob, `\r\n--${bd}--`]);
      r = await this.api(auth, 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + bd }, body });
    }
    if (!r.ok) throw new Error('upload ' + r.status);
    const out = await r.json();
    this.remember(auth, path, out.id || id);
    await this.save();
    return out;
  },
  async download(auth, path) {
    const id = await this.fileId(auth, path);
    if (!id) { await this.save(); return null; }
    const r = await this.api(auth, `https://www.googleapis.com/drive/v3/files/${id}?alt=media`);
    if (r.status === 404) { this.forget(auth, path); await this.save(); return null; }
    if (!r.ok) throw new Error('download ' + r.status);
    await this.save();
    return r.blob();
  },
  // «cancella» = Cestino di Drive (recuperabile), mai cancellazione definitiva
  async remove(auth, path) {
    const id = await this.fileId(auth, path);
    if (!id) { this.forget(auth, path); await this.save(); return null; }
    const r = await this.api(auth, `https://www.googleapis.com/drive/v3/files/${id}?fields=id`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ trashed: true }) });
    if (!r.ok && r.status !== 404) throw new Error('delete ' + r.status);
    this.forget(auth, path); this.checked.delete(id); await this.save();
    return r.status === 404 ? null : r.json();
  },
  async folders(auth) {
    const q = "mimeType = 'application/vnd.google-apps.folder' and trashed = false";
    const r = await this.api(auth, 'https://www.googleapis.com/drive/v3/files?' + new URLSearchParams({ q, fields: 'files(name)', pageSize: '100', spaces: 'drive' }));
    if (!r.ok) throw new Error('list ' + r.status);
    const names = ((await r.json()).files || []).map(f => f.name).filter(n => n !== 'Allegati' && n !== '_app');
    return [...new Set(names)].map(n => '/' + n).sort((a, b) => a.localeCompare(b, 'it'));
  },
  async mkdir(auth, path) { await this.folderId(auth, this.segs(path), true); await this.save(); },
  async revoke(auth) { try { await fetch('https://oauth2.googleapis.com/revoke', { method: 'POST', body: new URLSearchParams({ token: auth.refresh }) }); } catch {} this.checked.clear(); },
};

// Provider pronti a essere attivati: servono le registrazioni app (Microsoft Entra / Google Cloud).
const PLANNED = [
  { id: 'onedrive', label: 'OneDrive', note: 'In arrivo' },
];
const PROVIDERS = { dropbox: Dropbox, gdrive: GoogleDrive };
// Google Drive compare solo se in config.js c'è il suo identificativo pubblico (Client ID); altrimenti resta «In arrivo»
const plannedList = () => [...PLANNED, ...(GoogleDrive.appKey() ? [] : [{ id: 'gdrive', label: 'Google Drive', note: 'In arrivo' }])];
const available = () => Object.values(PROVIDERS).filter(p => p.id === 'dropbox' || p.appKey());

/* ---------------- errori in italiano ----------------
   Cosa vede l'utente quando una sincronizzazione non riesce: messaggio breve in italiano e, tra parentesi, il codice per
   l'assistenza. L'elenco «Ultime sincronizzazioni» tiene il codice tecnico com'era. Gli avvisi di errore restano più a lungo. */
const ERR_MS = 7000;
function syncErrText(e, label) {
  const m = String(e?.message || ''), st = +(m.match(/ (\d{3})$/) || [])[1] || 0;
  const code = /^[\w/]+( \d{3})?$/.test(m) ? m : (e?.name || 'errore');
  if (m === 'auth') return 'Accesso scaduto: ricollega ' + label;
  if (e?.missing) return 'Sincronizzazione ferma: ' + m;
  if (e instanceof TypeError && /fetch|load failed|network/i.test(m)) return 'Connessione assente o debole: riprova più tardi';
  if (e?.name === 'QuotaExceededError') return 'Memoria del telefono piena: libera spazio e riprova';
  if (/^(upload|mkdir) /.test(m) && [403, 409, 507].includes(st)) return `${label} non accetta il file: spazio pieno? (${code})`;
  if (st === 429 || st >= 500) return `${label} non risponde: riprova più tardi (${code})`;
  return `Sincronizzazione non riuscita: riprova più tardi (${code})`;
}

/* ---------------- motore di sync ---------------- */
const Sync = {
  cfg: null,          // { provider, folder, auth, lastSync, lastError }
  tomb: null,         // { ideas: {id: ts}, cats: {id: ts}, files: [paths da cancellare] }
  busy: false, timer: null, lastAuto: 0,
  log: [], logOpen: false,   // elenco delle ultime sincronizzazioni (solo su questo telefono, mai su Dropbox)
  othersOpen: false,         // «Altri cloud» aperto (si richiude a ogni apertura delle impostazioni)

  get p() { return this.cfg && PROVIDERS[this.cfg.provider]; },
  get on() { return !!(this.cfg?.auth?.refresh && this.p && this.cfg.folder); },
  // sola lettura / recupero: si attiva aprendo l'app con ?sololettura=1 (si toglie con ?sololettura=0)
  get ro() { try { return localStorage.getItem('idee-sololettura') === '1'; } catch { return false; } },
  async saveAuth() { await DB.setMeta('sync', this.cfg); },
  async saveTomb() { await DB.setMeta('tomb', this.tomb); },

  async init() {
    if (this.started) return; this.started = true;
    this.cfg = (await DB.getMeta('sync')) || { provider: 'dropbox', folder: null };
    this.tomb = (await DB.getMeta('tomb')) || { ideas: {}, cats: {}, files: [] };
    this.log = (await DB.getMeta('synclog')) || [];
    // chiave del cloud cambiata (nuova app Dropbox o nuovo Client ID Google): il collegamento vecchio non vale più, si riparte dalla scelta della cartella.
    // I collegamenti fatti prima di questa versione non hanno appKey: sono della chiave vecchia.
    if (this.cfg.auth && this.p && this.cfg.appKey !== this.p.appKey()) {
      Object.assign(this.cfg, { auth: null, folder: null, lastSync: null, lastError: null, authExpired: false });
      await this.saveAuth();
      const lab = this.p.label;
      setTimeout(() => toast(`${lab} aggiornato: apri ⚙ e tocca «Collega ${lab}»`), 1500);
    }
    const roParam = new URLSearchParams(location.search).get('sololettura');
    if (roParam !== null) {
      try { roParam === '1' ? localStorage.setItem('idee-sololettura', '1') : localStorage.removeItem('idee-sololettura'); } catch {}
      history.replaceState(null, '', location.pathname);
      // cloud nominato solo se è collegato: in un browser nuovo il cloud non è ancora scelto (prima diceva sempre «Dropbox»)
      toast(this.ro ? `Modalità sola lettura attiva: niente viene scritto ${this.cfg.auth && this.p ? 'su ' + this.p.label : 'nel cloud'}` : 'Modalità sola lettura disattivata');
    }
    await this.handleRedirect();
    this.render();
    if (this.on) setTimeout(() => this.run('auto'), 1500);
    addEventListener('online', () => this.schedule(500));
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && Date.now() - this.lastAuto > 60000) this.schedule(800);
    });
  },
  async handleRedirect() {
    const q = new URLSearchParams(location.search);
    const code = q.get('code'), state = q.get('state'), err = q.get('error');
    if (!code && !err) return;
    history.replaceState(null, '', REDIRECT);
    const pending = JSON.parse(localStorage.getItem('idee-oauth') || 'null');
    localStorage.removeItem('idee-oauth');
    if (err || !pending || pending.state !== state) { toast('Collegamento annullato'); return; }
    try {
      this.cfg.provider = pending.provider;
      this.cfg.auth = await PROVIDERS[pending.provider].finish(code, pending);
      this.cfg.appKey = PROVIDERS[pending.provider].appKey();
      this.cfg.lastError = null;
      if (!pending.reconnect) this.cfg.folder = null;
      await this.saveAuth();
      if (pending.reconnect && this.cfg.folder) { toast(PROVIDERS[pending.provider].label + ' ricollegato'); setTimeout(() => this.run('manual'), 400); }
      else Wizard.open('folder');
    } catch (e) { console.error(e); Wizard.open('error'); }
  },

  schedule(ms = 3000) {
    if (!this.on) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.run('auto'), ms);
  },
  tombstone(id, files) { this.tomb.ideas[id] = Date.now(); this.tomb.files.push(...files); this.saveTomb(); this.schedule(); },
  tombstoneCat(id) { this.tomb.cats[id] = Date.now(); this.saveTomb(); this.schedule(); },
  forget(files) { this.tomb.files.push(...files); this.saveTomb(); },

  path(rel) { return (this.cfg.folder.replace(/\/+$/, '') + '/' + rel).replace(/\/+/g, '/'); },
  // allegato: sempre nella cartella Allegati di quella collegata (vale anche per percorsi salvati con un'altra cartella)
  att(remotePath) { return this.path('Allegati/' + remotePath.split('/').pop()); },

  async run(mode) {
    if (!this.on || this.busy) return;
    if (!navigator.onLine) { if (mode === 'manual') toast('Sei offline: sincronizzo appena torna la rete'); return; }
    this.busy = true; this.lastAuto = Date.now(); this.render('Sincronizzo…');
    const entry = { t: Date.now(), mode, ro: this.ro, ok: false, pulled: 0, pushed: 0 };
    const p = this.p, auth = this.cfg.auth;
    try {
      // 1. leggi lo stato remoto
      const rb = await p.download(auth, this.path('_app/idee.json'));
      const remote = rb ? JSON.parse(await rb.text()) : { cats: [], ideas: [], deleted: {}, deletedCats: {} };

      // 1b. primo collegamento di un'app nuova a un Dropbox con dati: togli le categorie di esempio mai usate né modificate
      if (!this.cfg.lastSync && rb && remote.cats.length) {
        const unused = c => c.seed && !c.updatedAt && !S.ideas.some(i => i.catId === c.id);
        const drop = new Set(S.cats.filter(c => unused(c) && S.cats.filter(k => k.parentId === c.id).every(unused)).map(c => c.id));
        for (const c of S.cats) if (unused(c) && drop.has(c.parentId)) drop.add(c.id);
        for (const id of drop) await DB.del('cats', id);
        S.cats = S.cats.filter(c => !drop.has(c.id));
      }

      // 2. unisci cancellazioni
      const delI = { ...remote.deleted, ...this.tomb.ideas }, delC = { ...remote.deletedCats, ...this.tomb.cats };

      // 3. categorie: vince la più recente
      const cats = new Map();
      for (const c of [...remote.cats, ...S.cats]) {
        if (delC[c.id]) continue;
        const o = cats.get(c.id);
        if (!o || (c.updatedAt || c.createdAt || 0) >= (o.updatedAt || o.createdAt || 0)) cats.set(c.id, c);
      }
      const localCatIds = new Set(S.cats.map(c => c.id));
      S.cats = [...cats.values()];
      for (const id of localCatIds) if (!cats.has(id)) await DB.del('cats', id);
      await DB.putMany('cats', S.cats);

      // 4. idee: vince la più recente; scarica gli allegati che mancano
      let pulled = 0;
      for (const id of Object.keys(delI)) if (S.ideas.some(i => i.id === id)) { await DB.del('ideas', id); S.ideas = S.ideas.filter(i => i.id !== id); }
      for (const r of remote.ideas) {
        if (delI[r.id]) continue;
        const l = S.ideas.find(i => i.id === r.id);
        if (l && (l.updatedAt || 0) >= (r.updatedAt || 0)) continue;
        const blocks = [];
        for (const b of r.blocks) {
          const have = l?.blocks.find(x => x.id === b.id);
          const blob = have?.blob || (b.remotePath && await p.download(auth, this.att(b.remotePath)));
          // allegato elencato ma non trovato: fermati senza salvare niente, salvo che l'utente abbia scelto «Ignora e continua»
          if (!blob) {
            if (b.remotePath && (this.cfg.ignoreMissing || []).includes(b.remotePath)) continue;
            const e = new Error('allegato mancante su ' + p.label + ': ' + (b.remotePath || 'senza percorso').split('/').pop());
            e.missing = { path: b.remotePath, idea: r.title || firstLine(r.text) || 'senza titolo' }; throw e;
          }
          blocks.push({ ...b, blob });
        }
        const idea = normalizeIdea({ ...r, blocks });
        await DB.put('ideas', idea);
        S.ideas = S.ideas.filter(i => i.id !== r.id).concat(idea); pulled++;
      }

      if (this.ro) {
        this.cfg.lastSync = Date.now(); this.cfg.lastError = null; this.cfg.authExpired = false; await this.saveAuth();
        entry.ok = true; entry.pulled = pulled;
        renderList();
        toast(`Sola lettura: ${plur(pulled, 'idea ricevuta', 'idee ricevute')} · niente scritto su ${p.label}`);
        return;
      }

      // 5. carica gli allegati nuovi
      let pushed = 0;
      for (const i of S.ideas) {
        let changed = false;
        for (const [n, b] of i.blocks.entries()) {
          // già caricato in QUESTA cartella: salta. Caricato in un'altra (cartella cambiata): ricaricalo qui con lo stesso nome
          if (b.remotePath && b.remotePath.toLowerCase() === this.att(b.remotePath).toLowerCase()) continue;
          if (!b.blob) continue;
          const d = new Date(i.createdAt), pad = x => String(x).padStart(2, '0');
          const stamp = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}${pad(d.getMinutes())}`;
          const name = `${stamp} ${safeName(i.title || firstLine(i.text) || mediaTitle(i))} ${n + 1}-${b.id.slice(-4)}.${ext(b.mime || b.blob.type)}`;
          const rp = b.remotePath ? this.att(b.remotePath) : this.path('Allegati/' + name);
          await p.upload(auth, rp, b.blob);
          b.remotePath = rp; changed = true; pushed++;
          this.render(`Carico allegati… ${pushed}`);
        }
        if (changed) await DB.put('ideas', i);
      }

      // 6. scrivi dati + elenco leggibile (dopo aver caricato gli allegati)
      const data = {
        app: 'idee', version: 2, updatedAt: Date.now(), cats: S.cats,
        ideas: S.ideas.map(i => ({ ...i, blocks: i.blocks.map(({ blob, ...b }) => b) })),
        deleted: delI, deletedCats: delC,
      };
      await p.upload(auth, this.path('_app/idee.json'), new Blob([JSON.stringify(data)], { type: 'application/json' }));
      await p.upload(auth, this.path('Elenco idee.md'), new Blob([this.markdown()], { type: 'text/markdown' }));

      // 7. solo ora che l'elenco non li cita più: cancella i file remoti non più usati
      const files = [...new Set(this.tomb.files)];
      for (const f of files) await p.remove(auth, this.att(f));
      this.tomb.files = [];

      this.tomb.ideas = {}; this.tomb.cats = {}; await this.saveTomb();
      this.cfg.lastSync = Date.now(); this.cfg.lastError = null; this.cfg.authExpired = false; await this.saveAuth();
      entry.ok = true; entry.pulled = pulled; entry.pushed = pushed;
      renderList();
      if (pulled) window.Push?.schedule();
      if (mode === 'manual' || pulled) toast(`Sincronizzato${pulled ? ` · ${plur(pulled, 'idea ricevuta', 'idee ricevute')}` : ''}${pushed ? ` · ${plur(pushed, 'allegato caricato', 'allegati caricati')}` : ''}`);
    } catch (e) {
      console.error(e);
      this.cfg.lastError = syncErrText(e, p.label);
      if (e.message === 'auth') this.cfg.authExpired = true;
      entry.err = e.missing ? 'allegato mancante' : e.message === 'auth' ? 'accesso scaduto' : e.message;
      await this.saveAuth();
      if (e.missing) this.askMissing(e.missing);
      else if (mode === 'manual') toast(this.cfg.lastError, null, ERR_MS);
    } finally { this.busy = false; await this.pushLog(entry); this.render(); }
  },
  async pushLog(entry) {
    try { this.log = [entry, ...this.log].slice(0, 20); await DB.setMeta('synclog', this.log); } catch {}
  },
  logHtml() {
    if (!this.log.length) return '';
    const when = t => new Date(t).toLocaleString('it-IT', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    const what = e => !e.ok ? `✗ non riuscita (${e.err || 'errore'})`
      : '✓ ' + ([e.pulled && plur(e.pulled, 'idea ricevuta', 'idee ricevute'), e.pushed && plur(e.pushed, 'allegato caricato', 'allegati caricati')].filter(Boolean).join(', ') || 'nessuna novità') + (e.ro ? ' · sola lettura' : '');
    return `<details class="synclog" ${this.logOpen ? 'open' : ''}><summary>Ultime sincronizzazioni</summary><ul>` +
      this.log.slice(0, 10).map(e => `<li class="${e.ok ? '' : 'bad'}"><span>${when(e.t)}</span> ${e.mode === 'manual' ? 'a mano' : 'automatica'} · ${esc(what(e))}</li>`).join('') + '</ul></details>';
  },
  // allegato perso davvero: l'utente può scegliere di ignorarlo (l'idea resta, senza quell'allegato)
  async askMissing({ path, idea }) {
    if (this.asking || $('#dlg')?.open) { toast(this.cfg.lastError, null, ERR_MS); return; }
    this.asking = true;
    const r = await ask({ title: 'Allegato non trovato', input: false, okText: 'Ignora e continua',
      msg: `Nell'idea «${idea}» manca su ${this.p.label} il file «${(path || '').split('/').pop()}». La sincronizzazione è ferma; le idee restano salvate sul telefono. Prima guarda nella cartella Allegati su ${this.p.label}: se il file c'è (o lo ritrovi altrove), rimettilo lì con lo stesso nome e tocca Annulla. Se tocchi «Ignora e continua», l'allegato viene TOLTO dall'idea: l'idea resta, ma senza quel file.` });
    this.asking = false;
    if (!r || !path) return;
    this.cfg.ignoreMissing = [...new Set([...(this.cfg.ignoreMissing || []), path])]; await this.saveAuth();
    this.run('manual');
  },

  markdown() {
    const lines = ['# Idee', '', `Aggiornato: ${fmtFull(Date.now())} · ${plur(S.ideas.length, 'idea', 'idee')}`, '',
      '_File generato dall’app Idee: non modificarlo a mano, viene riscritto a ogni sincronizzazione._', ''];
    const groups = [[null, 'Senza categoria'], ...flatTree().map(({ c }) => [c.id, catPath(c.id)])];
    for (const [cid, name] of groups) {
      const list = S.ideas.filter(i => ideaCat(i) === cid).sort((a, b) => b.createdAt - a.createdAt); // categoria eliminata: «Senza categoria»
      if (!list.length) continue;
      lines.push(`## ${name}`, '');
      for (const i of list) {
        const st = statusOf(i.status).label;
        const sp = splitText(i.text);
        lines.push(`### ${i.title || sp.head || mediaTitle(i)}`);
        lines.push(`- **Creata:** ${fmtFull(i.createdAt)} · **Stato:** ${st}${RC.active(i) ? ` · **Promemoria:** ${fmtFull(i.remindAt)}${i.remindRepeat ? ' (' + RC.repeatLabel(i.remindRepeat).toLowerCase() + ')' : ''}` : ''}`);
        if (i.text) lines.push('', ...(i.title ? i.text : sp.rest).split('\n').filter(Boolean).map(t => '> ' + t));
        const att = i.blocks.filter(b => b.remotePath).map(b => b.remotePath.split('/').pop());
        if (att.length) lines.push('', '- **Allegati (cartella Allegati):** ' + att.join(', '));
        lines.push('');
      }
    }
    return lines.join('\n');
  },

  connect() { Wizard.open('provider'); },
  // gli allegati vanno ricaricati nel cloud nuovo: si dimentica dove stavano in quello vecchio (solo quelli che il telefono ha)
  async forgetRemotePaths() {
    for (const i of S.ideas) {
      let changed = false;
      for (const b of i.blocks) if (b.blob && b.remotePath) { delete b.remotePath; changed = true; }
      if (changed) await DB.put('ideas', i);
    }
    this.tomb.files = []; await this.saveTomb();
  },
  // Passa a un altro cloud. Il vecchio NON viene toccato né scollegato: resta «messo da parte» e si può tornare indietro.
  async switchTo(id) {
    const target = PROVIDERS[id];
    if (!target || this.busy || this.ro || id === this.cfg.provider && this.on) return;
    const parked = this.cfg.parked;
    const back = parked?.provider === id;
    if (!back && !target.appKey()) { toast(target.label + ' non è ancora attivo in questa versione'); return; }
    const from = this.on ? this.p.label : null;
    const r = await ask({ title: (back ? 'Tornare a ' : 'Passare a ') + target.label + '?', input: false, okText: back ? 'Torna a ' + target.label : 'Passa a ' + target.label,
      msg: (from ? `Prima sincronizzo con ${from}, così il telefono ha tutto. ` : '') +
        `Poi idee e allegati si ricaricano su ${target.label} dal telefono. ` +
        (from ? `I file su ${from} non vengono toccati né cancellati: restano com'erano e puoi sempre tornare indietro.` : '') });
    if (!r) return;
    if (this.on) {
      await this.run('manual');
      if (this.cfg.lastError) { toast('Passaggio annullato: prima serve una sincronizzazione riuscita', null, ERR_MS); return; }
    }
    const current = this.on ? { provider: this.cfg.provider, auth: this.cfg.auth, folder: this.cfg.folder, appKey: this.cfg.appKey } : null;
    await this.forgetRemotePaths();
    Object.assign(this.cfg, { lastSync: null, lastError: null, authExpired: false, ignoreMissing: [] });
    if (back) {
      Object.assign(this.cfg, { provider: id, auth: parked.auth, folder: parked.folder, appKey: parked.appKey, parked: current });
      await this.saveAuth(); this.render();
      toast('Di nuovo su ' + target.label);
      return this.run('manual');
    }
    Object.assign(this.cfg, { provider: id, auth: null, folder: null, appKey: undefined, parked: current || parked || null });
    await this.saveAuth(); this.render();
    try { await target.connect(); } catch { toast('Collegamento non disponibile', null, ERR_MS); }
  },
  async disconnect() {
    const r = await ask({ title: 'Scollegare ' + this.p.label + '?', input: false, okText: 'Scollega',
      msg: 'Le idee restano sul telefono e i file restano nel cloud. La sincronizzazione si ferma.' });
    if (!r) return;
    await this.p.revoke(this.cfg.auth);
    this.cfg.auth = null; this.cfg.lastSync = null; this.cfg.folder = null; await this.saveAuth(); this.render();
    toast('Scollegato');
  },

  render(busyText) {
    const el = $('#syncPanel'); if (!el) return;
    const head = $('#syncHead');
    if (head) {
      head.hidden = !this.on;
      head.classList.toggle('spin', !!busyText);
      head.classList.toggle('err', !!this.cfg?.lastError && !busyText);
      head.setAttribute('aria-label', busyText || (this.cfg?.lastError ? 'Sincronizzazione: errore' : 'Sincronizza ora'));
    }
    const parked = this.cfg?.parked;
    const rows = available().map(p => {
      const active = this.on && this.cfg.provider === p.id;
      const isParked = parked?.provider === p.id && !active;
      const status = busyText && active ? busyText
        : active ? (this.cfg.lastError || (this.cfg.lastSync ? 'Ultima sincronizzazione: ' + fmtFull(this.cfg.lastSync) : 'Collegato'))
        : isParked ? `Messo da parte: i file su ${p.label} restano com'erano, l'app non ci scrive più`
        : this.on ? 'Disattivato: è attivo ' + this.p.label : 'Non collegato';
      return `<div class="prov ${active ? 'active' : ''}">
        <div class="prov-head"><i data-lucide="${active ? 'cloud-upload' : 'cloud'}"></i><b>${p.label}</b>
          ${active ? `<span class="pill ok">Attivo</span>` : ''}${active && this.ro ? `<span class="pill">Sola lettura</span>` : ''}</div>
        <p class="hint">${esc(status)}${active ? `<br>Cartella: <b>${esc(this.cfg.folder)}</b>` : ''}</p>
        ${active ? this.logHtml() : ''}
        <div class="row">${active
          ? (this.cfg.authExpired
              ? `<button class="btn primary" data-sync="relogin"><i data-lucide="log-in"></i>Accedi di nuovo</button>`
              : `<button class="btn" data-sync="now"><i data-lucide="refresh-cw"></i>Sincronizza ora</button>`) +
            `<button class="btn ghost" data-sync="off">Scollega</button>`
          : isParked ? `<button class="btn ghost" data-sync="switch" data-p="${p.id}"><i data-lucide="undo-2"></i>Torna a ${p.label}</button>`
          : this.on ? (this.ro ? '' : `<button class="btn" data-sync="switch" data-p="${p.id}"><i data-lucide="arrow-right-left"></i>Passa a ${p.label}</button>`)
          : `<button class="btn primary" data-sync="connect" data-p="${p.id}"><i data-lucide="link"></i>Collega ${p.label}</button>`}
        </div></div>`;
    });
    const planned = plannedList().map(p => `<div class="prov off">
        <div class="prov-head"><i data-lucide="cloud-off"></i><b>${p.label}</b><span class="pill">Da attivare</span></div>
        <p class="hint">${esc(p.note)}</p></div>`);
    // con un cloud collegato si vede solo quello; gli altri (messo da parte, da attivare…) stanno sotto «Altri cloud», chiuso.
    // Senza cloud collegato si vedono tutte le scelte. Cambia solo dove stanno i pulsanti, non cosa fanno.
    const act = this.on ? available().findIndex(p => p.id === this.cfg.provider) : -1;
    if (act >= 0) {
      const others = [...rows.filter((_, k) => k !== act), ...planned];
      const names = [...available().filter((_, k) => k !== act), ...plannedList()].map(p => p.label).join(', ');
      el.innerHTML = rows[act] + (others.length ? `<details class="others"${this.othersOpen ? ' open' : ''}>
        <summary><i data-lucide="chevron-right" class="chev"></i><span><b>Altri cloud</b><small>${esc(names)}</small></span></summary>
        ${others.join('')}</details>` : '');
    } else el.innerHTML = rows.join('') + planned.join('');
    icons();
  },
  bind() {
    $('#syncPanel').onclick = e => {
      const b = e.target.closest('[data-sync]'); if (!b) return;
      ({ now: () => this.run('manual'), off: () => this.disconnect(), connect: () => this.connect(), switch: () => this.switchTo(b.dataset.p),
         relogin: () => this.p.connect().catch(() => toast('Collegamento non disponibile', null, ERR_MS)) })[b.dataset.sync]();
    };
    $('#syncPanel').addEventListener('toggle', e => {
      if (e.target.classList?.contains('synclog')) this.logOpen = e.target.open;
      if (e.target.classList?.contains('others')) this.othersOpen = e.target.open;
    }, true);
    // «Altri cloud» è chiuso ogni volta che si aprono le impostazioni (anche dal banner del backup)
    $('#btnSettings').addEventListener('click', () => { if (this.othersOpen) { this.othersOpen = false; this.render(); } });
    $('#syncHead').onclick = () => this.run('manual');
  },
};
/* ---------------- collegamento guidato ---------------- */
const Wizard = {
  open(step, extra) {
    if (!$('#settings').hidden) closeSheet('settings');
    openSheet('wizard'); this.show(step, extra);
  },
  close() { closeSheet('wizard'); Sync.render(); },
  steps: ['provider', 'login', 'folder', 'done'],
  chosen: null,
  get prov() { return PROVIDERS[this.chosen] || Sync.p || Dropbox; },
  show(step, extra) {
    const n = this.steps.indexOf(step);
    $('#wizDots').innerHTML = this.steps.map((_, k) => `<span class="${k <= n ? 'on' : ''}"></span>`).join('');
    const body = $('#wizBody');
    const p = this.prov;
    if (step === 'provider') {
      body.innerHTML = `<h2>Dove salvo le tue idee?</h2>
        <p class="lead">Scegli il cloud: idee e allegati verranno copiati lì in automatico, così non li perdi e li ritrovi su altri telefoni.</p>
        ${available().map(x => `<button class="wiz-opt" data-go="login" data-p="${x.id}"><i data-lucide="${x.id === 'dropbox' ? 'box' : 'hard-drive'}"></i><span><b>${x.label}</b><small>Pronto</small></span><i data-lucide="chevron-right"></i></button>`).join('')}
        ${plannedList().map(x => `<div class="wiz-opt off"><i data-lucide="cloud"></i><span><b>${x.label}</b><small>${x.note}</small></span></div>`).join('')}`;
    }
    if (step === 'login') {
      const ok = !!p.appKey();
      body.innerHTML = `<h2>Accedi a ${p.label}</h2>
        <ol class="wiz-list">
          <li>Tocca <b>Accedi a ${p.label}</b>: si apre la pagina di ${p.id === 'gdrive' ? 'Google' : p.label}.</li>
          <li>Entra con il tuo account (se non sei già dentro).</li>
          <li>Tocca <b>${p.id === 'gdrive' ? 'Continua' : 'Consenti'}</b>. L’app userà solo la cartella che scegli al passo successivo${p.id === 'gdrive' ? ' e non vede il resto del tuo Drive' : ''}.</li>
          <li>Tornerai qui da solo per scegliere la cartella.</li>
        </ol>
        ${ok ? `<button class="btn primary wide" data-go="auth"><i data-lucide="log-in"></i>Accedi a ${p.label}</button>`
             : `<p class="wiz-warn"><i data-lucide="triangle-alert"></i>Il collegamento a ${p.label} non è ancora attivo in questa versione dell’app. Riprova dopo il prossimo aggiornamento.</p>`}
        <button class="btn ghost wide" data-go="provider">Indietro</button>`;
    }
    if (step === 'folder') {
      body.innerHTML = `<h2>Scegli la cartella</h2>
        <p class="lead">Le idee verranno salvate in questa cartella del tuo ${p.label}.${p.id === 'gdrive' ? ' Qui vedi solo le cartelle create dall’app: la prima volta creane una.' : ''}</p>
        <div id="wizFolders" class="wiz-folders"><p class="hint">Carico le cartelle…</p></div>
        <div class="wiz-new">
          <input id="wizNew" placeholder="Nome nuova cartella" aria-label="Nome nuova cartella" value="${p.id === 'gdrive' ? '09 - IDEE' : 'Idee'}" maxlength="60">
          <button class="btn" data-go="mkdir"><i data-lucide="folder-plus"></i>Crea</button>
        </div>`;
      p.folders(Sync.cfg.auth).then(list => {
        const box = $('#wizFolders');
        box.innerHTML = list.length ? list.map(f => `<button class="wiz-opt small" data-folder="${esc(f)}"><i data-lucide="folder"></i><span><b>${esc(f.slice(1))}</b></span><i data-lucide="chevron-right"></i></button>`).join('')
          : '<p class="hint">Nessuna cartella: creane una qui sotto.</p>';
        icons();
      }).catch(() => { $('#wizFolders').innerHTML = '<p class="hint">Non riesco a leggere le cartelle: creane una nuova qui sotto.</p>'; });
    }
    if (step === 'done') {
      body.innerHTML = `<div class="wiz-ok"><i data-lucide="cloud-upload"></i></div>
        <h2>Collegato!</h2>
        <p class="lead">${Sync.ro ? 'Sola lettura: le idee vengono lette da' : 'Le idee si salvano in'} <b>${esc(Sync.cfg.folder)}</b>.</p>
        <p class="hint" id="wizProgress">Prima sincronizzazione in corso…</p>
        <ul class="wiz-list plain">
          <li><b>Elenco idee.md</b>: l’elenco leggibile anche dal PC</li>
          <li><b>Allegati</b>: foto, video, audio e disegni</li>
          <li><b>_app</b>: dati dell’app, da non toccare</li>
        </ul>
        <button class="btn primary wide" data-go="close">Fatto</button>`;
    }
    if (step === 'error') {
      body.innerHTML = `<h2>Collegamento non riuscito</h2>
        <p class="lead">${p.label} non ha confermato l’accesso. Controlla la connessione e riprova.</p>
        <button class="btn primary wide" data-go="login">Riprova</button>
        <button class="btn ghost wide" data-go="close">Chiudi</button>`;
    }
    icons();
  },
  async choose(folder) {
    Sync.cfg.folder = folder; Sync.cfg.authExpired = false; await Sync.saveAuth();
    this.show('done');
    await Sync.run('wizard');
    const el = $('#wizProgress');
    if (el) el.textContent = Sync.cfg.lastError || (Sync.ro ? `Idee ricevute ✓ · sola lettura: niente scritto su ${this.prov.label}` : 'Sincronizzazione completata ✓');
  },
  bind() {
    $('#wizClose').onclick = () => this.close();
    $('#wizBody').onclick = async e => {
      const f = e.target.closest('[data-folder]'); if (f) return this.choose(f.dataset.folder);
      const b = e.target.closest('[data-go]'); if (!b) return;
      const go = b.dataset.go;
      if (b.dataset.p) this.chosen = b.dataset.p;
      if (go === 'auth') return this.prov.connect().catch(() => toast('Collegamento non disponibile', null, ERR_MS));
      if (go === 'close') return this.close();
      if (go === 'mkdir') {
        const name = safeName($('#wizNew').value); if (!name || this.making) return;
        this.making = true; b.disabled = true;
        if (Sync.ro) { toast('Sola lettura: scegli una cartella esistente'); return; }
        try { await this.prov.mkdir(Sync.cfg.auth, '/' + name); } catch { toast('Non riesco a creare la cartella', null, ERR_MS); this.making = false; b.disabled = false; return; }
        this.making = false;
        return this.choose('/' + name);
      }
      this.show(go);
    };
  },
};
window.Sync = Sync;
if (window.appReady) Sync.init();   // l'app era già pronta prima che arrivasse questo file
const bindAll = () => { Sync.bind(); Wizard.bind(); };
document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', bindAll) : bindAll();
