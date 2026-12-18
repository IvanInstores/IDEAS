// Collaudo «editor, punti 5-11» (v48): disegno (cestino «Cancella tutto» con Annulla, pallino «Gomma», spessore iniziale scelto,
// colori e spessori toccabili su 44 px), anello di Ripetizione solo da tastiera, miniatura del disegno intera, segnaposto ≥ 4,5:1
// (chiaro e scuro), dettatura ben visibile («Stop» pieno, «In ascolto»), niente avviso dei promemoria con l'editor aperto,
// nomi per i lettori di schermo, focus che torna al pulsante dopo disegno e registratore.
// Telefono simulato come Android (384×780). Uso: dalla cartella del progetto  python3 -m http.server 8765  e poi  node test/editor-ritocchi-test.js
const { chromium, devices } = require('playwright'); const BASE = process.env.BASE || 'http://localhost:8765/';
const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
const cr = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const rgb = s => s.match(/[\d.]+/g).slice(0, 4).map(Number);
const ANDROID = { viewport: { width: 384, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: devices['Pixel 7'].userAgent };
(async () => {
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const r = {}, ok = (k, v) => { r[k] = !!v; }, errors = [], dett = {};
  const w = ms => new Promise(res => setTimeout(res, ms));
  try {
    for (const scuro of [false, true]) {
      const tema = scuro ? 'scuro' : 'chiaro';
      const ctx = await b.newContext({ ...ANDROID, serviceWorkers: 'block', colorScheme: scuro ? 'dark' : 'light', locale: 'it-IT', timezoneId: 'Europe/Rome' });
      await ctx.grantPermissions(['microphone'], { origin: new URL(BASE).origin });
      // dettatura finta (nel browser di prova non c'è): la prima frase arriva dopo 1,5 s
      await ctx.addInitScript(() => { window.SpeechRecognition = class { start() { this.t = setTimeout(() => this.onresult && this.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: 'prova' }], { isFinal: false })] }), 1500); } stop() { clearTimeout(this.t); } }; });
      const p = await ctx.newPage(); p.on('pageerror', e => errors.push(e.message));
      await p.goto(BASE); await p.waitForFunction(() => window.Sync && Sync.cfg && typeof DB !== 'undefined');
      await p.evaluate(async () => { for (const x of await DB.all('ideas')) await DB.del('ideas', x.id); });
      await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined'); await w(500);

      // 9 · segnaposto leggibili (titolo e testo dell'idea nuova)
      await p.evaluate(() => openComposer()); await w(700);
      const ph = await p.evaluate(() => ['cmpTitle', 'cmpText'].map(id => {
        const el = document.getElementById(id), cs = getComputedStyle(el, '::placeholder');
        let bg = getComputedStyle(el).backgroundColor, n = el; while (/rgba\(0, 0, 0, 0\)|transparent/.test(bg) && n.parentElement) { n = n.parentElement; bg = getComputedStyle(n).backgroundColor; }
        return { c: cs.color, o: +cs.opacity, bg };
      }));
      const contrasti = ph.map(({ c, o, bg }) => { const f = rgb(c), g = rgb(bg), a = o * (f[3] ?? 1); return +cr(f.slice(0, 3).map((v, i) => g[i] + a * (v - g[i])), g.slice(0, 3)).toFixed(2); });
      dett['segnaposto ' + tema] = contrasti;
      ok(`9 ${tema}: segnaposto di titolo e testo ≥ 4,5:1`, contrasti.every(x => x >= 4.5));

      // 10 · dettatura: «Stop» pieno bordeaux, aria-pressed, riga «In ascolto» finché non arriva la prima parola
      await p.evaluate(() => $('#tDictate').click()); await w(300);
      const det = await p.evaluate(() => { const t = $('#tDictate'), cs = getComputedStyle(t), i = $('#interim'), d = document.createElement('div');
        d.style.background = 'var(--coral-bg)'; document.body.append(d); const coral = getComputedStyle(d).backgroundColor; d.remove();
        return { bg: cs.backgroundColor, coral, colore: cs.color, premuto: t.getAttribute('aria-pressed'), testo: t.textContent.trim(), riga: getComputedStyle(i, '::after').content, vista: getComputedStyle(i).display }; });
      dett['dettatura ' + tema] = det;
      ok(`10 ${tema}: dettatura in corso con «Stop» pieno bordeaux e testo ≥ 4,5:1`, det.bg === det.coral && det.testo === 'Stop' && cr(rgb(det.colore), rgb(det.bg)) >= 4.5 && det.premuto === 'true');
      ok(`10 ${tema}: riga «In ascolto» visibile prima della prima parola`, /In ascolto/.test(det.riga) && det.vista !== 'none');
      await w(1500);
      const dopo = await p.evaluate(() => ({ interim: $('#interim').textContent, riga: getComputedStyle($('#interim'), '::after').content }));
      ok(`10 ${tema}: arrivata la parola, al posto della riga c'è la parola`, dopo.interim === 'prova' && !/In ascolto/.test(dopo.riga));
      await p.evaluate(() => stopDictation());
      const fermo = await p.evaluate(() => ({ premuto: $('#tDictate').getAttribute('aria-pressed'), ascolto: !!document.querySelector('.listening'), bg: getComputedStyle($('#tDictate')).backgroundColor }));
      ok(`10 ${tema}: fermata la dettatura il pulsante torna normale`, fermo.premuto !== 'true' && !fermo.ascolto && fermo.bg !== det.coral);

      if (!scuro) {
        // 11 · niente avviso «Hai un'idea da riprendere» con l'editor aperto (a editor chiuso sì)
        const avviso = async () => p.evaluate(async () => {
          const t = Date.now(), i = normalizeIdea({ id: 'R' + t, title: 'R', text: 'x', catId: null, createdAt: t - 9e5, updatedAt: t - 9e5, blocks: [], status: 'corso', remindAt: t - 1000 });
          await DB.put('ideas', i); S.ideas.push(i); $('#toast').textContent = ''; $('#toast').classList.remove('show');
          await Reminders.check(); await new Promise(res => setTimeout(res, 100));
          return $('#toast').classList.contains('show') ? $('#toast').textContent : '';
        });
        const conEditor = await avviso();
        p.evaluate(() => closeComposer()).catch(() => {}); await w(600);
        await p.evaluate(() => { const d = $('#dlg'); if (d.open) d.querySelector('[value=ok]').click(); }); await w(500);
        const senza = await avviso();
        dett.avviso = { conEditor, senza };
        ok('11: avviso dei promemoria non mostrato con l\'editor aperto, mostrato a editor chiuso', conEditor === '' && /da riprendere/.test(senza));

        // 11 · nomi per i lettori di schermo
        await p.evaluate(async () => { const t = Date.now(); for (const x of await DB.all('ideas')) await DB.del('ideas', x.id); S.ideas = [];
          const i = normalizeIdea({ id: 'F', title: 'F', text: 'x', catId: null, createdAt: t - 1e3, updatedAt: t, blocks: [], status: 'corso', remindAt: t + 2 * 864e5 }); await DB.put('ideas', i); S.ideas.push(i); renderList(); });
        await w(300);
        await p.evaluate(() => openComposer(S.ideas.find(i => i.id === 'F'))); await w(600);
        const nomi = await p.evaluate(() => ({ promemoria: $('#cmpRemind').getAttribute('aria-label') || '', matita: $('#detEdit').getAttribute('aria-label') }));
        dett.nomi = nomi;
        ok('11: pillola del promemoria letta «Promemoria: …» e matita «Modifica idea»', /^Promemoria: \S/.test(nomi.promemoria) && nomi.matita === 'Modifica idea');

        // 6 · anello su «Ripetizione»: niente col dito, sì da tastiera
        await p.tap('#cmpRemind'); await w(600);
        const dito = await p.evaluate(() => ({ focus: document.activeElement.id, anello: getComputedStyle(document.querySelector('#remDlg .rem-repeat')).outlineStyle }));
        await p.evaluate(() => $('#remCancel').click()); await w(300);
        await p.keyboard.press('Tab'); await p.evaluate(() => $('#cmpRemind').click()); await w(600);
        const tastiera = await p.evaluate(() => ({ focus: document.activeElement.id, anello: getComputedStyle(document.querySelector('#remDlg .rem-repeat')).outlineStyle }));
        await p.evaluate(() => $('#remCancel').click()); await w(300);
        dett.anello = { dito, tastiera };
        ok('6: Ripetizione col focus: senza anello col dito, con anello da tastiera', dito.focus === 'remRepeat' && dito.anello === 'none' && tastiera.focus === 'remRepeat' && tastiera.anello !== 'none');
        p.evaluate(() => closeComposer()).catch(() => {}); await w(600);

        // 8 · miniatura del disegno intera
        await p.evaluate(async () => { const c = document.createElement('canvas'); c.width = 400; c.height = 800; const blob = await new Promise(res => c.toBlob(res, 'image/png'));
          openComposer(); draft.blocks.push({ id: 'bd', type: 'drawing', blob, mime: 'image/png', addedAt: Date.now() }); renderBlocks(); });
        await w(700);
        const mini = await p.evaluate(() => getComputedStyle(document.querySelector('.block.drawing img')).objectFit);
        ok('8: miniatura del disegno intera (non ritagliata)', mini === 'contain');

        // 5, 7, 11 · disegno
        await p.focus('#tDraw'); await p.keyboard.press('Enter'); await w(500);
        const dis = await p.evaluate(() => ({ size: D.size, sizes: DRAW_SIZES, scelti: document.querySelectorAll('.sz.on').length,
          cestino: $('#drwClear').getAttribute('aria-label'), icona: $('#drwClear svg')?.getAttribute('class') || '',
          gomma: [...document.querySelectorAll('.sw')].find(x => x.dataset.c === '#FFFFFF'), }));
        const gomma = await p.evaluate(() => { const g = [...document.querySelectorAll('.sw')].find(x => x.dataset.c === '#FFFFFF'); return { nome: g.getAttribute('aria-label'), icona: !!g.querySelector('svg') }; });
        dett.disegno = { ...dis, gomma };
        ok('7: spessore iniziale tra i pulsanti e un pulsante scelto', dis.sizes.includes(dis.size) && dis.scelti === 1);
        ok('5: tasto in alto «Cancella tutto» col cestino, pallino bianco «Gomma» con icona', dis.cestino === 'Cancella tutto' && /trash/.test(dis.icona) && gomma.nome === 'Gomma' && gomma.icona);
        // 11 · colori e spessori: toccabili su 44 px (21 px dal centro in ogni direzione colpisce ancora lo stesso pulsante)
        const tocco = await p.evaluate(() => [...document.querySelectorAll('.draw .sw, .draw .sz')].every(el => { const q = el.getBoundingClientRect(), cx = q.x + q.width / 2, cy = q.y + q.height / 2;
          return [[21, 0], [-21, 0], [0, 21], [0, -21]].every(([dx, dy]) => document.elementFromPoint(cx + dx, cy + dy)?.closest('.sw, .sz') === el); }));
        ok('11: colori e spessori del disegno toccabili su 44 px senza invadere i vicini', tocco);
        // 5 · «Cancella tutto»: avviso con Annulla che rimette il disegno
        await p.mouse.move(100, 300); await p.mouse.down(); await p.mouse.move(280, 330, { steps: 6 }); await p.mouse.up(); await w(200);
        const px = () => p.evaluate(() => { const cv = $('#canvas'), k = cv.width / innerWidth; return [...D.ctx.getImageData(Math.round(190 * k), Math.round(315 * k), 1, 1).data].slice(0, 3).join(','); });
        const prima = await px();
        await p.tap('#drwClear'); await w(400);
        const vuoto = await px(), toast = await p.evaluate(() => $('#toast').classList.contains('show') ? $('#toast').textContent : '');
        await p.evaluate(() => $('#toast .toast-act')?.click()); await w(300);
        const rimesso = await px();
        dett.cancella = { prima, vuoto, toast, rimesso };
        ok('5: «Cancella tutto» mostra «Disegno cancellato · Annulla» e Annulla rimette il disegno', prima !== '255,255,255' && vuoto === '255,255,255' && /Disegno cancellato/.test(toast) && /Annulla/.test(toast) && rimesso === prima);
        // 11 · focus che torna al pulsante dopo disegno e registratore
        await p.evaluate(() => { D.undo = []; }); await p.focus('#drwCancel'); await p.keyboard.press('Enter'); await w(500);
        const fDis = await p.evaluate(() => document.activeElement.id);
        await p.focus('#tAudio'); await p.keyboard.press('Enter'); await w(1500);
        const aperto = await p.evaluate(() => !$('#recorder').hidden);
        await p.focus('#recStop'); await p.keyboard.press('Enter'); await w(800);
        const fReg = await p.evaluate(() => document.activeElement.id);
        dett.focus = { fDis, aperto, fReg };
        ok('11: chiusi disegno e registratore il focus torna al pulsante da cui si era partiti', fDis === 'tDraw' && aperto && fReg === 'tAudio');
      }
      await ctx.close();
    }
    ok('nessun errore', errors.length === 0);
  } finally { await b.close(); }
  console.log(JSON.stringify(dett).slice(0, 1500)); console.log(JSON.stringify(r, null, 1)); const fail = Object.entries(r).filter(([, v]) => !v);
  console.log(fail.length ? 'EDITOR-RITOCCHI: FALLITO ' + fail.map(x => x[0]).join(', ') : 'EDITOR-RITOCCHI: OK'); process.exit(fail.length ? 1 : 0);
})();
