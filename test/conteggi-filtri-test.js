// Collaudo «conteggi e filtri coerenti»: idea Fatta/Scartata → il promemoria si chiude da solo (come «Togli»), pallino rosso,
// banner e «Da riprendere ora» con lo stesso numero e nello stesso posto, «Vedi» e ricerca su tutte le idee (filtri spenti),
// numeri degli stati come la lista, idee di una categoria eliminata come «Senza categoria», «Da fare» vuota pulita,
// «✓ Visto» al posto di «✓ Fatto» per il promemoria. Telefono simulato, nessun cloud.
// Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/conteggi-filtri-test.js
const { chromium, devices } = require('playwright'); const BASE = process.env.BASE || 'http://localhost:8765/';
(async () => {
  const b = await chromium.launch(), r = {}, errors = [];
  const ok = (k, v) => { r[k] = !!v; };
  const step = async (k, fn) => { try { ok(k, await fn()); } catch (e) { ok(k, false); console.log('  (' + k + ': ' + e.message.split('\n')[0] + ')'); } };
  const ctx = await b.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block', locale: 'it-IT' }), p = await ctx.newPage();
  p.on('pageerror', e => errors.push(e.message));
  await p.goto(BASE); await p.waitForFunction(() => window.Sync && Sync.cfg);
  await p.evaluate(async () => {
    for (const k of await DB.all('cats')) await DB.del('cats', k.id); for (const k of await DB.all('ideas')) await DB.del('ideas', k.id);
    const now = Date.now(), H = 36e5, D = 864e5, t0 = new Date().setHours(0, 0, 0, 0);
    await DB.putMany('cats', [{ id: 'K1', name: 'Lavoro', color: '#4C7BD9', parentId: null, createdAt: now }, { id: 'K2', name: 'Clienti', color: '#5E9A84', parentId: null, createdAt: now },
      { id: 'K3', name: 'Negozi', color: '#4C7BD9', parentId: 'K1', createdAt: now }]);
    const idea = (id, title, catId, status, createdAt, o = {}) => normalizeIdea({ id, title, text: '', catId, status, createdAt, updatedAt: createdAt, blocks: [], ...o });
    const scaduto = ago => ({ remindAt: now - ago, remindNotified: true });
    for (const i of [
      idea('F1', 'Vecchia idea fatta', 'K1', 'fatta', t0 - 3 * D, scaduto(4 * H)),   // Fatta con un promemoria scaduto (dati di prima)
      idea('A1', 'Telefonare al fornitore', 'K1', 'corso', t0 + 1000, scaduto(3 * H)),
      idea('A2', 'Richiamare il cliente', 'K2', 'nuova', t0 - H, scaduto(2 * H)),
      idea('A3', 'Controllare le misure', 'K3', 'valutazione', t0 + 2000, scaduto(H)),
      idea('R1', 'Ordinare i campioni', 'K1', 'corso', t0 - 2 * D, scaduto(5 * H)),
      idea('R2', 'Fiera di primavera', 'K1', 'valutazione', t0 - 4 * D, { remindAt: now + 2 * D, remindRepeat: 'weekly' }),
      idea('N1', 'Preventivo cucina rossa', 'K2', 'nuova', t0 - 5 * D),
      idea('N2', 'Nuovo espositore', 'K1', 'nuova', t0 - 6 * D),
      idea('N3', 'Sconto di fine anno', 'K2', 'corso', t0 - 7 * D),
      idea('O1', 'Idea della categoria tolta', 'GONE', 'corso', t0 - 8 * D),          // categoria eliminata da un altro telefono
    ]) await DB.put('ideas', i);
  });
  await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S.ideas.length === 10); await p.waitForTimeout(500);
  await p.evaluate(() => { window.__push = 0; const o = Push.schedule.bind(Push); Push.schedule = () => { window.__push++; o(); }; });
  const toast = () => p.evaluate(() => $('#toast').textContent);
  const idea = id => p.evaluate(id => { const i = S.ideas.find(x => x.id === id); return { ...i, due: isDue(i), blocks: undefined }; }, id);
  const home = () => p.evaluate(() => { document.querySelectorAll('.sheet:not([hidden])').forEach(s => closeSheet(s.id)); if ('due' in S) S.due = false; $('#searchbar').hidden = true; $('#q').value = ''; S.q = ''; S.filter = null; S.status = null; renderList(); });
  const tap = async (sel, ms = 400) => { await p.tap(sel, { timeout: 3000 }); await p.waitForTimeout(ms); };
  // dalla versione 36 gli stati non sono più una fila di chip: il pulsante «Stato» apre la scelta, poi si tocca lo stato
  const stato = async (s, ms = 400) => { await tap('#btnStato', 300); await tap(`#statuschips .chip[data-s="${s}"]`, ms); };
  const num = sel => p.evaluate(sel => { const m = (document.querySelector(sel)?.textContent || '').match(/\d+/); return m ? +m[0] : 0; }, sel);
  const todoOpen = () => p.evaluate(() => !$('#todo').hidden);
  const dueSec = () => p.evaluate(() => { const s = document.querySelector('#todoBody .todo-sec.due'); return s ? [...s.querySelectorAll('.idea')].map(x => x.dataset.id) : []; });

  // 1. B6: dal dettaglio, «Fatta» chiude il promemoria come «Togli» (anche per il server delle notifiche)
  await step('1 idea segnata Fatta: il promemoria si chiude da solo (come «Togli»), lo dice l\'avviso, il cambio di stato resta registrato', async () => {
    await tap('.idea[data-id="R1"]'); await tap('.spill[data-status="fatta"]', 300);
    const t = await toast(), i = await idea('R1');
    const srv = await p.evaluate(() => RC.serverList(S.ideas).some(x => x.idea.startsWith('R1')));
    const push = await p.evaluate(() => window.__push);
    return i.status === 'fatta' && !i.remindAt && !i.due && !i.remindPending && i.statusHistory.some(h => h.status === 'fatta')
      && /promemoria tolto/.test(t) && !srv && push > 0 && await p.evaluate(() => !document.querySelector('#detBody [data-rem="clear"]'));
  });
  await home();
  // 2. B6: anche dall'editor (matita), «Scartata» chiude un promemoria ricorrente
  await step('2 idea messa Scartata dall\'editor: anche il promemoria ricorrente si chiude', async () => {
    await tap('.idea[data-id="R2"]'); await tap('#detEdit', 500);
    await p.selectOption('#cmpStatus', 'scartata'); await tap('#cmpSave', 500);
    const t = await toast(), i = await idea('R2');
    return i.status === 'scartata' && !i.remindAt && !i.remindRepeat && /promemoria tolto/.test(t);
  });
  await home();
  // 3. B6: pallino rosso, banner e «Da riprendere ora» dicono lo stesso numero (anche con un'idea Fatta che ha ancora un promemoria scaduto)
  await step('3 pallino rosso = banner = «Da riprendere ora» (4 = 4 = 4)', async () => {
    const badge = await num('#todoBadge'), banner = await num('#dueBanner');
    await tap('#btnTodo', 500); const sec = await dueSec(); await home();
    return badge === 4 && banner === 4 && sec.length === 4;
  });
  // 4. B7: dopo «Vedi» nessuna testata dei giorni ripetuta («Oggi — 3 idee» doppia)
  await step('4 dopo «Vedi» nessuna testata ripetuta («Oggi» una volta sola)', async () => {
    await tap('#dueBanner', 600);
    const heads = await p.evaluate(() => [...document.querySelectorAll('#list .day')].map(x => x.textContent));
    const secs = await p.evaluate(() => [...document.querySelectorAll('#todoBody .todo-sec h3')].map(x => x.textContent));
    return new Set(heads).size === heads.length && new Set(secs).size === secs.length && heads.length > 0;
  });
  await home();
  // 5. F16: banner e pulsante con il pallino rosso portano nello stesso posto: «Da fare», sezione «Da riprendere ora» in cima
  await step('5 banner «idee da riprendere» → «Da fare» come il pulsante in alto, con lo stesso numero', async () => {
    const banner = await num('#dueBanner');
    await tap('#dueBanner', 600);
    const open = await todoOpen(), sec = await dueSec();
    const first = await p.evaluate(() => document.querySelector('#todoBody .todo-sec')?.classList.contains('due'));
    return open && first && sec.length === banner;
  });
  await home();
  // 6. B8: con filtri accesi (categoria e stato in home, categoria in «Da fare»), «Vedi» mostra tutte le idee da riprendere e la chip «Tutte»
  await step('6 «Vedi» con filtri accesi: tutte le idee da riprendere, chip su «Tutte»', async () => {
    await tap('#chips .chip[data-f="K2"]'); await stato('corso');
    await tap('#btnTodo', 500); await tap('#todoChips .chip[data-t="K1"]'); await p.evaluate(() => closeSheet('todo')); await p.waitForTimeout(300);
    await tap('#dueBanner', 600);
    const open = await todoOpen(), sec = await dueSec(), all = await p.evaluate(() => S.ideas.filter(isDue).length);
    const tutte = await p.evaluate(() => document.querySelector('#todoChips .chip.on')?.dataset.t === '');
    return open && tutte && sec.length === all && sec.includes('A1') && sec.includes('A2');
  });
  await home();
  // 7. F19: la ricerca guarda tutte le idee: all'inizio spegne categoria e stato, e si vede (chip su «Tutte», avviso)
  await step('7 ricerca con filtri accesi: trova anche fuori dai filtri, chip tornate su «Tutte» e «Tutti gli stati»', async () => {
    await tap('#chips .chip[data-f="K1"]'); await stato('corso');
    const spostata = await p.evaluate(() => { $('#chips').scrollLeft = 200; return $('#chips').scrollLeft > 0; });
    await tap('#btnSearch', 300); await p.type('#q', 'cucina', { delay: 30 }); await p.waitForTimeout(400);
    const t = await toast();
    const s = await p.evaluate(() => ({ found: !!document.querySelector('#list .idea[data-id="N1"]'),
      tutte: document.querySelector('#chips .chip.on')?.dataset.f === '', stati: document.querySelector('#statuschips .chip.on')?.dataset.s === ''
        && $('#btnStato').textContent.trim() === 'Stato' && !$('#btnStato').classList.contains('on'),
      inVista: $('#chips').scrollLeft === 0 }));
    return s.found && s.tutte && s.stati && spostata && s.inVista && /filtri tolti/.test(t);
  });
  await home();
  // 8. F20: il numero su ogni stato = le idee che si vedono toccandolo (con una categoria scelta e con una ricerca)
  await step('8 numeri degli stati = idee mostrate (categoria «Clienti» scelta, e ricerca «cucina»)', async () => {
    const check = async () => {
      const chips = await p.evaluate(() => [...document.querySelectorAll('#statuschips .chip.st')].map(c => [c.dataset.s, +(c.querySelector('b')?.textContent || 0)]));
      for (const [s, n] of chips) {
        await stato(s, 200);
        if (await p.evaluate(() => document.querySelectorAll('#list .idea').length) !== n) return false;
      }
      await stato('', 200); return true;
    };
    await tap('#chips .chip[data-f="K2"]'); const a = await check(); await home();
    await tap('#btnSearch', 300); await p.fill('#q', 'cucina'); await p.waitForTimeout(300); const c = await check();
    return a && c;
  });
  await home();
  // 9. B9: idea di una categoria eliminata: «Senza categoria» nella card, nel dettaglio, in «Da fare» (numeri che tornano) e nell'Elenco idee
  await step('9 categoria eliminata: l\'idea compare come «Senza categoria» e i numeri di «Da fare» tornano', async () => {
    const card = await p.evaluate(() => document.querySelector('.idea[data-id="O1"] .cl')?.textContent.trim());
    await tap('.idea[data-id="O1"]'); const det = await p.evaluate(() => $('#detBody .det-cat').textContent.trim()); await home();
    await tap('#btnTodo', 500);
    const chips = await p.evaluate(() => [...document.querySelectorAll('#todoChips .chip')].map(c => [c.dataset.t, +(c.querySelector('b')?.textContent || 0)]));
    const tutte = chips.find(c => c[0] === '')?.[1], somma = chips.filter(c => c[0] !== '').reduce((s, c) => s + c[1], 0);
    let senza = false;
    if (chips.some(c => c[0] === '_none')) { await tap('#todoChips .chip[data-t="_none"]'); senza = await p.evaluate(() => !!document.querySelector('#todoBody .idea[data-id="O1"]')); }
    const md = await p.evaluate(() => Sync.markdown());
    const sez = (md.split('## Senza categoria')[1] || '').split('\n## ')[0];
    return card === 'Senza categoria' && det === 'Senza categoria' && tutte === somma && senza && sez.includes('### Idea della categoria tolta');
  });
  await home();
  await step('9b categoria scelta eliminata da un altro telefono (arriva con la sincronizzazione): la schermata non si rompe, torna su «Tutte»', async () => {
    await tap('#chips .chip[data-f="K2"]');
    const res = await p.evaluate(() => { const keep = S.cats; S.cats = S.cats.filter(c => c.id !== 'K2');
      try { renderList(); return { ok: true, tutte: document.querySelector('#chips .chip.on')?.dataset.f === '', n: document.querySelectorAll('#list .idea').length, all: S.ideas.length }; }
      catch (e) { return { ok: false }; } finally { S.cats = keep; } });
    return res.ok && res.tutte && res.n === res.all;
  });
  await home();
  // 10. B22: ricerca senza risultati e senza filtri: il messaggio non consiglia filtri che non sono accesi
  await step('10 ricerca senza risultati: il messaggio consiglia solo un\'altra parola', async () => {
    await tap('#btnSearch', 300); await p.fill('#q', 'zzzz'); await p.waitForTimeout(300);
    const m = await p.evaluate(() => $('#list .empty p')?.textContent || '');
    return /parola/.test(m) && !/categoria|stato/.test(m);
  });
  await home();
  // 11. F3: il tasto del promemoria scaduto si chiama «Visto» (nell'idea e nella notifica); l'azione resta la stessa
  await step('11 promemoria scaduto: «Visto» nell\'idea e «✓ Visto» nella notifica (azione «done» invariata), l\'idea resta nel suo stato', async () => {
    await tap('.idea[data-id="A3"]');
    const btn = await p.evaluate(() => document.querySelector('#detBody [data-rem="done"]')?.textContent.trim());
    const act = await p.evaluate(() => RC.notifOptions(S.ideas.find(x => x.id === 'A3')).actions);
    const sw = await p.evaluate(() => fetch('sw.js').then(x => x.text()));
    await tap('#detBody [data-rem="done"]', 300);
    const t = await toast(), i = await idea('A3');
    return btn === 'Visto' && act.map(a => a.action).join() === 'snooze,done' && act[1].title === '✓ Visto' && !act.some(a => /Fatto/.test(a.title))
      && /e\.action === 'done'/.test(sw) && t === 'Promemoria visto' && i.status === 'valutazione' && !i.due;
  });
  await home();
  // 12. B22: «Da fare» vuota: niente chip «Tutte 0»
  await step('12 «Da fare» vuota: niente chip «Tutte 0», solo «Niente da fare»', async () => {
    await p.evaluate(async () => { for (const k of await DB.all('ideas')) await DB.del('ideas', k.id);
      await DB.put('ideas', normalizeIdea({ id: 'Z1', title: 'Solo una nuova', text: '', catId: null, status: 'nuova', createdAt: Date.now(), blocks: [] })); });
    await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S.ideas.length === 1); await p.waitForTimeout(300);
    await tap('#btnTodo', 500);
    return p.evaluate(() => { const c = $('#todoChips'); const vis = !c.hidden && c.getBoundingClientRect().height > 0 && c.querySelector('.chip');
      return !vis && /Niente da fare/.test($('#todoBody').textContent); });
  });
  ok('13 nessun errore nella pagina', errors.length === 0);
  console.log(JSON.stringify(r, null, 1)); if (errors.length) console.log('Errori:', errors);
  const all = Object.values(r).every(Boolean); console.log(all ? 'CONTEGGI E FILTRI: OK' : 'CONTEGGI E FILTRI: ERRORI');
  await b.close(); process.exit(all ? 0 : 1);
})();
