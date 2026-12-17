// Collaudo «meno affollamento»: in home una sola fila di filtri (pulsante «Stato» che apre la scelta degli stati con i numeri),
// un solo pulsante «Aggiungi al calendario» nel dettaglio (stesse tre azioni), in Impostazioni solo il cloud attivo e gli altri
// sotto «Altri cloud» (chiuso), cubo e lampadina fermi (niente movimento continuo; con «riduci movimento» nessuna animazione).
// Telefono simulato, nessun cloud vero (ogni richiesta verso l'esterno viene bloccata).
// Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/affollamento-test.js
const { chromium, devices } = require('playwright'); const BASE = process.env.BASE || 'http://localhost:8765/';
(async () => {
  const b = await chromium.launch(), r = {}, errors = [];
  const ok = (k, v) => { r[k] = !!v; };
  const step = async (k, fn) => { try { ok(k, await fn()); } catch (e) { ok(k, false); console.log('  (' + k + ': ' + e.message.split('\n')[0] + ')'); } };
  const apri = async (o = {}) => {
    const ctx = await b.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block', locale: 'it-IT', ...o }), p = await ctx.newPage();
    await ctx.route(/googleapis\.com|dropboxapi\.com|dropbox\.com|workers\.dev|accounts\.google|outlook\.office\.com/, rt => rt.abort('internetdisconnected'));
    p.on('pageerror', e => errors.push(e.message));
    await p.goto(BASE); await p.waitForFunction(() => window.Sync && Sync.cfg);
    await p.evaluate(async () => {
      for (const k of await DB.all('cats')) await DB.del('cats', k.id); for (const k of await DB.all('ideas')) await DB.del('ideas', k.id);
      const now = Date.now(), H = 36e5, D = 864e5;
      await DB.putMany('cats', [{ id: 'K1', name: 'Lavoro', color: '#4C7BD9', parentId: null, createdAt: now }, { id: 'K2', name: 'Clienti', color: '#5E9A84', parentId: null, createdAt: now },
        { id: 'K3', name: 'Marketing', color: '#EE5D6C', parentId: null, createdAt: now }, { id: 'K4', name: 'Personale', color: '#8C63D6', parentId: null, createdAt: now }]);
      const idea = (id, title, catId, status, k, o = {}) => normalizeIdea({ id, title, text: '', catId, status, createdAt: now - k * H, updatedAt: now - k * H, blocks: [], ...o });
      for (const i of [
        idea('P1', 'Fiera di primavera', 'K1', 'corso', 1, { remindAt: now + 2 * D }),
        idea('P2', 'Richiamare il cliente', 'K2', 'nuova', 2),
        idea('P3', 'Preventivo cucina', 'K2', 'corso', 3),
        idea('P4', 'Volantino nuovo', 'K3', 'valutazione', 4),
        idea('P5', 'Vecchia idea', 'K1', 'fatta', 5),
        idea('P6', 'Idea scartata', 'K4', 'scartata', 6),
      ]) await DB.put('ideas', i);
      try { localStorage.setItem('idee-seeded', '1'); } catch {}
    });
    await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S.ideas.length === 6); await p.waitForTimeout(400);
    return { ctx, p };
  };
  const { ctx, p } = await apri();
  const tap = async (sel, ms = 350) => { await p.tap(sel, { timeout: 3000 }); await p.waitForTimeout(ms); };
  // visibile davvero: dentro un «details» chiuso o un dialogo chiuso un elemento non si vede (checkVisibility lo sa)
  const visibile = sel => p.evaluate(sel => [...document.querySelectorAll(sel)].some(e => e.checkVisibility({ visibilityProperty: true, opacityProperty: false })), sel);
  const home = () => p.evaluate(() => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); document.querySelectorAll('.sheet:not([hidden])').forEach(s => closeSheet(s.id));
    $('#searchbar').hidden = true; $('#q').value = ''; S.q = ''; S.filter = null; S.status = null; renderList(); });
  const lista = () => p.evaluate(() => [...document.querySelectorAll('#list .idea')].map(x => x.dataset.id).sort().join());

  // ---------- 1. filtri in home: una sola fila (F10) ----------
  await step('1 home: una sola fila di filtri, «Stato» nella stessa fila delle categorie, nessuna fila degli stati', async () => {
    const m = await p.evaluate(() => {
      const bs = document.querySelector('#btnStato'), ch = $('#chips').getBoundingClientRect();
      const st = [...document.querySelectorAll('[data-s]')].filter(e => !e.closest('dialog') && e.getClientRects().length);
      const next = $('#dueBanner').hidden ? $('#list') : $('#dueBanner');
      return { bs: bs && bs.getClientRects().length ? bs.getBoundingClientRect().toJSON() : null, ch: ch.toJSON(), st: st.length, alto: next.getBoundingClientRect().top - ch.top };
    });
    return m.bs && Math.abs((m.bs.top + m.bs.height / 2) - (m.ch.top + m.ch.height / 2)) < 6 && m.bs.right <= m.ch.left + 2 && m.st === 0 && m.alto <= 62;
  });
  await step('2 «Stato» apre la scelta degli stati con i numeri; scelto «In corso» il pulsante dice «Stato: In corso», è acceso e la lista si filtra', async () => {
    const prima = await p.evaluate(() => $('#btnStato').textContent.trim() === 'Stato' && !$('#btnStato').classList.contains('on'));
    await tap('#btnStato');
    const dlg = await p.evaluate(() => ({ open: $('#statusDlg').open, opz: [...$('#statusDlg').querySelectorAll('[data-s]')].map(c => [c.dataset.s, +(c.querySelector('b')?.textContent || 0)]) }));
    const numeri = JSON.stringify(dlg.opz) === JSON.stringify([['', 6], ['nuova', 1], ['valutazione', 1], ['corso', 2], ['fatta', 1], ['scartata', 1]]);
    await tap('#statusDlg [data-s="corso"]');
    const dopo = await p.evaluate(() => ({ chiuso: !$('#statusDlg').open, testo: $('#btnStato').textContent.trim(), on: $('#btnStato').classList.contains('on') }));
    return prima && dlg.open && numeri && dopo.chiuso && dopo.testo === 'Stato: In corso' && dopo.on && await lista() === 'P1,P3';
  });
  await step('3 gesto indietro con la scelta aperta: si chiude la scelta, l\'app resta aperta', async () => {
    await tap('#btnStato'); const aperto = await p.evaluate(() => $('#statusDlg').open);
    await p.evaluate(() => history.back()); await p.waitForTimeout(500);
    return aperto && await p.evaluate(() => typeof S !== 'undefined' && !$('#statusDlg').open && location.href.startsWith(location.origin));
  });
  await step('4 «Tutti gli stati»: il pulsante torna «Stato», spento, e la lista mostra tutto', async () => {
    await tap('#btnStato'); await tap('#statusDlg [data-s=""]');
    const s = await p.evaluate(() => ({ t: $('#btnStato').textContent.trim(), on: $('#btnStato').classList.contains('on') }));
    return s.t === 'Stato' && !s.on && await lista() === 'P1,P2,P3,P4,P5,P6';
  });
  await step('5 con «Clienti» scelto i numeri della scelta contano solo quella categoria; «Annulla» chiude senza cambiare', async () => {
    await tap('#chips .chip[data-f="K2"]'); await tap('#btnStato');
    const opz = await p.evaluate(() => [...$('#statusDlg').querySelectorAll('[data-s]')].map(c => +(c.querySelector('b')?.textContent || 0)).join());
    await tap('#statusDlg [data-close]');
    return opz === '2,1,0,1,0,0' && await p.evaluate(() => !$('#statusDlg').open && !S.status);
  });
  await home();

  // ---------- 2. un solo pulsante calendario nel dettaglio ----------
  await step('6 dettaglio con promemoria: un solo pulsante «Aggiungi al calendario», niente tre pulsanti in vista', async () => {
    await tap('.idea[data-id="P1"]', 500);
    const n = await p.evaluate(() => [...$('#detBody').querySelectorAll('button')].filter(x => /calendar|Outlook|File calendario/i.test(x.textContent)).map(x => x.textContent.trim()));
    return n.length === 1 && n[0] === 'Aggiungi al calendario' && !(await visibile('#detBody [data-cal]'));
  });
  await step('7 il pulsante chiede quale: Google Calendar, Outlook, File calendario', async () => {
    await tap('#detBody [data-calmenu]');
    const s = await p.evaluate(() => ({ open: $('#calDlg').open, opz: [...$('#calDlg').querySelectorAll('[data-cal]')].map(x => x.dataset.cal + ':' + x.textContent.trim()).join('|') }));
    return s.open && s.opz === 'google:Google Calendar|outlook:Outlook|ics:File calendario';
  });
  await step('8 «Google Calendar» e «Outlook» aprono lo stesso collegamento di prima', async () => {
    await p.evaluate(() => { window.__aperti = []; window.open = u => { window.__aperti.push(u); return null; }; });
    await tap('#calDlg [data-cal="google"]');
    const chiuso = await p.evaluate(() => !$('#calDlg').open);
    await tap('#detBody [data-calmenu]'); await tap('#calDlg [data-cal="outlook"]');
    const s = await p.evaluate(() => { const i = S.ideas.find(x => x.id === 'P1'); return { a: window.__aperti, g: calendarLink(i, 'google'), o: calendarLink(i, 'outlook') }; });
    return chiuso && s.a.length === 2 && s.a[0] === s.g && s.a[1] === s.o && s.g.startsWith('https://calendar.google.com/') && s.o.startsWith('https://outlook.office.com/');
  });
  await step('9 «File calendario» scarica lo stesso file .ics di prima', async () => {
    await tap('#detBody [data-calmenu]');
    const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 5000 }), p.tap('#calDlg [data-cal="ics"]')]);
    const testo = require('fs').readFileSync(await dl.path(), 'utf8');
    return dl.suggestedFilename() === 'promemoria-idea.ics' && testo.startsWith('BEGIN:VCALENDAR') && /SUMMARY:💡 Fiera di primavera/.test(testo);
  });
  await step('10 idea senza promemoria: nessun pulsante calendario (solo «Imposta promemoria»)', async () => {
    await home(); await tap('.idea[data-id="P2"]', 500);
    return p.evaluate(() => !$('#detBody [data-calmenu]') && !$('#detBody [data-cal]') && !!$('#detBody [data-rem="edit"]'));
  });
  await home();

  // ---------- 3. cloud non usati sotto «Altri cloud» ----------
  await step('11 nessun cloud collegato: si vedono tutte le scelte come prima, senza «Altri cloud»', async () => {
    await tap('#btnSettings', 400);
    const s = await p.evaluate(() => ({ altri: !!document.querySelector('#syncPanel details.others'), t: $('#syncPanel').innerText }));
    return !s.altri && await visibile('[data-sync="connect"][data-p="dropbox"]') && await visibile('[data-sync="connect"][data-p="gdrive"]') && /OneDrive\s*Da attivare/.test(s.t);
  });
  await p.evaluate(() => DB.setMeta('sync', { provider: 'gdrive', folder: '/09 - IDEE', auth: { refresh: 'r', access: 'x', exp: Date.now() + 1e7 }, appKey: self.IDEE_CONFIG.googleClientId, lastSync: Date.now() - 36e5,
    parked: { provider: 'dropbox', folder: '/09 - IDEE', auth: { refresh: 'r2', access: 'x2', exp: Date.now() + 1e7 }, appKey: self.IDEE_CONFIG.dropboxAppKey } }));
  await p.reload(); await p.waitForFunction(() => window.Sync && Sync.cfg && Sync.on); await p.waitForTimeout(800);
  await step('12 Google Drive collegato: in vista solo Google Drive; Dropbox («Torna a Dropbox») e OneDrive sotto «Altri cloud», chiuso', async () => {
    await tap('#btnSettings', 400);
    const s = await p.evaluate(() => { const d = document.querySelector('#syncPanel details.others');
      return { d: !!d, open: d?.open, sum: d?.querySelector('summary')?.textContent.replace(/\s+/g, ' ').trim(), dentro: !!d?.querySelector('[data-sync="switch"][data-p="dropbox"]'), od: /OneDrive/.test(d?.textContent || '') }; });
    return s.d && !s.open && /^Altri cloud/.test(s.sum) && s.dentro && s.od && await visibile('#syncPanel .prov.active [data-sync="now"]')
      && !(await visibile('[data-sync="switch"][data-p="dropbox"]')) && !(await visibile('#syncPanel .prov.off'));
  });
  await step('13 toccando «Altri cloud» si apre e «Torna a Dropbox» si vede; resta aperto se il pannello si aggiorna (sincronizzazione)', async () => {
    await tap('#syncPanel details.others summary');
    const a = await visibile('[data-sync="switch"][data-p="dropbox"]');
    await p.evaluate(() => Sync.render('Sincronizzo…')); await p.waitForTimeout(100); await p.evaluate(() => Sync.render());
    return a && await p.evaluate(() => document.querySelector('#syncPanel details.others').open) && await visibile('[data-sync="switch"][data-p="dropbox"]');
  });
  await step('14 riaprendo le impostazioni «Altri cloud» è di nuovo chiuso', async () => {
    await tap('#setClose', 300); await tap('#btnSettings', 400);
    return p.evaluate(() => document.querySelector('#syncPanel details.others')?.open === false);
  });
  await ctx.close();

  // ---------- 4. cubo e lampadina fermi (A20) ----------
  {
    const { ctx, p } = await apri();
    const anima = sel => p.evaluate(sel => { const e = document.querySelector(sel); if (!e) return null; const cs = getComputedStyle(e);
      return { nome: cs.animationName, giri: cs.animationIterationCount, attive: e.getAnimations().filter(a => a.playState === 'running').length, t: cs.transform }; }, sel);
    await step('15 cubo: nessun giro continuo; dopo l\'apertura resta fermo', async () => {
      const a0 = await anima('#cube');
      await p.waitForTimeout(2500); const a1 = await anima('#cube'); await p.waitForTimeout(700); const a2 = await anima('#cube');
      return !/infinite/.test(a0.giri) && a1.attive === 0 && a2.attive === 0 && a1.t === a2.t;
    });
    await step('16 toccando il cubo gira ancora (poi si apre l\'idea nuova)', async () => {
      await p.tap('#fab'); await p.waitForTimeout(60);
      const a = await anima('#cube'); await p.waitForTimeout(500);
      const aperto = await p.evaluate(() => !$('#composer').hidden);
      await p.evaluate(() => { draft = null; closeSheet('composer'); });
      return a.nome === 'burst' && aperto;
    });
    await step('17 lampadina della lista vuota: ferma (nessuna animazione continua)', async () => {
      await p.tap('#btnSearch'); await p.fill('#q', 'zzzz'); await p.waitForTimeout(400);
      const a = await anima('.empty .bulb');
      return a && !/infinite/.test(a.giri) && a.attive === 0;
    });
    await ctx.close();
  }
  {
    const { ctx, p } = await apri({ reducedMotion: 'reduce' });
    await step('18 con «riduci movimento»: cubo e lampadina senza nessuna animazione, nemmeno all\'apertura', async () => {
      const c = await p.evaluate(() => { const e = $('#cube'); return { nome: getComputedStyle(e).animationName, n: e.getAnimations().length }; });
      await p.tap('#btnSearch'); await p.fill('#q', 'zzzz'); await p.waitForTimeout(300);
      const l = await p.evaluate(() => { const e = document.querySelector('.empty .bulb'); return { nome: getComputedStyle(e).animationName, n: e.getAnimations().length }; });
      return c.nome === 'none' && c.n === 0 && l.nome === 'none' && l.n === 0;
    });
    await ctx.close();
  }
  ok('19 nessun errore nella pagina', errors.length === 0);
  console.log(JSON.stringify(r, null, 1)); if (errors.length) console.log('Errori:', errors);
  const all = Object.values(r).every(Boolean); console.log(all ? 'AFFOLLAMENTO: OK' : 'AFFOLLAMENTO: ERRORI');
  await b.close(); process.exit(all ? 0 : 1);
})();
