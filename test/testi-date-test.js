// Collaudo «testi e date giusti»: promemoria con l'anno e scaduti detti tali, «da 3 anni» al posto di «da 1099 giorni»,
// singolari e plurali, ricerca senza accenti, errori di sincronizzazione in italiano (Dropbox finto), «ogni mese» dal 31.
// Telefono simulato con orologio finto (fuso di Roma), nessun cloud vero.
// Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/testi-date-test.js
const { chromium, devices } = require('playwright'); const BASE = process.env.BASE || 'http://localhost:8765/';
const DETTATA = 'Proporre ai venditori una gara mensile sulle vendite delle cucine con premio al migliore e una cena per tutti a fine anno';
(async () => {
  const b = await chromium.launch(), r = {}, ok = (k, v) => { r[k] = !!v; }, errors = [];
  const nuovo = async (quando) => {
    const ctx = await b.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block', timezoneId: 'Europe/Rome', locale: 'it-IT' });
    if (quando) await ctx.clock.setFixedTime(new Date(quando));
    const p = await ctx.newPage(); p.on('pageerror', e => errors.push(e.message));
    await p.goto(BASE); await p.waitForFunction(() => window.Sync && Sync.cfg);
    return { ctx, p };
  };

  // ---------- A. oggi = mercoledì 16 dicembre 2026, ore 10 ----------
  let { ctx, p } = await nuovo('2026-12-16T10:00:00+01:00');
  await p.evaluate(async () => {
    for (const k of await DB.all('cats')) await DB.del('cats', k.id); for (const k of await DB.all('ideas')) await DB.del('ideas', k.id);
    const now = Date.now(), D = 864e5, at = (y, m, d, h = 9, mi = 0) => new Date(y, m - 1, d, h, mi).getTime();
    await DB.putMany('cats', [{ id: 'K1', name: 'Lavoro', color: '#4C7BD9', parentId: null, createdAt: now }, { id: 'K2', name: 'Negozi', color: '#4C7BD9', parentId: 'K1', createdAt: now }]);
    const idea = (id, o) => normalizeIdea({ id, title: id, text: '', catId: null, createdAt: now - 36e5, updatedAt: now - 36e5, blocks: [], status: 'nuova', ...o });
    const da = (st, g, created) => ({ status: st, createdAt: created, statusHistory: [{ status: 'nuova', at: created }, { status: st, at: now - g * D }] });
    for (const i of [
      idea('R1', { remindAt: at(2026, 12, 15) }),                       // singolo, scaduto ieri
      idea('R2', { remindAt: at(2025, 11, 3) }),                        // singolo, scaduto l'anno scorso
      idea('R3', { remindAt: at(2027, 1, 5) }),                         // singolo, l'anno prossimo
      idea('R4', { remindAt: at(2026, 12, 17), remindRepeat: 'weekly', snoozeUntil: at(2026, 12, 16, 11) }),
      idea('T1', da('corso', 1099, at(2023, 11, 3))), idea('T2', da('valutazione', 400, at(2025, 10, 1))),
      idea('T3', da('corso', 95, at(2026, 9, 1))), idea('T4', da('valutazione', 1, at(2026, 12, 1))), idea('T5', da('corso', 45, at(2026, 10, 1))),
      idea('S1', { title: 'Domanda', text: 'Chiedere perché i tempi sono lunghi' }), idea('S2', { title: 'Citta di mare', text: 'senza accento' }),
      idea('S3', { title: 'Vetrina', text: 'l’idea del negozio nuovo' }),
    ]) await DB.put('ideas', i);
    try { localStorage.setItem('idee-seeded', '1'); } catch {}
  });
  await p.reload(); await p.waitForFunction(() => S.ideas.length === 12); await p.waitForTimeout(400);
  const chip = id => p.evaluate(id => document.querySelector(`#list .idea[data-id="${id}"] .remind`)?.textContent.trim() || '', id);
  const [c1, c2, c3, c4] = [await chip('R1'), await chip('R2'), await chip('R3'), await chip('R4')];
  ok('B4.1 promemoria di un altro anno: si legge l\'anno (2025 scaduto, 2027 futuro)', c2.includes('3 nov 2025') && c3.includes('5 gen 2027'));
  ok('B4.2 promemoria scaduto e non ripreso: «Da riprendere» (ieri: «Ieri 09:00»); quello futuro no', c1 === 'Da riprendere · Ieri 09:00' && c2.startsWith('Da riprendere · ') && !c3.includes('Da riprendere'));
  ok('F.1 niente maiuscola a metà frase: «prossimo domani 09:00 · rimandato a oggi 11:00»', c4 === 'Ogni settimana · prossimo domani 09:00 · rimandato a oggi 11:00');

  await p.evaluate(() => openTodo()); await p.waitForTimeout(300);
  const td = id => p.evaluate(id => { const c = document.querySelector(`#todoBody .idea[data-id="${id}"]`); return { nota: c?.querySelector('.stale')?.textContent || '', data: c?.querySelector('.time')?.lastChild?.textContent || '' }; }, id);
  const t = {}; for (const id of ['T1', 'T2', 'T3', 'T4', 'T5']) t[id] = await td(id);
  ok('B5.1 Da fare: oltre i 60 giorni mesi o anni («da 3 anni», «da 1 anno», «da 3 mesi»), sotto restano i giorni', t.T1.nota === 'In corso da 3 anni' && t.T2.nota === 'In valutazione da 1 anno'
    && t.T3.nota === 'In corso da 3 mesi' && t.T4.nota === 'In valutazione da 1 giorno' && t.T5.nota === 'In corso da 45 giorni');
  ok('B5.2 Da fare: data con l\'anno se non è quello in corso', t.T1.data === '3 nov 2023' && t.T5.data === '1 ott');
  await p.evaluate(() => closeSheet('todo'));

  const b11 = await p.evaluate(async () => {
    const out = {}, keep = S.ideas, now = Date.now();
    delCat('K1'); await new Promise(res => setTimeout(res, 200)); out.dlg = $('#dlgMsg').textContent; $('#dlg').close('cancel');
    S.ideas = [normalizeIdea({ id: 'U1', title: 'Una', text: '', catId: null, createdAt: now, blocks: [{ id: 'x', type: 'drawing', blob: new Blob(['a']) }, { id: 'y', type: 'drawing', blob: new Blob(['b']) }] })];
    await renderStorage(); out.spazio = $('#storageInfo').textContent.split(' · ')[0];
    S.ideas[0].blocks = S.ideas[0].blocks.slice(0, 1); await renderStorage(); out.spazio1 = $('#storageInfo').textContent.split(' · ')[0];
    S.ideas[0].blocks.push({ id: 'z', type: 'drawing', blob: new Blob(['c']) });
    out.csv = ideasCsv().split('\r\n')[1].split(';').pop();
    out.md = Sync.markdown().split('\n')[2];
    S.ideas = keep;
    const kl = Sync.log; Sync.log = [{ t: now, mode: 'auto', ok: true, pulled: 1, pushed: 1 }]; out.log = Sync.logHtml(); Sync.log = kl;
    const kb = S.backup; S.backup = { since: now - 9e9, last: now }; renderBackupInfo(); out.bk0 = $('#backupInfo').textContent;
    S.backup.last = now - 864e5 - 1000; renderBackupInfo(); out.bk1 = $('#backupInfo').textContent; S.backup = kb;
    await importBackup(new File([JSON.stringify({ app: 'idee', version: 1, cats: [{ id: 'IC', name: 'Importata', color: '#4C7BD9', parentId: null, createdAt: now }],
      ideas: [{ id: 'II', title: 'Importata', text: '', catId: 'IC', createdAt: now, updatedAt: now, blocks: [], status: 'nuova' }] })], 'b.json'));
    out.imp = $('#toast').textContent;
    return out;
  });
  ok('B11.1 eliminare una categoria con 1 sottocategoria: «La sottocategoria sale di un livello»', b11.dlg.includes('La sottocategoria sale di un livello') && !/Le 1 /.test(b11.dlg));
  ok('B11.2 spazio usato: «1 idea, 2 allegati» e «1 idea, 1 allegato»', b11.spazio === '1 idea, 2 allegati' && b11.spazio1 === '1 idea, 1 allegato');
  ok('B11.3 CSV: «2 disegni» (non «2 disegno»)', b11.csv === '2 disegni');
  ok('B11.4 «Elenco idee» del cloud: «· 1 idea»', /· 1 idea$/.test(b11.md));
  ok('B11.5 ultime sincronizzazioni: «1 idea ricevuta, 1 allegato caricato»', b11.log.includes('1 idea ricevuta, 1 allegato caricato'));
  ok('B11.6 ultimo backup: «(oggi)» e «(1 giorno fa)», mai «0 giorni fa»', b11.bk0.endsWith('(oggi)') && b11.bk1.endsWith('(1 giorno fa)'));
  ok('B11.7 ripristino: «Ripristinata 1 idea e 1 categoria»', b11.imp === 'Ripristinata 1 idea e 1 categoria');
  ok('F.3 data dell\'ultimo backup scritta come nel resto dell\'app («16 dicembre 2026»)', b11.bk0 === 'Ultimo backup: 16 dicembre 2026 (oggi)');

  await p.tap('#btnSearch'); await p.waitForTimeout(200);
  const cerca = async q => { await p.fill('#q', q); await p.waitForTimeout(150); return p.evaluate(() => [...document.querySelectorAll('#list .idea')].map(x => x.dataset.id).sort().join()); };
  const q1 = await cerca('perche'), q2 = await cerca('PERCHÉ'), q3 = await cerca('città'), q4 = await cerca("l'idea"), q5 = await cerca('vetrina');
  ok('B14.1 ricerca senza accenti: «perche» trova «perché», «PERCHÉ» anche', q1 === 'S1' && q2 === 'S1');
  ok('B14.2 vale anche al contrario e per gli apostrofi: «città» trova «Citta», «l\'idea» trova «l’idea»', q3 === 'S2' && q4 === 'S3' && q5 === 'S3');

  const nt = await p.evaluate(d => RC.title({ title: '', text: d }), DETTATA);
  const core = nt.slice('💡 '.length, -1);
  ok('F.2 titolo della notifica di un\'idea senza titolo: tagliato a fine parola con «…»', nt.endsWith('…') && DETTATA.startsWith(core) && DETTATA[core.length] === ' ' && [...core].length <= 80);
  await ctx.close();

  // ---------- B. «ogni mese» dal 31: oggi = sabato 31 gennaio 2026, ore 9:05 ----------
  ({ ctx, p } = await nuovo('2026-01-31T09:05:00+01:00'));
  const rc = await p.evaluate(() => {
    const at = (y, m, d, h = 9) => new Date(y, m - 1, d, h, 0).getTime(), now = Date.now();
    return {
      feb: RC.next(at(2026, 1, 31), 'monthly', at(2026, 2, 1)) === at(2026, 2, 28),
      apr: RC.next(at(2026, 1, 31), 'monthly', at(2026, 4, 15)) === at(2026, 4, 30),
      bis: RC.next(at(2028, 1, 31), 'monthly', at(2028, 2, 1)) === at(2028, 2, 29),
      m30: RC.step(at(2026, 3, 31), 'monthly') === at(2026, 4, 30) && RC.next(at(2026, 1, 30), 'monthly', at(2026, 3, 1)) === at(2026, 3, 30),
      altre: RC.step(at(2026, 1, 31), 'daily') === at(2026, 2, 1) && RC.step(at(2026, 1, 30), 'weekdays') === at(2026, 2, 2)
        && RC.step(at(2026, 1, 31), 'weekly') === at(2026, 2, 7) && RC.step(at(2026, 1, 31), 'biweekly') === at(2026, 2, 14)
        && RC.step(at(2026, 3, 26), 'weekly') === at(2026, 4, 2) && RC.step(at(2026, 1, 15), 'monthly') === at(2026, 2, 15)
        && RC.step(at(2026, 3, 15), 'monthly') === at(2026, 4, 15) && RC.step(at(2026, 12, 31), 'monthly') === at(2027, 1, 31)
        && RC.next(at(2026, 1, 1), 'daily', now) === at(2026, 2, 1) && RC.step(at(2026, 1, 31), '') === null,
      mese: presetTimes().find(x => x[0] === 'Tra un mese')[1] === at(2026, 2, 28),
    };
  });
  ok('B17.1 «ogni mese» dal 31 gennaio: 28 febbraio (non 3 marzo); anno bisestile: 29 febbraio', rc.feb && rc.bis);
  ok('B17.2 il giorno di partenza resta il riferimento: dal 31 gennaio, app chiusa fino al 15 aprile → 30 aprile; dal 31 marzo → 30 aprile', rc.apr && rc.m30);
  ok('B17.3 le altre ripetizioni non cambiano (giorno, feriali, settimana, 2 settimane, mese dal 15, ora legale, fine anno)', rc.altre);
  ok('B17.4 promemoria rapido «Tra un mese» il 31 gennaio: 28 febbraio', rc.mese);
  await p.evaluate(async () => {
    const at = (y, m, d) => new Date(y, m - 1, d, 9, 0).getTime();
    for (const k of await DB.all('ideas')) await DB.del('ideas', k.id);
    await DB.put('ideas', normalizeIdea({ id: 'M1', title: 'Mensile dal 31', text: '', catId: null, createdAt: at(2025, 12, 1), blocks: [], remindAt: at(2026, 1, 31), remindRepeat: 'monthly' }));
    await DB.put('ideas', normalizeIdea({ id: 'M2', title: 'Mensile dal 15', text: '', catId: null, createdAt: at(2025, 12, 1), blocks: [], remindAt: at(2026, 1, 15), remindRepeat: 'monthly' }));
  });
  await p.reload(); await p.waitForFunction(() => S.ideas.length === 2 && S.ideas.every(i => i.remindPending)); await p.waitForTimeout(300);
  const mm = await p.evaluate(() => { const at = (y, m, d) => new Date(y, m - 1, d, 9, 0).getTime(), g = id => S.ideas.find(i => i.id === id).remindAt; return g('M1') === at(2026, 2, 28) && g('M2') === at(2026, 2, 15); });
  ok('B17.5 nell\'app (orologio finto): scatta il 31 gennaio e il prossimo è sabato 28 febbraio alle 9; quello dal 15 va al 15 febbraio', mm);
  await ctx.close();

  // ---------- C. errori di sincronizzazione (Dropbox finto) ----------
  ({ ctx, p } = await nuovo(null));
  let modo = 'ok';
  await ctx.route(/dropboxapi\.com/, async route => {
    const u = new URL(route.request().url());
    if (modo === 'rete') return route.abort('internetdisconnected');
    if (u.pathname === '/2/files/download') return modo === '503' ? route.fulfill({ status: 503, body: 'x' }) : modo === '401' ? route.fulfill({ status: 401, body: 'x' }) : route.fulfill({ status: 409, json: { error_summary: 'path/not_found/' } });
    if (u.pathname === '/2/files/upload') return modo === '409' ? route.fulfill({ status: 409, json: { error_summary: 'path/insufficient_space/' } }) : route.fulfill({ json: { path_display: 'x' } });
    return route.fulfill({ json: {} });
  });
  await p.evaluate(() => DB.setMeta('sync', { provider: 'dropbox', folder: '/Prova', auth: { refresh: 'r', access: 'x', exp: Date.now() + 1e7 }, lastSync: null, appKey: self.IDEE_CONFIG.dropboxAppKey }));
  await p.reload(); await p.waitForFunction(() => Sync.cfg.lastSync && !Sync.busy);
  const prova = async m => { modo = m; await p.evaluate(() => Sync.run('manual')); return p.evaluate(() => ({ err: Sync.cfg.lastError, log: Sync.log[0].err, avviso: $('#toast').textContent, pannello: $('#syncPanel').innerText })); };
  const e503 = await prova('503');
  await p.waitForTimeout(4000);
  const resta = await p.evaluate(e => $('#toast').classList.contains('show') && $('#toast').textContent === e, e503.err);
  const largo = await p.evaluate(() => $('#toast').getBoundingClientRect().width);
  ok('B12.1 servizio non raggiungibile: «Dropbox non risponde: riprova più tardi (download 503)», nell\'avviso e nel pannello', e503.err === 'Dropbox non risponde: riprova più tardi (download 503)' && e503.avviso === e503.err && e503.pannello.includes(e503.err));
  ok('B12.2 l\'avviso di errore resta più a lungo (ancora visibile dopo 4 secondi; prima 2,6)', resta);
  ok('B12.7 l\'avviso lungo usa la larghezza dello schermo (2 righe, non una colonnina di 4-5 righe)', largo > 300);
  const eRete = await prova('rete'), e409 = await prova('409'), e401 = await prova('401');
  ok('B12.3 rete assente: «Connessione assente o debole: riprova più tardi», niente «Failed to fetch»', eRete.err === 'Connessione assente o debole: riprova più tardi');
  ok('B12.4 spazio pieno: «Dropbox non accetta il file: spazio pieno? (upload 409)»', e409.err === 'Dropbox non accetta il file: spazio pieno? (upload 409)');
  ok('B12.5 accesso scaduto: testo di sempre «Accesso scaduto: ricollega Dropbox»', e401.err === 'Accesso scaduto: ricollega Dropbox');
  ok('B12.6 l\'elenco delle ultime sincronizzazioni tiene il codice tecnico (per l\'assistenza)', e503.log === 'download 503' && e409.log === 'upload 409' && e401.log === 'accesso scaduto');
  await ctx.close();

  ok('Z nessun errore nella pagina', errors.length === 0);
  console.log(JSON.stringify(r, null, 1)); if (errors.length) console.log('Errori:', errors);
  const all = Object.values(r).every(Boolean); console.log(all ? 'TESTI E DATE: OK' : 'TESTI E DATE: ERRORI');
  await b.close(); process.exit(all ? 0 : 1);
})();
