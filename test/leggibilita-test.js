// Collaudo «leggibilità e accessibilità»: contrasti degli stati e del corallo (chiaro e scuro, calcolati dai colori veri della pagina),
// focus visibile, pannelli che chiudono la navigazione dietro, lista non riletta tutta, nome breve delle card, chip accese/spente,
// nomi dei colori, ✕ del banner del backup raggiungibile, segnale di sincronizzazione con «riduci movimento», Salva/Elimina con lo zoom
// al 200%, etichette e titoli, dettatura che si ferma se il microfono è negato. Telefono simulato (Pixel 7), nessun cloud.
// Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/leggibilita-test.js
const { chromium, devices } = require('playwright'); const BASE = process.env.BASE || 'http://localhost:8765/';
const STATI = ['nuova', 'valutazione', 'corso', 'fatta', 'scartata'];
const LUNGO = 'Idea lunghissima dettata in riunione. ' + 'Parole di prova per riempire il testo della card. '.repeat(60);
// colori effettivi: si dipingono su una tela 1×1 (così valgono anche color-mix e trasparenze) e si calcola il rapporto di contrasto
const AIUTO = () => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
  window.__px = (...strati) => { cx.clearRect(0, 0, 1, 1); for (const c of strati) { cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); } return [...cx.getImageData(0, 0, 1, 1).data].slice(0, 3); };
  const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  window.__cr = (a, b) => { const x = lum(a), y = lum(b); return Math.round((Math.max(x, y) + .05) / (Math.min(x, y) + .05) * 100) / 100; };
  // testo dell'elemento contro il suo sfondo (sfondo dell'elemento sopra quello del contenitore)
  window.__testo = (el, fondo) => { const s = getComputedStyle(el); return __cr(__px(s.color), __px(fondo, s.backgroundColor)); };
};
(async () => {
  const b = await chromium.launch(), r = {}, ok = (k, v) => { r[k] = !!v; }, errors = [], misure = {};
  const w = ms => new Promise(res => setTimeout(res, ms));
  async function apri(extra = {}, init = null, senzaCaratteri = false) {
    const ctx = await b.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block', ...extra }), p = await ctx.newPage();
    if (senzaCaratteri) await ctx.route(/fonts\.(googleapis|gstatic)/, r => r.abort()); // caratteri di riserva, più larghi: il caso peggiore
    p.on('pageerror', e => errors.push(e.message));
    await p.addInitScript(AIUTO); if (init) await p.addInitScript(init);
    await p.goto(BASE); await p.waitForFunction(() => window.Sync && Sync.cfg);
    await p.evaluate(async ([STATI, LUNGO]) => {
      for (const k of await DB.all('ideas')) await DB.del('ideas', k.id);
      const t = Date.now() - 36e5, cat = S.cats[0]?.id || null;
      for (const [k, st] of STATI.entries()) await DB.put('ideas', normalizeIdea({ id: 'S' + k, title: 'Idea ' + st, text: 'Testo breve', catId: cat, createdAt: t - k * 6e4, updatedAt: t, blocks: [], status: st }));
      await DB.put('ideas', normalizeIdea({ id: 'L1', title: '', text: LUNGO, catId: cat, createdAt: t - 9e5, updatedAt: t, blocks: [], status: 'corso', remindAt: Date.now() - 6e5 }));
    }, [STATI, LUNGO]);
    await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S.ideas.length === 6); await w(500);
    return { ctx, p };
  }

  // ---------- 1 contrasti, chiaro e scuro ----------
  for (const tema of ['light', 'dark']) {
    const { ctx, p } = await apri({ colorScheme: tema });
    const m = await p.evaluate(STATI => {
      const card = getComputedStyle(document.querySelector('.idea')).backgroundColor, paper = getComputedStyle(document.body).backgroundColor;
      const out = { badge: {}, pieno: {}, icona: {}, sceltaPiena: {} };
      for (const st of STATI) out.badge[st] = __testo(document.querySelector(`.idea[data-id="S${STATI.indexOf(st)}"] .sbadge`), card);
      // dettaglio: pillola dello stato accesa (testo sul pieno) e icone delle pillole spente
      for (const [k, st] of STATI.entries()) {
        openDetail('S' + k);
        out.pieno[st] = __testo(document.querySelector('#detBody .spill.on'), paper);
        for (const off of document.querySelectorAll('#detBody .spill:not(.on)')) out.icona[off.dataset.status] = __cr(__px(getComputedStyle(off.querySelector('svg')).color), __px(card));
        closeSheet('detail');
      }
      // scelta dello stato (dialogo): voce accesa
      for (const st of STATI) { S.status = st; renderChips(); out.sceltaPiena[st] = __testo(document.querySelector('#statuschips .chip.on'), card); }
      S.status = null; renderChips();
      const due = document.querySelector('.remind.due'), bn = $('#dueBanner'), bdg = $('#todoBadge');
      out.coralTesto = __cr(__px(getComputedStyle(due).color), __px(card));
      out.coralBanner = __testo(bn.querySelector('b'), getComputedStyle(bn).backgroundColor);
      out.coralBadge = __cr(__px(getComputedStyle(bdg).color), __px(getComputedStyle(bdg).backgroundColor));
      out.coralIcona = __cr(__px(getComputedStyle($('#detDelete')).color), __px(paper));
      return out;
    }, STATI);
    misure[tema] = m;
    const min = o => Math.min(...Object.values(o));
    ok(`1 ${tema}: testo dei badge di stato ≥ 4,5:1 (minimo ${min(m.badge)})`, min(m.badge) >= 4.5);
    ok(`1 ${tema}: testo sulle pillole di stato accese ≥ 4,5:1 (minimo ${min(m.pieno)})`, min(m.pieno) >= 4.5);
    ok(`1 ${tema}: voce accesa nella scelta dello stato ≥ 4,5:1 (minimo ${min(m.sceltaPiena)})`, min(m.sceltaPiena) >= 4.5);
    ok(`1 ${tema}: icone degli stati ≥ 3:1 (minimo ${min(m.icona)})`, min(m.icona) >= 3);
    ok(`1 ${tema}: corallo — testo ${m.coralTesto}, banner ${m.coralBanner}, pallino ${m.coralBadge} (≥ 4,5:1), cestino ${m.coralIcona} (≥ 3:1)`,
      m.coralTesto >= 4.5 && m.coralBanner >= 4.5 && m.coralBadge >= 4.5 && m.coralIcona >= 3);
    await ctx.close();
  }

  // ---------- 2-7, 10: una sola apertura nel tema chiaro ----------
  {
    const { ctx, p } = await apri();
    // 2 focus visibile: tastiera sui pulsanti in alto, poi sui campi dell'editor
    const anello = sel => p.evaluate(sel => {
      const a = document.activeElement, el = sel ? a.closest(sel) : a, s = getComputedStyle(el);
      const fondo = getComputedStyle(document.body).backgroundColor;
      return { chi: a.id || a.className, stile: s.outlineStyle, spessore: parseFloat(s.outlineWidth), contrasto: s.outlineStyle === 'none' ? 0 : __cr(__px(s.outlineColor), __px(fondo)) };
    }, sel);
    await p.keyboard.press('Tab'); const f1 = await anello();
    ok(`2 focus da tastiera su un pulsante: anello visibile ≥ 3:1 (${f1.chi}: ${f1.stile} ${f1.spessore}px, ${f1.contrasto}:1)`, f1.stile !== 'none' && f1.spessore >= 2 && f1.contrasto >= 3);
    await p.evaluate(() => openComposer()); await w(500);
    await p.focus('#cmpSave'); await p.keyboard.press('Tab'); const f2 = await anello();
    await p.keyboard.press('Tab'); const f3 = await anello('.cat-select');
    await p.focus('#cmpStatus'); await p.keyboard.press('Tab'); const f4 = await anello();   // dalla v45 lo Stato è l'ultima pillola prima del testo
    ok(`2 focus da tastiera sui campi dell'editor: ${f2.chi} ${f2.contrasto}:1, categoria ${f3.contrasto}:1, ${f4.chi} ${f4.contrasto}:1 (≥ 3:1)`, f2.chi === 'cmpTitle' && f4.chi === 'cmpText' && [f2, f3, f4].every(f => f.stile !== 'none' && f.contrasto >= 3));
    await p.tap('#cmpTitle'); const f6 = await anello(); await p.tap('#cmpText'); const f7 = await p.evaluate(() => getComputedStyle($('#cmpText')).outlineColor);
    ok('2 col dito i campi restano come prima (titolo senza anello, testo col bordo ocra)', f6.chi === 'cmpTitle' && f6.stile === 'none' && f7 === 'rgb(201, 162, 75)');
    await p.evaluate(() => { $('#composer').hidden = true; }); await w(200);
    await p.evaluate(() => { const c = document.querySelector('#chips .chip'); c.focus(); }); await p.keyboard.press('ArrowRight'); await p.keyboard.press('Tab'); await p.keyboard.press('Shift+Tab');
    const f5 = await anello();
    ok(`2 focus sulle chip: anello visibile ≥ 3:1 (${f5.contrasto}:1)`, f5.stile !== 'none' && f5.contrasto >= 3);

    // 3 pannelli: dietro non raggiungibile, focus dentro, poi tutto come prima
    ok('3 la lista non ha aria-live (non viene riletta tutta a ogni aggiornamento)', await p.evaluate(() => !$('#list').closest('[aria-live]')));
    await p.click('#btnSettings'); await w(500);
    const dietro = await p.evaluate(() => ({ lista: !!$('#list').closest('[inert]'), barra: !!$('.topbar').closest('[inert]'), cubo: !!$('#fab').closest('[inert]'), pannello: !!$('#settings').closest('[inert]') }));
    const fuori = [];
    for (let k = 0; k < 25; k++) { await p.keyboard.press('Tab'); const dentro = await p.evaluate(() => $('#settings').contains(document.activeElement) || document.activeElement === document.body); if (!dentro) fuori.push(await p.evaluate(() => document.activeElement.id || document.activeElement.className)); }
    ok('3 «Impostazioni» aperte: lista, barra in alto e cubo non raggiungibili (inert), il pannello sì', dietro.lista && dietro.barra && dietro.cubo && !dietro.pannello);
    ok(`3 con il tasto Tab il focus non va mai sulle cose dietro al pannello (${fuori.join(', ') || 'mai'})`, fuori.length === 0);
    await p.click('#setClose'); await w(500);
    const dopo = await p.evaluate(() => ({ inert: document.querySelectorAll('[inert]').length, att: document.activeElement.id, anello: document.activeElement.matches(':focus-visible') }));
    ok(`3 pannello chiuso: niente più inert, il focus torna su «Impostazioni» (${dopo.att})`, dopo.inert === 0 && dopo.att === 'btnSettings');
    ok('3 chiuso col dito: nessun anello del focus che compare da solo', !dopo.anello);
    await p.tap('.idea[data-id="S0"]'); await w(500);
    ok('3 dettaglio aperto da una card: il focus va nel dettaglio', await p.evaluate(() => $('#detail').contains(document.activeElement)));
    await p.evaluate(() => closeSheet('detail')); await w(300);

    // 4 card con nome breve
    const nomi = await p.evaluate(() => ({ lunga: document.querySelector('.idea[data-id="L1"]').getAttribute('aria-label') || '', breve: document.querySelector('.idea[data-id="S1"]').getAttribute('aria-label') || '', testo: document.querySelector('.idea[data-id="L1"]').textContent.length, cat: catPath(S.ideas.find(i => i.id === 'S1').catId) }));
    ok(`4 card dell'idea lunga: nome breve per i lettori di schermo (${nomi.lunga.length} caratteri invece di ${nomi.testo})`, nomi.lunga.length > 0 && nomi.lunga.length <= 200);
    ok(`4 il nome dice titolo, categoria, stato e ora («${nomi.breve}»)`, /^Idea valutazione, /.test(nomi.breve) && nomi.breve.includes(nomi.cat) && nomi.breve.includes('In valutazione') && /\d{2}:\d{2}$/.test(nomi.breve));

    // 5 aria-pressed su chip e pillole
    const pr = await p.evaluate(() => {
      const chips = [...document.querySelectorAll('#chips .chip:not([data-new])')].map(c => [c.classList.contains('on'), c.getAttribute('aria-pressed')]);
      S.status = 'fatta'; renderChips(); const st = [...document.querySelectorAll('#statuschips .chip')].map(c => [c.classList.contains('on'), c.getAttribute('aria-pressed')]); S.status = null; renderChips();
      openDetail('S3'); const sp = [...document.querySelectorAll('#detBody .spill')].map(c => [c.classList.contains('on'), c.getAttribute('aria-pressed')]); closeSheet('detail');
      openTodo(); const td = [...document.querySelectorAll('#todoChips .chip')].map(c => [c.classList.contains('on'), c.getAttribute('aria-pressed')]); closeSheet('todo');
      return [...chips, ...st, ...sp, ...td];
    });
    ok(`5 chip di categoria, stati e pillole: aria-pressed vero se accese e falso se spente (${pr.length} controllate)`, pr.length > 10 && pr.every(([on, a]) => a === String(on)));

    // 6 nomi dei colori
    const colori = await p.evaluate(async () => {
      const pr = ask({ title: 'Nuova categoria', color: COLORS[0] }); await new Promise(r => setTimeout(r, 150));
      const n = [...document.querySelectorAll('#dlgColors .sw')].map(s => s.getAttribute('aria-label') || ''); $('#dlg').close('cancel'); await pr; return n;
    });
    ok(`6 scelta del colore della categoria: nomi leggibili (${colori.join(', ')})`, colori.length === 8 && colori.every(n => n && !/#|^Colore\b/.test(n)) && new Set(colori).size === 8);

    // 10 etichette, titoli, aria-labelledby
    await p.evaluate(() => openComposer()); await w(400);
    const senza = await p.evaluate(() => [...document.querySelectorAll('#composer input, #composer select, #composer textarea, #q, #dlgInput, #remInput')]
      .filter(e => e.type !== 'file' && !(e.getAttribute('aria-label') || e.getAttribute('aria-labelledby') || e.labels?.length)).map(e => e.id));
    ok(`10 tutti i campi hanno un'etichetta (${senza.join(', ') || 'nessuno senza'})`, senza.length === 0);
    await p.evaluate(() => closeSheet('composer')); await w(300);
    const salti = await p.evaluate(() => {
      const livelli = root => [...root.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(h => !h.closest('button') && h.getClientRects().length).map(h => +h.tagName[1]);
      const problemi = (lv, primo) => lv.length && (lv[0] > primo || lv.some((x, k) => k && x > lv[k - 1] + 1));
      const out = {};
      out.home = livelli(document.querySelector('body > .topbar').parentNode).filter((_, k) => true);
      for (const id of ['settings', 'todo', 'cats']) { openSheet(id); out[id] = livelli($('#' + id)); closeSheet(id); }
      openDetail('S0'); out.detail = livelli($('#detail')); closeSheet('detail');
      const bad = Object.entries(out).filter(([k, lv]) => problemi(lv, k === 'home' ? 1 : 2)).map(([k, lv]) => k + ':' + lv.join(''));
      return { bad, out };
    });
    ok(`10 titoli senza salti (h1→h2→h3) in home, impostazioni, da fare, categorie, dettaglio (${salti.bad.join(' ') || 'ok'})`, salti.bad.length === 0);
    const lb = await p.evaluate(() => ['#dlg', '#remDlg', '#statusDlg', '#calDlg'].map(s => { const d = $(s), id = d.getAttribute('aria-labelledby'); return !!(id && document.getElementById(id)); }));
    ok('10 dialoghi con aria-labelledby verso il proprio titolo', lb.every(Boolean));

    // 7 ✕ del banner del backup: pulsante vero, raggiungibile, con un nome; Invio lo rimanda
    await p.evaluate(async () => { S.backup = { since: Date.now() - 40 * 864e5 }; renderList(); });
    const x = await p.evaluate(() => { const e = $('#backupBanner .bn-x'); return e && { tag: e.tagName, nome: e.getAttribute('aria-label'), tab: e.tabIndex, dentro: !!e.parentElement.closest('button') }; });
    ok('7 ✕ del banner del backup: pulsante raggiungibile con un nome, non dentro un altro pulsante', x && x.tag === 'BUTTON' && x.nome && x.tab >= 0 && !x.dentro);
    await p.focus('#backupBanner .bn-x'); await p.keyboard.press('Enter'); await w(300);
    ok('7 Invio sulla ✕: banner nascosto per una settimana', await p.evaluate(() => $('#backupBanner').hidden && S.backup.snooze > Date.now()));

    // ricostruito: il pallino rosso di «Da fare» si sente anche col lettore di schermo
    ok('R1 «Da fare» dice anche quante idee sono da riprendere', /1 da riprendere/.test(await p.evaluate(() => $('#btnTodo').getAttribute('aria-label'))));
    await ctx.close();
  }

  // ---------- 8 riduci movimento: segnale fermo della sincronizzazione ----------
  {
    const { ctx, p } = await apri({ reducedMotion: 'reduce' });
    const segno = await p.evaluate(() => {
      const h = $('#syncHead'); h.hidden = false;
      const vedi = () => { const a = getComputedStyle(h, '::after'), s = getComputedStyle(h.querySelector('svg')); return a.content + '|' + a.backgroundColor + '|' + s.opacity + '|' + s.color; };
      h.classList.remove('spin'); const fermo = vedi(); h.classList.add('spin'); const gira = vedi(); return { fermo, gira };
    });
    ok('8 con «riduci movimento» la sincronizzazione in corso ha un segnale fermo diverso da quando è ferma', segno.fermo !== segno.gira);
    await ctx.close();
  }

  // ---------- 9 zoom al 200%: Salva, Elimina e la barra restano sullo schermo; al 100% niente cambia ----------
  // zoom del telefono al 200% = la pagina vede uno schermo largo la metà (206 px invece di 412), con i pixel grandi il doppio
  {
    const { ctx, p } = await apri();
    const cento = await p.evaluate(() => { openComposer(S.ideas.find(i => i.id === 'S0')); const s = $('#cmpStamp').getBoundingClientRect(), v = $('#cmpSave').getBoundingClientRect(); closeSheet('composer'); return s.top < v.bottom && s.bottom > v.top; });
    ok('9 al 100% la testata dell\'editor è come prima (data accanto a Salva)', cento);
    await ctx.close();
  }
  {
    const LARGO = 206;
    const { ctx, p } = await apri({ viewport: { width: LARGO, height: 457 }, deviceScaleFactor: devices['Pixel 7'].deviceScaleFactor * 2 }, null, true);
    await w(500); const largaHome = await p.evaluate(() => innerWidth);
    // misura solo a pannello fermo: durante l'animazione d'entrata (rotazione in prospettiva) i pulsanti sembrano più larghi
    const quieto = async () => { for (let i = 0; i < 50; i++) { if (await p.evaluate(() => document.getAnimations().every(a => a.playState !== 'running'))) return; await w(100); } };
    const dentro = (sel, box) => p.evaluate(([sel, box, LARGO]) => [...$(box).querySelectorAll(sel)].every(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.left >= -1 && r.right <= LARGO + 1; }), [sel, box, LARGO]);
    await p.evaluate(() => openComposer(S.ideas.find(i => i.id === 'S0'))); await w(500); await quieto();
    const salva = await dentro('#cmpSave, #cmpClose', '#composer'), barra = await dentro('.tool', '#composer');
    await p.evaluate(() => { closeSheet('composer'); openDetail('S0'); }); await w(500); await quieto();
    const elimina = await dentro('#detDelete, #detEdit, #detShare', '#detail');
    await p.evaluate(() => { closeSheet('detail'); openComposer(); $('#cmpRemind').click(); }); await w(500); await quieto();
    const prom = await dentro('#remOk, #remCancel, #remClear:not([hidden])', '#remDlg');
    ok('9 zoom 200%: la home non si allarga (badge dello stato nelle card), anche con i caratteri di riserva', largaHome <= LARGO + 1);
    ok('9 zoom 200%: Salva e Annulla dell\'editor sullo schermo', salva);
    ok('9 zoom 200%: tutti i pulsanti della barra (Detta… Galleria) sullo schermo', barra);
    ok('9 zoom 200%: Elimina, Modifica e Condividi del dettaglio sullo schermo', elimina);
    ok('9 zoom 200%: «Imposta» e «Annulla» del promemoria sullo schermo', prom);
    await ctx.close();
  }

  // ---------- 11 microfono negato: la dettatura si ferma e lo dice ----------
  {
    const finto = () => {
      window.__avvii = 0;
      class SRFinto { start() { if (++window.__avvii > 300) throw new Error('troppi'); setTimeout(() => { this.onerror?.({ error: 'not-allowed' }); setTimeout(() => this.onend?.(), 5); }, 5); } stop() {} abort() {} }
      window.SpeechRecognition = window.webkitSpeechRecognition = SRFinto;
    };
    const { ctx, p } = await apri({}, finto);
    await p.evaluate(() => openComposer()); await w(500);
    await p.tap('#tDictate'); await w(1500);
    const d = await p.evaluate(() => ({ avvii: window.__avvii, live: $('#tDictate').classList.contains('live'), toast: $('#toast').textContent }));
    ok(`11 microfono negato: la dettatura non riparte (${d.avvii} avvii) e il pulsante torna «Detta»`, d.avvii === 1 && !d.live);
    ok(`11 messaggio in italiano: «${d.toast}»`, /microfono non consentito/i.test(d.toast));
    await ctx.close();
  }

  ok('12 nessun errore nella pagina', errors.length === 0);
  console.log('Contrasti misurati:', JSON.stringify(misure));
  console.log(JSON.stringify(r, null, 1)); if (errors.length) console.log('Errori:', errors);
  const all = Object.values(r).every(Boolean); console.log(all ? 'LEGGIBILITA: OK' : 'LEGGIBILITA: ERRORI');
  await b.close(); process.exit(all ? 0 : 1);
})();
